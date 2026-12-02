"""
Fine-tunes a MobileNetV3 model (already trained on ImageNet) to recognise waste in photos,
then saves it for the AI service as models/waste_model.onnx + models/waste_model.json.

Run it on Google Colab (free GPU, about 20 minutes) - see training/README.md:
    python train.py --kaggle

Or with your own photos in folders (data/plastic/*.jpg, data/glass/*.jpg, ...):
    python train.py --data data
"""
import argparse
import json
import random
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import torch
from PIL import Image
from torch import nn
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, models, transforms

# Dataset folder name -> (waste type code in our database, name shown in the app).
# The waste type codes must match the waste_types table (V4 migration).
# To teach the model something new, add a folder of photos and a line here, e.g. "polythene".
CLASS_MAP = {
    "battery": ("E_WASTE", "Battery"),
    "e-waste": ("E_WASTE", "Electronic item"),
    "biological": ("ORGANIC", "Food or garden waste"),
    "organic": ("ORGANIC", "Food or garden waste"),
    "brown-glass": ("GLASS", "Brown glass"),
    "green-glass": ("GLASS", "Green glass"),
    "white-glass": ("GLASS", "Clear glass"),
    "glass": ("GLASS", "Glass"),
    "cardboard": ("PAPER", "Cardboard"),
    "paper": ("PAPER", "Paper"),
    "metal": ("METAL", "Metal can or tin"),
    "plastic": ("PLASTIC", "Plastic"),
    "polythene": ("PLASTIC", "Polythene bag"),
    "clothes": ("GENERAL", "Clothes"),
    "shoes": ("GENERAL", "Shoes"),
    "trash": ("GENERAL", "General waste"),
}

# Public dataset on Kaggle: 15,150 photos in 12 folders (battery, biological, brown-glass, ...)
KAGGLE_DATASET = "mostafaabla/garbage-classification"

IMAGE_SIZE = 224
RESIZE_SIZE = 256
MEAN = [0.485, 0.456, 0.406]  # ImageNet colour averages (MobileNetV3 was trained with these)
STD = [0.229, 0.224, 0.225]
IMAGE_EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp", ".bmp")


def parse_args():
    parser = argparse.ArgumentParser(description="Train the EcoCycle LK waste classifier")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--kaggle", action="store_true", help=f"download {KAGGLE_DATASET} from Kaggle")
    source.add_argument("--data", type=Path, help="folder with one sub-folder of photos per class")
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=64)
    parser.add_argument("--workers", type=int, default=2, help="processes that load photos")
    parser.add_argument("--out", type=Path, default=Path(__file__).resolve().parent.parent / "models")
    parser.add_argument("--limit-per-class", type=int, default=0, help="use only N photos per class (quick test)")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--no-pretrained", action="store_true", help=argparse.SUPPRESS)  # offline test only
    return parser.parse_args()


def find_dataset_root(path: Path) -> Path:
    """The folder whose sub-folders are the classes (the Kaggle zip has a few folders around it)."""
    best, best_count = None, 0
    for folder in [path, *(p for p in path.rglob("*") if p.is_dir())]:
        count = sum(1 for sub in folder.iterdir() if sub.is_dir() and sub.name.lower() in CLASS_MAP)
        if count > best_count:
            best, best_count = folder, count
    if best is None or best_count < 2:
        sys.exit(f"Could not find class folders (battery, plastic, ...) inside {path}")
    return best


def safe_loader(path: str) -> Image.Image:
    # A few photos in public datasets are broken. Use a grey picture instead of stopping the training.
    try:
        with Image.open(path) as image:
            return image.convert("RGB")
    except OSError:
        print(f"  ! could not read {path}, skipped")
        return Image.new("RGB", (RESIZE_SIZE, RESIZE_SIZE), (128, 128, 128))


def split_indices(targets: list[int], limit: int, seed: int):
    """80% training, 10% validation (to pick the best epoch), 10% test (the final score). Same split every run."""
    rng = random.Random(seed)
    by_class: dict[int, list[int]] = {}
    for index, target in enumerate(targets):
        by_class.setdefault(target, []).append(index)
    train, val, test = [], [], []
    for indices in by_class.values():
        rng.shuffle(indices)
        if limit:
            indices = indices[:limit]
        n_val = max(1, len(indices) // 10)
        n_test = max(1, len(indices) // 10)
        test += indices[:n_test]
        val += indices[n_test:n_test + n_val]
        train += indices[n_test + n_val:]
    return train, val, test


def build_model(num_classes: int, pretrained: bool) -> nn.Module:
    weights = models.MobileNet_V3_Large_Weights.IMAGENET1K_V2 if pretrained else None
    model = models.mobilenet_v3_large(weights=weights)
    # Swap the last layer: 1000 ImageNet classes -> our waste classes
    model.classifier[3] = nn.Linear(model.classifier[3].in_features, num_classes)
    return model


def evaluate(model, loader, device, type_matrix):
    """Accuracy per waste type: top-1 (first guess right) and top-3 (right answer in the first 3)."""
    model.eval()
    correct1 = correct3 = total = 0
    per_type = Counter()
    per_type_correct = Counter()
    with torch.no_grad():
        for images, targets in loader:
            images, targets = images.to(device), targets.to(device)
            probs = torch.softmax(model(images).float(), dim=1) @ type_matrix
            true_types = type_matrix[targets].argmax(dim=1)
            top3 = probs.topk(min(3, probs.shape[1]), dim=1).indices
            hit1 = top3[:, 0] == true_types
            correct1 += hit1.sum().item()
            correct3 += (top3 == true_types[:, None]).any(dim=1).sum().item()
            total += len(targets)
            for t, ok in zip(true_types.tolist(), hit1.tolist()):
                per_type[t] += 1
                per_type_correct[t] += ok
    return correct1 / total, correct3 / total, {t: per_type_correct[t] / per_type[t] for t in per_type}


def run_epoch(model, loader, device, loss_fn, optimizer, scaler):
    model.train()
    total_loss = seen = 0
    for images, targets in loader:
        images, targets = images.to(device, non_blocking=True), targets.to(device, non_blocking=True)
        optimizer.zero_grad(set_to_none=True)
        with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=device.type == "cuda"):
            loss = loss_fn(model(images), targets)
        scaler.scale(loss).backward()
        scaler.step(optimizer)
        scaler.update()
        total_loss += loss.item() * len(targets)
        seen += len(targets)
    return total_loss / seen


def export_onnx(model: nn.Module, path: Path):
    model = model.cpu().eval()
    dummy = torch.randn(1, 3, IMAGE_SIZE, IMAGE_SIZE)
    options = dict(
        input_names=["image"],
        output_names=["logits"],
        dynamic_axes={"image": {0: "batch"}, "logits": {0: "batch"}},
        opset_version=17,
    )
    try:
        torch.onnx.export(model, dummy, str(path), dynamo=False, **options)
    except TypeError:  # older PyTorch without the "dynamo" option
        torch.onnx.export(model, dummy, str(path), **options)

    # Check that the ONNX file gives the same answer as PyTorch
    try:
        import numpy as np
        import onnxruntime as ort
    except ImportError:
        print("  (onnxruntime not installed, skipped the ONNX check)")
        return
    session = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    with torch.no_grad():
        expected = model(dummy).numpy()
    actual = session.run(None, {"image": dummy.numpy()})[0]
    print(f"  ONNX check: largest difference {np.abs(expected - actual).max():.6f} (should be close to 0)")


def main():
    args = parse_args()
    random.seed(args.seed)
    torch.manual_seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Device: {device}")
    if device.type == "cpu":
        print("  No GPU found: training will be slow. On Colab choose Runtime > Change runtime type > T4 GPU.")

    if args.kaggle:
        import kagglehub
        print(f"Downloading {KAGGLE_DATASET} ...")
        data_dir = find_dataset_root(Path(kagglehub.dataset_download(KAGGLE_DATASET)))
    else:
        data_dir = find_dataset_root(args.data)
    print(f"Photos from: {data_dir}")

    unknown = [p.name for p in data_dir.iterdir() if p.is_dir() and p.name.lower() not in CLASS_MAP]
    if unknown:
        sys.exit(f"These folders are not in CLASS_MAP (add them at the top of train.py): {unknown}")

    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(IMAGE_SIZE, scale=(0.6, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(15),
        transforms.ColorJitter(brightness=0.3, contrast=0.3, saturation=0.3),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])
    eval_tf = transforms.Compose([
        transforms.Resize(RESIZE_SIZE),
        transforms.CenterCrop(IMAGE_SIZE),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])
    is_image = lambda p: p.lower().endswith(IMAGE_EXTENSIONS)
    train_set = datasets.ImageFolder(str(data_dir), transform=train_tf, loader=safe_loader, is_valid_file=is_image)
    eval_set = datasets.ImageFolder(str(data_dir), transform=eval_tf, loader=safe_loader, is_valid_file=is_image)

    class_names = train_set.classes
    classes = [
        {"label": name, "name": CLASS_MAP[name.lower()][1], "wasteType": CLASS_MAP[name.lower()][0]}
        for name in class_names
    ]
    waste_types = list(dict.fromkeys(c["wasteType"] for c in classes))
    type_matrix = torch.zeros(len(classes), len(waste_types), device=device)
    for i, c in enumerate(classes):
        type_matrix[i, waste_types.index(c["wasteType"])] = 1.0

    train_idx, val_idx, test_idx = split_indices(train_set.targets, args.limit_per_class, args.seed)
    print(f"{len(classes)} classes, photos: {len(train_idx)} training, {len(val_idx)} validation, {len(test_idx)} test")
    counts = Counter(train_set.targets[i] for i in train_idx)
    for i, c in enumerate(classes):
        print(f"  {c['label']:<14} -> {c['wasteType']:<8} {counts[i]} photos")

    pin = device.type == "cuda"
    train_loader = DataLoader(Subset(train_set, train_idx), batch_size=args.batch_size, shuffle=True,
                              num_workers=args.workers, pin_memory=pin, drop_last=len(train_idx) > args.batch_size)
    val_loader = DataLoader(Subset(eval_set, val_idx), batch_size=args.batch_size, num_workers=args.workers, pin_memory=pin)
    test_loader = DataLoader(Subset(eval_set, test_idx), batch_size=args.batch_size, num_workers=args.workers, pin_memory=pin)

    model = build_model(len(classes), pretrained=not args.no_pretrained).to(device)

    # Classes with fewer photos count more, so the model does not just learn "clothes" (the biggest folder)
    weights = torch.tensor([(len(train_idx) / (len(classes) * max(counts[i], 1))) ** 0.5 for i in range(len(classes))])
    loss_fn = nn.CrossEntropyLoss(weight=weights.to(device), label_smoothing=0.1)
    scaler = torch.amp.GradScaler(device.type, enabled=device.type == "cuda")

    args.out.mkdir(parents=True, exist_ok=True)
    best_path = args.out / "best_checkpoint.pt"
    best_acc = -1.0
    head_epochs = min(2, args.epochs)

    for epoch in range(1, args.epochs + 1):
        if epoch == 1:
            # 1) First train only the new last layer; the rest of the network stays as it is
            for p in model.features.parameters():
                p.requires_grad = False
            optimizer = torch.optim.AdamW((p for p in model.parameters() if p.requires_grad), lr=1e-3, weight_decay=1e-4)
            scheduler = None
        if epoch == head_epochs + 1:
            # 2) Then fine-tune the whole network slowly
            for p in model.features.parameters():
                p.requires_grad = True
            optimizer = torch.optim.AdamW(model.parameters(), lr=2e-4, weight_decay=1e-4)
            scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs - head_epochs)

        started = time.time()
        loss = run_epoch(model, train_loader, device, loss_fn, optimizer, scaler)
        if scheduler:
            scheduler.step()
        top1, top3, _ = evaluate(model, val_loader, device, type_matrix)
        print(f"Epoch {epoch}/{args.epochs}  loss {loss:.3f}  validation: top-1 {top1:.1%}  top-3 {top3:.1%}  "
              f"({time.time() - started:.0f} s)")
        if top1 > best_acc:
            best_acc = top1
            torch.save(model.state_dict(), best_path)

    # Final score on photos the model has never seen
    model.load_state_dict(torch.load(best_path, map_location=device))
    top1, top3, per_type = evaluate(model, test_loader, device, type_matrix)
    print(f"\nTest photos: top-1 {top1:.1%}, top-3 {top3:.1%}  (target in the SRS: 85% and 95%)")
    for t, acc in sorted(per_type.items(), key=lambda item: waste_types[item[0]]):
        print(f"  {waste_types[t]:<8} {acc:.1%}")

    model_path = args.out / "waste_model.onnx"
    print(f"\nSaving {model_path} ...")
    export_onnx(model, model_path)
    meta = {
        "version": "mobilenetv3-" + datetime.now(timezone.utc).strftime("%Y%m%d-%H%M"),
        "architecture": "mobilenet_v3_large",
        "imageSize": IMAGE_SIZE,
        "resizeSize": RESIZE_SIZE,
        "mean": MEAN,
        "std": STD,
        "classes": classes,
        "metrics": {"testTop1": round(top1, 4), "testTop3": round(top3, 4), "testPhotos": len(test_idx)},
        "dataset": KAGGLE_DATASET if args.kaggle else str(args.data),
        "trainedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    (args.out / "waste_model.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    best_path.unlink(missing_ok=True)
    print(f"Done. Copy waste_model.onnx and waste_model.json into ai-service/models/ (version {meta['version']}).")


if __name__ == "__main__":
    main()
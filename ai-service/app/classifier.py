import io
import json
import time
import warnings
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps, UnidentifiedImageError

# Refuse "image bombs" (tiny files that unpack into a huge picture)
Image.MAX_IMAGE_PIXELS = 40_000_000


class BadImageError(ValueError):
    """The upload is not a photo we can read."""


class WasteClassifier:
    """Runs the trained MobileNetV3 model (ONNX file) on one photo."""

    def __init__(self, model_path: Path, labels_path: Path):
        with open(labels_path, encoding="utf-8") as file:
            meta = json.load(file)

        self.version: str = meta["version"]
        # One entry per class the model was trained on, e.g. {"label": "green-glass", "name": "Green glass", "wasteType": "GLASS"}
        self.classes: list[dict] = meta["classes"]
        self.image_size: int = meta.get("imageSize", 224)
        self.resize_size: int = meta.get("resizeSize", 256)
        self.mean = np.array(meta.get("mean", [0.485, 0.456, 0.406]), dtype=np.float32)
        self.std = np.array(meta.get("std", [0.229, 0.224, 0.225]), dtype=np.float32)

        self.session = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
        self.input_name = self.session.get_inputs()[0].name
        outputs = self.session.get_outputs()[0].shape[-1]
        if outputs != len(self.classes):
            raise ValueError(f"The model has {outputs} outputs but {labels_path.name} lists {len(self.classes)} classes")

        # Waste types in the order they first appear, e.g. ["E_WASTE", "ORGANIC", "GLASS", ...]
        self.waste_types: list[str] = list(dict.fromkeys(c["wasteType"] for c in self.classes))
        # Matrix that adds up the class probabilities of each waste type (3 glass colours -> GLASS)
        self.type_matrix = np.zeros((len(self.classes), len(self.waste_types)), dtype=np.float32)
        for i, c in enumerate(self.classes):
            self.type_matrix[i, self.waste_types.index(c["wasteType"])] = 1.0

    def _load_image(self, data: bytes) -> Image.Image:
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("error", Image.DecompressionBombWarning)
                image = Image.open(io.BytesIO(data))
                image = ImageOps.exif_transpose(image)  # phone photos: turn them the right way up
                return image.convert("RGB")
        except (UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning, OSError) as error:
            raise BadImageError("This file is not a photo we can read. Please send a JPG, PNG or WEBP photo.") from error

    def _preprocess(self, image: Image.Image) -> np.ndarray:
        # The same steps as the test images in training: shorter side to 256, centre 224 x 224 square
        width, height = image.size
        scale = self.resize_size / min(width, height)
        image = image.resize((max(1, round(width * scale)), max(1, round(height * scale))), Image.Resampling.BILINEAR)
        width, height = image.size
        left = (width - self.image_size) // 2
        top = (height - self.image_size) // 2
        image = image.crop((left, top, left + self.image_size, top + self.image_size))

        pixels = np.asarray(image, dtype=np.float32) / 255.0
        pixels = (pixels - self.mean) / self.std
        # Height x width x colour  ->  1 x colour x height x width
        return pixels.transpose(2, 0, 1)[np.newaxis, ...].astype(np.float32)

    def predict(self, data: bytes) -> dict:
        started = time.perf_counter()
        batch = self._preprocess(self._load_image(data))
        logits = self.session.run(None, {self.input_name: batch})[0][0]

        # Softmax: turn the model's scores into probabilities that add up to 1
        exp = np.exp(logits - logits.max())
        class_probs = exp / exp.sum()
        type_probs = class_probs @ self.type_matrix

        ranked = np.argsort(type_probs)[::-1]
        best_type = self.waste_types[ranked[0]]

        # The most likely item inside the winning waste type, e.g. "Green glass" inside GLASS
        best_item = max(
            (i for i, c in enumerate(self.classes) if c["wasteType"] == best_type),
            key=lambda i: class_probs[i],
        )

        return {
            "wasteType": best_type,
            "confidence": round(float(type_probs[ranked[0]]), 4),
            "item": {
                "label": self.classes[best_item]["label"],
                "name": self.classes[best_item]["name"],
                "confidence": round(float(class_probs[best_item]), 4),
            },
            "top3": [
                {"wasteType": self.waste_types[i], "confidence": round(float(type_probs[i]), 4)}
                for i in ranked[:3]
            ],
            "modelVersion": self.version,
            "timeMs": round((time.perf_counter() - started) * 1000),
        }
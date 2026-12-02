# EcoCycle LK AI service

A small Python (FastAPI) service that looks at a photo of a waste item and says what kind of waste it is.
The Spring Boot backend calls it; the mobile app never talks to it directly.

```
Mobile app ──photo──► Spring Boot  POST /api/v1/classifications ──► AI service  POST /classify
                      (saves it, adds the disposal guide,             (MobileNetV3 model, ONNX)
                       collection day and nearest centres)
```

## 1. Train the model (once, on Google Colab)

The model is MobileNetV3-Large (trained on ImageNet) fine-tuned on the public
[Garbage Classification dataset](https://www.kaggle.com/datasets/mostafaabla/garbage-classification)
(15,150 photos, 12 classes). The 12 classes are mapped to our waste types:

| Dataset folder | Waste type |
|---|---|
| biological | ORGANIC |
| plastic | PLASTIC |
| paper, cardboard | PAPER |
| brown-glass, green-glass, white-glass | GLASS |
| metal | METAL |
| battery | E_WASTE |
| clothes, shoes, trash | GENERAL |

1. Open <https://colab.research.google.com> → **New notebook**.
2. **Runtime → Change runtime type → T4 GPU → Save**.
3. Click the folder icon on the left and upload `training/train.py`.
4. Run:
   ```
   !pip install -q kagglehub onnx onnxruntime
   !python train.py --kaggle --out models
   ```
   It takes about 20 minutes and prints the accuracy on test photos at the end.
5. Download `models/waste_model.onnx` and `models/waste_model.json` (right click → Download)
   and put both in `ai-service/models/`.

The model files are not stored in git (see `.gitignore`). Keep a copy of them.

**Your own photos:** put them in folders (`data/plastic/*.jpg`, `data/polythene/*.jpg`, ...) and run
`python train.py --data data`. A new folder name needs a line in `CLASS_MAP` at the top of `train.py`.

## 2. Run the service

Needs Python 3.13 (python.org, tick "Add python.exe to PATH").

```bash
cd ai-service
py -m venv .venv                  # Mac/Linux: python3 -m venv .venv
.venv\Scripts\activate            # Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

- <http://localhost:8000/health> shows whether the model is loaded.
- <http://localhost:8000/docs> lets you try `POST /classify` with a photo.

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Status, model version and classes |
| POST | `/classify` | form-data `file` = photo (JPG, PNG or WEBP, max 5 MB) → waste type, confidence, top 3 |
| POST | `/reload` | Loads new model files from `models/` without stopping the service |

Example answer of `/classify`:

```json
{
  "wasteType": "GLASS",
  "confidence": 0.9312,
  "item": { "label": "green-glass", "name": "Green glass", "confidence": 0.7105 },
  "top3": [
    { "wasteType": "GLASS", "confidence": 0.9312 },
    { "wasteType": "PLASTIC", "confidence": 0.0411 },
    { "wasteType": "METAL", "confidence": 0.0102 }
  ],
  "modelVersion": "mobilenetv3-20261201-1730",
  "timeMs": 38
}
```

## Settings (environment variables)

| Name | Default | Meaning |
|---|---|---|
| `MODEL_PATH` | `models/waste_model.onnx` | The model file. The labels file is the same name with `.json`. |
| `AI_API_KEY` | empty | If set, `/classify` and `/reload` need the header `X-API-Key`. Set the same value in the backend (`AI_API_KEY`). |

## New model version / roll back

Keep each trained model (the `.json` holds its version and test accuracy). To switch, copy the
`waste_model.onnx` + `waste_model.json` you want into `models/` and call `POST /reload`.
The old model keeps answering until the new one has loaded.
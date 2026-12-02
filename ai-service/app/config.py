import os
from pathlib import Path

# The ai-service folder (this file is ai-service/app/config.py)
SERVICE_DIR = Path(__file__).resolve().parent.parent


def _path(name: str, default: str) -> Path:
    value = Path(os.getenv(name, default))
    # Relative paths are read from the ai-service folder, wherever the service is started from
    return value if value.is_absolute() else SERVICE_DIR / value


# The trained model and its labels file (both made by training/train.py)
MODEL_PATH = _path("MODEL_PATH", "models/waste_model.onnx")
LABELS_PATH = MODEL_PATH.with_suffix(".json")

# Optional shared secret. When it is set, every request (except /health) must send it
# in the "X-API-Key" header. The Spring Boot backend sends it from app.ai.api-key.
API_KEY = os.getenv("AI_API_KEY", "")

# Photos bigger than this are refused (the backend has the same 5 MB limit)
MAX_IMAGE_BYTES = 5 * 1024 * 1024
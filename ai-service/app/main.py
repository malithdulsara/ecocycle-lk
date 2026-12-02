import logging
import secrets
import threading
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile

from app import config
from app.classifier import BadImageError, WasteClassifier

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s - %(message)s")
log = logging.getLogger("ai-service")

# The loaded model. None = no model file yet (train one first, see training/README.md).
classifier: WasteClassifier | None = None
load_error: str | None = None
_reload_lock = threading.Lock()


def load_model() -> None:
    """Loads the model from disk. The old model keeps answering until the new one is ready."""
    global classifier, load_error
    with _reload_lock:
        if not config.MODEL_PATH.exists() or not config.LABELS_PATH.exists():
            load_error = f"No model yet. Put waste_model.onnx and waste_model.json in {config.MODEL_PATH.parent}"
            log.warning(load_error)
            return
        try:
            new_classifier = WasteClassifier(config.MODEL_PATH, config.LABELS_PATH)
        except Exception as error:  # a broken file must not stop the service
            load_error = f"Could not load the model: {error}"
            log.exception("Could not load the model")
            return
        classifier, load_error = new_classifier, None
        log.info("Model %s loaded (%d classes)", new_classifier.version, len(new_classifier.classes))


@asynccontextmanager
async def lifespan(_: FastAPI):
    load_model()
    yield


app = FastAPI(
    title="EcoCycle LK AI service",
    description="Takes a photo of a waste item and says which kind of waste it is.",
    version="1.0.0",
    lifespan=lifespan,
)


def check_api_key(x_api_key: str | None = Header(default=None)) -> None:
    if config.API_KEY and not secrets.compare_digest(x_api_key or "", config.API_KEY):
        raise HTTPException(status_code=401, detail="Wrong or missing X-API-Key")


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "modelLoaded": classifier is not None,
        "modelVersion": classifier.version if classifier else None,
        "classes": [c["name"] for c in classifier.classes] if classifier else [],
        "error": load_error,
    }


@app.post("/classify", dependencies=[Depends(check_api_key)])
def classify(file: UploadFile = File(...)) -> dict:
    # A plain "def" (not async): FastAPI runs it on a worker thread, so a slow photo does not block others
    model = classifier
    if model is None:
        raise HTTPException(status_code=503, detail=load_error or "The model is not loaded")

    data = file.file.read(config.MAX_IMAGE_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Please send a photo")
    if len(data) > config.MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Photo must be 5 MB or smaller")

    try:
        result = model.predict(data)
    except BadImageError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    log.info("%s -> %s %.0f%% (%d ms)", file.filename, result["wasteType"], result["confidence"] * 100, result["timeMs"])
    return result


@app.post("/reload", dependencies=[Depends(check_api_key)])
def reload_model() -> dict:
    """Loads a new model file without stopping the service (copy the new files into models/ first)."""
    load_model()
    if load_error:
        raise HTTPException(status_code=500, detail=load_error)
    return health()
"""Persistent inference worker for the DetectAI web app.

Reads JSON lines on stdin and writes JSON lines on stdout. Loads the five
models trained in the sibling ``trabalho`` project once, then classifies text
batches using exactly the same preprocessing used by the project scripts.

The worker never writes to the project directory (bytecode generation is
disabled) and only reads model artefacts.
"""

from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path

sys.dont_write_bytecode = True

PROJECT_DIR = Path(os.environ.get("PROJECT_DIR", Path(__file__).resolve().parents[2] / "trabalho")).resolve()
sys.path.insert(0, str(PROJECT_DIR))
os.chdir(PROJECT_DIR)

import numpy as np  # noqa: E402
import torch  # noqa: E402

from codigo.modelos_numpy import sigmoid  # noqa: E402
from codigo.modelos_torch import (  # noqa: E402
    ClassificadorBiLSTM,
    ClassificadorBoW,
    ClassificadorTransformer,
    DatasetTexto,
)
from codigo.vocabulario import TfidfVectorizer  # noqa: E402

torch.set_num_threads(max(1, min(4, os.cpu_count() or 2)))
torch.manual_seed(42)

MODELS = {}


class NumpyModel:
    def __init__(self, model_id: str):
        self.id = model_id
        folder = PROJECT_DIR / "models" / model_id
        info = json.loads((folder / "vectorizer.json").read_text(encoding="utf-8"))
        self.vectorizer = TfidfVectorizer()
        self.vectorizer.vocabulary_ = info["vocabulary"]
        self.vectorizer.idf_ = np.asarray(info["idf"], dtype=np.float32)
        self.inverse = {index: token for token, index in self.vectorizer.vocabulary_.items()}
        weights = np.load(folder / "model.npz")
        self.weights = weights
        self.kind = "logistic" if "logistic_w" in weights.files else "dnn"

    def transform(self, texts):
        return self.vectorizer.transform(list(texts))

    def predict(self, texts):
        matrix = self.transform(texts)
        if self.kind == "logistic":
            logits = matrix @ self.weights["logistic_w"] + float(self.weights["logistic_b"])
            probabilities = sigmoid(logits)
        else:
            hidden = np.maximum(0.0, matrix @ self.weights["dense1_w"] + self.weights["dense1_b"])
            logits = hidden @ self.weights["dense2_w"] + self.weights["dense2_b"]
            probabilities = sigmoid(logits).ravel()
        return np.asarray(probabilities, dtype=np.float64).reshape(-1)

    def token_contributions(self, matrix, row=0, limit=8):
        if self.kind == "logistic":
            effective = self.weights["logistic_w"].astype(np.float64)
        else:
            hidden = matrix[row] @ self.weights["dense1_w"] + self.weights["dense1_b"]
            mask = (hidden > 0).astype(np.float64)
            effective = ((self.weights["dense1_w"] * mask) @ self.weights["dense2_w"]).ravel()
        contributions = matrix[row] * effective
        nonzero = np.flatnonzero(contributions)
        if not len(nonzero):
            return {"positive": [], "negative": [], "considered": 0}
        values = contributions[nonzero]
        order = np.argsort(values)
        negative = [
            {"token": self.inverse.get(int(nonzero[i]), "?"), "value": float(values[i])}
            for i in order[:limit]
            if values[i] < 0
        ]
        positive = [
            {"token": self.inverse.get(int(nonzero[i]), "?"), "value": float(values[i])}
            for i in order[::-1][:limit]
            if values[i] > 0
        ]
        return {
            "positive": positive,
            "negative": negative,
            "considered": int(len(nonzero)),
        }


class TorchModel:
    def __init__(self, model_id: str):
        self.id = model_id
        folder = PROJECT_DIR / "models" / model_id
        package = torch.load(str(folder / "model.pt"), map_location="cpu", weights_only=False)
        self.vocabulary = package["vocabulary"]
        self.max_len = package["max_len"]
        name = package["model_name"]
        if name == "bow":
            self.model = ClassificadorBoW(len(self.vocabulary))
        elif name == "bilstm":
            self.model = ClassificadorBiLSTM(len(self.vocabulary))
        else:
            self.model = ClassificadorTransformer(len(self.vocabulary), self.max_len)
        self.model.load_state_dict(package["model_state"])
        self.model.eval()

    def predict(self, texts):
        dataset = DatasetTexto(list(texts), None, self.vocabulary, self.max_len)
        with torch.no_grad():
            logits = self.model(dataset.X)
            probabilities = torch.sigmoid(logits).cpu().numpy()
        return np.asarray(probabilities, dtype=np.float64).reshape(-1)


def load_models():
    started = time.time()
    for model_id in ("numpy_logistic", "numpy_dnn"):
        MODELS[model_id] = NumpyModel(model_id)
    for model_id in ("torch_bow", "torch_bilstm", "torch_transformer"):
        MODELS[model_id] = TorchModel(model_id)
    return round((time.time() - started) * 1000)


def clean_float(value):
    if value is None:
        return None
    value = float(value)
    if not np.isfinite(value):
        return None
    return value


def handle(request):
    started = time.time()
    texts = request.get("texts") or []
    requested = request.get("models") or list(MODELS)
    if not isinstance(texts, list) or any(not isinstance(text, str) for text in texts):
        raise ValueError("texts deve ser uma lista de strings")
    if not texts:
        raise ValueError("Nenhum texto recebido")
    if len(texts) > 500:
        raise ValueError("Máximo de 500 textos por pedido")
    texts = [text[:20000] for text in texts]
    results = {}
    for model_id in requested:
        if model_id not in MODELS:
            results[model_id] = {"error": f"Modelo desconhecido: {model_id}"}
            continue
        model = MODELS[model_id]
        probabilities = model.predict(texts)
        payload = {
            "probabilities": [clean_float(value) for value in probabilities],
            "labels": ["ai" if value >= 0.5 else "human" for value in probabilities],
        }
        if isinstance(model, NumpyModel):
            payload["explanations"] = []
            matrix = model.transform(texts)
            for row in range(min(len(texts), 25)):
                payload["explanations"].append(model.token_contributions(matrix, row))
        else:
            payload["explanations"] = None
        results[model_id] = payload
    return {
        "ok": True,
        "models": requested,
        "count": len(texts),
        "results": results,
        "elapsed_ms": round((time.time() - started) * 1000),
    }


def emit(payload):
    sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main():
    try:
        load_ms = load_models()
        emit({"ready": True, "models": list(MODELS), "load_ms": load_ms, "project_dir": str(PROJECT_DIR)})
    except Exception as error:  # noqa: BLE001
        emit({"ready": False, "error": f"{type(error).__name__}: {error}"})
        return

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            request = json.loads(line)
        except json.JSONDecodeError as error:
            emit({"id": None, "ok": False, "error": f"JSON inválido: {error}"})
            continue
        request_id = request.get("id")
        try:
            payload = handle(request)
            payload["id"] = request_id
            emit(payload)
        except Exception as error:  # noqa: BLE001
            import traceback
            detail = traceback.format_exc() if os.environ.get("INFERENCE_DEBUG") else ""
            emit({"id": request_id, "ok": False, "error": f"{type(error).__name__}: {error}", "detail": detail})


if __name__ == "__main__":
    main()

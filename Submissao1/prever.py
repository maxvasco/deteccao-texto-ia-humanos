# -*- coding: utf-8 -*-
"""
ficheiro: prever.py
--------------------
Gera ficheiro de submissão (CSV com id, label, probability_ai) usando
um modelo NumPy ou PyTorch já treinado.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
import torch

from .dados import ler_csv_sem_rotulo
from .vocabulario import TfidfVectorizer
from .modelos_numpy import sigmoid
from .modelos_torch import (ClassificadorBiLSTM, ClassificadorBoW,
                            ClassificadorTransformer, DatasetTexto)


def prever_numpy(pasta_modelo, dados, modelo="auto"):
    """Faz previsões com regressão logística ou DNN implementadas em NumPy."""
    # Carrega vectorizador
    info = json.loads((pasta_modelo / "vectorizer.json").read_text(encoding="utf-8"))
    vec = TfidfVectorizer()
    vec.vocabulary_ = info["vocabulary"]
    vec.idf_ = np.asarray(info["idf"], dtype=np.float32)

    # Carrega pesos
    pesos = np.load(pasta_modelo / "model.npz")
    X = vec.transform(dados["text"])
    if modelo == "auto":
        info_modelo = pasta_modelo / "model_info.json"
        if info_modelo.exists():
            modelo = json.loads(info_modelo.read_text(encoding="utf-8")).get("model_name", "auto")
        elif "logistic_w" in pesos.files:
            modelo = "logistic"  # compatibilidade com o formato antigo
        elif "dense1_w" in pesos.files:
            modelo = "dnn"
    if modelo == "logistic":
        prob = sigmoid(X @ pesos["logistic_w"] + float(pesos["logistic_b"]))
    elif modelo == "dnn":
        # A DNN treinada é: TF-IDF -> Dense -> ReLU -> Dense -> sigmoid.
        camada_oculta = np.maximum(0, X @ pesos["dense1_w"] + pesos["dense1_b"])
        prob = sigmoid(camada_oculta @ pesos["dense2_w"] + pesos["dense2_b"]).ravel()
    else:
        raise ValueError("Modelo NumPy deve ser 'logistic' ou 'dnn'.")
    return prob


def prever_torch(pasta_modelo, dados):
    """Faz previsões com modelo PyTorch."""
    pacote = torch.load(str(pasta_modelo / "model.pt"), map_location="cpu", weights_only=False)
    vocab = pacote["vocabulary"]
    nome = pacote["model_name"]
    max_len = pacote["max_len"]

    if nome == "bow":
        modelo = ClassificadorBoW(len(vocab))
    elif nome == "bilstm":
        modelo = ClassificadorBiLSTM(len(vocab))
    else:
        modelo = ClassificadorTransformer(len(vocab), max_len)

    modelo.load_state_dict(pacote["model_state"])
    modelo.eval()

    dataset = DatasetTexto(dados["text"], None, vocab, max_len)
    with torch.no_grad():
        prob = torch.sigmoid(modelo(dataset.X)).numpy()
    return prob


def main():
    parser = argparse.ArgumentParser(description="Gerar previsões para submissão")
    parser.add_argument("--model", required=True, help="Pasta do modelo (ex: models/numpy_logistic/)")
    parser.add_argument("--data", required=True, help="CSV com id, text para classificar")
    parser.add_argument("--output", required=True, help="CSV de saída com previsões")
    parser.add_argument("--type", choices=["numpy", "torch"], default="numpy",
                        help="Tipo de modelo (numpy ou torch)")
    parser.add_argument("--numpy-model", choices=["auto", "logistic", "dnn"], default="auto",
                        help="Variante NumPy; 'auto' lê a variante guardada")
    args = parser.parse_args()

    pasta = Path(args.model)
    dados = ler_csv_sem_rotulo(args.data)

    if args.type == "numpy":
        probabilidades = prever_numpy(pasta, dados, args.numpy_model)
    else:
        probabilidades = prever_torch(pasta, dados)

    resultado = pd.DataFrame({
        "id": dados["id"],
        "label": np.where(probabilidades >= 0.5, "ai", "human"),
        "probability_ai": probabilidades,
    })
    destino = Path(args.output)
    destino.parent.mkdir(parents=True, exist_ok=True)
    resultado.to_csv(destino, index=False)
    print(f"Previsões guardadas em {destino}")
    print(f"  - human: {(resultado['label'] == 'human').sum()}")
    print(f"  - ai:    {(resultado['label'] == 'ai').sum()}")


if __name__ == "__main__":
    main()

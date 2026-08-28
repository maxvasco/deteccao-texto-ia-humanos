# -*- coding: utf-8 -*-
"""
ficheiro: avaliar.py
---------------------
Avalia o modelo NumPy no dataset2 (reservado pelo professor).
Tarefa 4 do enunciado.
"""

import argparse
import json
from pathlib import Path

import numpy as np

from .dados import (codificar_rotulos, ler_csv_rotulado, metricas_classificacao)
from .vocabulario import TfidfVectorizer
from .modelos_numpy import sigmoid


def main():
    parser = argparse.ArgumentParser(description="Avaliar modelo no dataset2")
    parser.add_argument("--model", required=True, help="Pasta do modelo NumPy")
    parser.add_argument("--data", default="data/dataset2_validacao.csv", help="CSV de validação")
    args = parser.parse_args()

    pasta = Path(args.model)

    # Carrega vectorizador
    meta = json.loads((pasta / "vectorizer.json").read_text(encoding="utf-8"))
    vec = TfidfVectorizer()
    vec.vocabulary_ = meta["vocabulary"]
    vec.idf_ = np.asarray(meta["idf"], dtype=np.float32)

    # Carrega pesos
    pesos = np.load(pasta / "model.npz")

    # Avalia
    frame = ler_csv_rotulado(args.data)
    X = vec.transform(frame["text"])
    prob = sigmoid(X @ pesos["logistic_w"] + float(pesos["logistic_b"]))
    resultados = metricas_classificacao(codificar_rotulos(frame["label"]), prob)

    print(json.dumps(resultados, indent=2))


if __name__ == "__main__":
    main()

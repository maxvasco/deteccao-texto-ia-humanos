# -*- coding: utf-8 -*-
"""Treina e guarda regressão logística e DNN NumPy em pastas separadas."""

import argparse
import json
from pathlib import Path

import numpy as np

from .dados import (codificar_rotulos, guardar_json, ler_csv_rotulado,
                    metricas_classificacao, dividir_por_classes)
from .vocabulario import TfidfVectorizer
from .modelos_numpy import RegressaoLogistica, RedeNeuralSimples


def guardar_modelo(pasta, nome, modelo, vectorizador, resultados):
    """Guarda uma variante NumPy, o vectorizador e as suas métricas."""
    pasta.mkdir(parents=True, exist_ok=True)
    if nome == "logistic":
        pesos = {"logistic_w": modelo.w, "logistic_b": modelo.b}
    else:
        pesos = {
            "dense1_w": modelo.camada1.w, "dense1_b": modelo.camada1.b,
            "dense2_w": modelo.camada2.w, "dense2_b": modelo.camada2.b,
        }
    np.savez(pasta / "model.npz", **pesos)

    info = {"vocabulary": vectorizador.vocabulary_, "idf": vectorizador.idf_.tolist()}
    (pasta / "vectorizer.json").write_text(json.dumps(info), encoding="utf-8")
    guardar_json(str(pasta / "metrics.json"), resultados)
    guardar_json(str(pasta / "model_info.json"), {"model_name": nome, "framework": "numpy"})


def main():
    parser = argparse.ArgumentParser(description="Treino de modelos NumPy")
    parser.add_argument("--data", required=True, help="CSV com id, text, label")
    parser.add_argument("--model", choices=["logistic", "dnn", "all"], default="all",
                        help="Variante a treinar; 'all' cria numpy_logistic e numpy_dnn")
    parser.add_argument("--output", required=True,
                        help="Pasta-base com --model all; pasta do modelo para uma só variante")
    args = parser.parse_args()

    dados = ler_csv_rotulado(args.data)
    rotulos = codificar_rotulos(dados["label"])
    treino, validacao, teste = dividir_por_classes(rotulos)

    vectorizador = TfidfVectorizer(max_features=4000)
    X_treino = vectorizador.fit_transform(dados["text"].iloc[treino])
    X_val = vectorizador.transform(dados["text"].iloc[validacao])
    X_teste = vectorizador.transform(dados["text"].iloc[teste])
    y_treino, y_val, y_teste = rotulos[treino], rotulos[validacao], rotulos[teste]

    nomes = ["logistic", "dnn"] if args.model == "all" else [args.model]
    resultados = {}
    for nome in nomes:
        if nome == "logistic":
            print("A treinar Regressão Logística...")
            modelo = RegressaoLogistica().fit(X_treino, y_treino)
        else:
            print("A treinar Rede Neural NumPy...")
            modelo = RedeNeuralSimples(X_treino.shape[1]).fit(X_treino, y_treino, X_val, y_val)

        metricas = {
            "validacao": metricas_classificacao(y_val, modelo.predict_proba(X_val)),
            "teste": metricas_classificacao(y_teste, modelo.predict_proba(X_teste)),
        }
        resultados[nome] = metricas
        destino = Path(args.output) / f"numpy_{nome}" if args.model == "all" else Path(args.output)
        guardar_modelo(destino, nome, modelo, vectorizador, metricas)
        print(f"{nome} — F1 validação: {metricas['validacao']['f1']:.4f}")
        print(f"Guardado em {destino}")

    print("\nMétricas de treino:")
    print(json.dumps(resultados, indent=2))


if __name__ == "__main__":
    main()

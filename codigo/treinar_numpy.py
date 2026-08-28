# -*- coding: utf-8 -*-
"""
ficheiro: treinar_numpy.py
---------------------------
Treina os modelos NumPy (Regressão Logística + Rede Neural).
Tarefa 2 do enunciado.
"""

import argparse
import json
from pathlib import Path

import numpy as np

from .dados import (codificar_rotulos, guardar_json, ler_csv_rotulado,
                    metricas_classificacao, dividir_por_classes)
from .vocabulario import TfidfVectorizer
from .modelos_numpy import RegressaoLogistica, RedeNeuralSimples


def guardar_modelo(pasta, regressao, rede, vectorizador, resultados):
    """Guarda pesos, vocabulário e métricas para usar depois."""
    pasta.mkdir(parents=True, exist_ok=True)

    # Pesos dos modelos
    pesos = {
        "logistic_w": regressao.w,
        "logistic_b": regressao.b,
        "dense1_w": rede.camada1.w,
        "dense1_b": rede.camada1.b,
        "dense2_w": rede.camada2.w,
        "dense2_b": rede.camada2.b,
    }
    np.savez(pasta / "model.npz", **pesos)

    # Informação do vectorizador
    info = {"vocabulary": vectorizador.vocabulary_, "idf": vectorizador.idf_.tolist()}
    (pasta / "vectorizer.json").write_text(json.dumps(info), encoding="utf-8")
    guardar_json(str(pasta / "metrics.json"), resultados)


def main():
    parser = argparse.ArgumentParser(description="Treino dos modelos NumPy")
    parser.add_argument("--data", required=True, help="CSV com id, text, label")
    parser.add_argument("--output", required=True, help="Pasta para guardar modelos")
    args = parser.parse_args()

    # 1. Carregar dados
    dados = ler_csv_rotulado(args.data)
    rotulos = codificar_rotulos(dados["label"])
    treino, validacao, teste = dividir_por_classes(rotulos)

    # 2. Vectorização TF-IDF (só no treino!)
    vectorizador = TfidfVectorizer(max_features=4000)
    X_treino = vectorizador.fit_transform(dados["text"].iloc[treino])
    X_val = vectorizador.transform(dados["text"].iloc[validacao])
    X_teste = vectorizador.transform(dados["text"].iloc[teste])
    y_treino, y_val, y_teste = rotulos[treino], rotulos[validacao], rotulos[teste]

    # 3. Treinar Regressão Logística
    print("A treinar Regressão Logística...")
    regressao = RegressaoLogistica()
    regressao.fit(X_treino, y_treino)

    # 4. Treinar Rede Neural
    print("A treinar Rede Neural...")
    rede = RedeNeuralSimples(X_treino.shape[1])
    rede.fit(X_treino, y_treino, X_val, y_val)

    # 5. Avaliar
    resultados = {}
    for nome, modelo in [("logistic", regressao), ("dnn", rede)]:
        resultados[nome] = {
            "validacao": metricas_classificacao(y_val, modelo.predict_proba(X_val)),
            "teste": metricas_classificacao(y_teste, modelo.predict_proba(X_teste)),
        }
        print(f"{nome} - F1 validação: {resultados[nome]['validacao']['f1']:.4f}")

    # 6. Guardar
    guardar_modelo(Path(args.output), regressao, rede, vectorizador, resultados)
    print("\nMétricas de teste:")
    print(json.dumps(resultados, indent=2))


if __name__ == "__main__":
    main()

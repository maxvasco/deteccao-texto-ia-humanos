# -*- coding: utf-8 -*-
"""Avalia modelos NumPy ou PyTorch no dataset2 reservado pelo professor."""

import argparse
import json
from pathlib import Path

from .dados import codificar_rotulos, guardar_json, ler_csv_rotulado, metricas_classificacao
from .prever import prever_numpy, prever_torch


def descobrir_tipo(pasta_modelo: Path) -> str:
    """Identifica o tipo do modelo pelos pesos guardados na pasta."""
    if (pasta_modelo / "model.npz").exists():
        return "numpy"
    if (pasta_modelo / "model.pt").exists():
        return "torch"
    raise FileNotFoundError(f"Não encontrei model.npz nem model.pt em {pasta_modelo}.")


def avaliar_modelo(pasta_modelo, frame, tipo="auto", variante_numpy="auto"):
    """Calcula métricas para uma variante treinada e um DataFrame rotulado."""
    pasta = Path(pasta_modelo)
    tipo_real = descobrir_tipo(pasta) if tipo == "auto" else tipo

    if tipo_real == "numpy":
        probabilidades = prever_numpy(pasta, frame, variante_numpy)
    elif tipo_real == "torch":
        probabilidades = prever_torch(pasta, frame)
    else:
        raise ValueError("Tipo de modelo deve ser 'auto', 'numpy' ou 'torch'.")

    metricas = metricas_classificacao(codificar_rotulos(frame["label"]), probabilidades)
    return metricas, tipo_real


def main():
    parser = argparse.ArgumentParser(description="Avaliar modelo no dataset2")
    parser.add_argument("--model", required=True, help="Pasta do modelo NumPy ou PyTorch")
    parser.add_argument("--data", default="data/dataset2_validacao.csv", help="CSV de validação rotulado")
    parser.add_argument("--type", choices=["auto", "numpy", "torch"], default="auto",
                        help="Tipo de modelo; 'auto' identifica-o pelos pesos")
    parser.add_argument("--numpy-model", choices=["auto", "logistic", "dnn"], default="auto",
                        help="Variante NumPy; 'auto' lê a variante guardada")
    parser.add_argument("--output", help="Opcional: ficheiro JSON onde guardar as métricas")
    args = parser.parse_args()

    frame = ler_csv_rotulado(args.data)
    metricas, tipo_real = avaliar_modelo(
        args.model, frame, tipo=args.type, variante_numpy=args.numpy_model
    )
    resumo = {
        "model": str(args.model),
        "type": tipo_real,
        "numpy_model": args.numpy_model if tipo_real == "numpy" else None,
        "data": str(args.data),
        "metrics": metricas,
    }
    print(json.dumps(resumo, indent=2, ensure_ascii=False))

    if args.output:
        guardar_json(args.output, resumo)
        print(f"Métricas guardadas em {args.output}")


if __name__ == "__main__":
    main()

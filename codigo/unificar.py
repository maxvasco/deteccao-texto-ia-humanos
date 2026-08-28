# -*- coding: utf-8 -*-
"""
ficheiro: unificar.py
----------------------
Combina vários datasets (professor + externos) num único CSV,
removendo textos duplicados e equilibrando as classes.

Uso:  python -m codigo.unificar --origens data/dataset1_professor.csv data/dataset_externo.csv --destino data/dataset_unificado.csv
"""

import argparse
from pathlib import Path

import pandas as pd

from .dados import limpar_texto


def main():
    parser = argparse.ArgumentParser(description="Unificar múltiplos datasets")
    parser.add_argument("--origens", nargs="+", required=True,
                        help="CSVs a combinar (mínimo 1)")
    parser.add_argument("--destino", default="data/dataset_unificado.csv",
                        help="CSV de saída combinado")
    parser.add_argument("--equilibrar", action="store_true",
                        help="Equilibrar classes (downsample para o menor)")
    parser.add_argument("--max", type=int, default=0,
                        help="Máximo total de exemplos (0=todos)")
    args = parser.parse_args()

    todos = []
    for caminho in args.origens:
        df = pd.read_csv(Path(caminho))
        if "text" not in df.columns or "label" not in df.columns:
            print(f"Aviso: {caminho} não tem colunas 'text'/'label'. Ignorado.")
            continue
        df = df[["text", "label"]].dropna()
        todos.append(df)
        print(f"  {caminho}: {len(df)} exemplos")

    if not todos:
        raise ValueError("Nenhum dataset válido encontrado.")

    df = pd.concat(todos, ignore_index=True)

    # Remove duplicados (pelo texto normalizado)
    df["_texto_limpo"] = df["text"].apply(limpar_texto)
    antes = len(df)
    df = df.drop_duplicates(subset="_texto_limpo", keep="first")
    removidos = antes - len(df)
    df = df.drop(columns="_texto_limpo")
    if removidos:
        print(f"  Duplicados removidos: {removidos}")

    # Normaliza labels
    df["label"] = df["label"].apply(
        lambda x: "ai" if str(x).lower().strip() in ("ai", "1", "generated") else "human"
    )

    # Equilibrar classes (downsample)
    if args.equilibrar:
        min_cls = df["label"].value_counts().min()
        df = df.groupby("label").sample(n=min_cls, random_state=42).reset_index(drop=True)
        print(f"  Classes equilibradas para {min_cls} cada")

    # Limitar total
    if args.max and len(df) > args.max:
        df = df.sample(n=args.max, random_state=42).reset_index(drop=True)

    # Reindexar IDs
    df.insert(0, "id", [f"UNI-{i+1:06d}" for i in range(len(df))])

    destino = Path(args.destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(destino, index=False)

    resumo = df["label"].value_counts()
    print(f"\nUnificado: {destino}")
    print(f"Total: {len(df)} exemplos (human: {resumo.get('human',0)}, ai: {resumo.get('ai',0)})")


if __name__ == "__main__":
    main()

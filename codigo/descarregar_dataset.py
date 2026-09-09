# -*- coding: utf-8 -*-
"""
ficheiro: descarregar_dataset.py
---------------------------------
Descarrega datasets reais do HuggingFace para detecção de texto gerado por IA.
Uso: python -m codigo.descarregar_dataset --saida data/dataset_externo.csv --max 2000
"""

import argparse
import os
import warnings
from pathlib import Path

import pandas as pd

warnings.filterwarnings("ignore", category=UserWarning, module="huggingface_hub")
warnings.filterwarnings("ignore", category=FutureWarning)


def main():
    parser = argparse.ArgumentParser(description="Descarregar dataset do HuggingFace")
    parser.add_argument("--saida", default="data/dataset_externo.csv",
                        help="Caminho para guardar o CSV")
    parser.add_argument("--max", type=int, default=2000,
                        help="Número máximo de exemplos")
    parser.add_argument("--nome", default="silentone0725/ai-human-text-detection-v1",
                        help="Nome do dataset no HuggingFace")
    parser.add_argument("--forcar", action="store_true",
                        help="Descarregar de novo mesmo que o ficheiro já exista")
    args = parser.parse_args()

    caminho = Path(args.saida)
    if caminho.exists() and not args.forcar:
        df_existente = pd.read_csv(caminho)
        print(f"Já existe '{caminho}' ({len(df_existente)} exemplos). "
              f"A saltar o download (use --forcar para repetir).")
        return

    print(f"A carregar '{args.nome}' do HuggingFace...")

    try:
        from datasets import load_dataset
    except ImportError:
        import subprocess
        print("A instalar 'datasets'...")
        subprocess.check_call(["pip", "install", "-q", "datasets"])
        from datasets import load_dataset

    # Dica: se a transferência parecer demorada, veja o progresso em ~/.cache/huggingface/hub
    print("A transferir o dataset (pode demorar alguns minutos na primeira vez)...")
    ds = load_dataset(args.nome)

    linhas = []
    for split in ds.keys():
        for item in ds[split]:
            label_raw = str(item["label"]).strip().lower()
            label = "ai" if label_raw in ("ai", "1", "generated") else "human"
            linhas.append({"text": item["text"], "label": label})
            if args.max and len(linhas) >= args.max:
                break
        if args.max and len(linhas) >= args.max:
            break

    df = pd.DataFrame(linhas)
    if args.max and len(df) > args.max:
        df = df.sample(n=args.max, random_state=42).reset_index(drop=True)

    df.insert(0, "id", [f"EXT-{i+1:06d}" for i in range(len(df))])
    caminho.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(caminho, index=False)

    resumo = df["label"].value_counts()
    print(f"\nGuardado: {caminho}")
    print(f"Total: {len(df)} exemplos")
    print(f"human: {resumo.get('human', 0)}  |  ai: {resumo.get('ai', 0)}")


if __name__ == "__main__":
    main()

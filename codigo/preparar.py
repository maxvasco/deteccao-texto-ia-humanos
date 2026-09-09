# -*- coding: utf-8 -*-
"""
ficheiro: preparar.py
----------------------
Prepara os datasets fornecidos pelo professor para o formato usado no projecto.
Tarefa 1 do enunciado.
"""

from pathlib import Path
import pandas as pd


def preparar_dataset1(pasta="dataset1", destino="data/dataset1_professor.csv"):
    """
    Junta inputs e outputs do dataset1 (que estão em ficheiros separados).
    O professor usa tabulações como separador.
    """
    origem = Path(pasta)
    entradas = pd.read_csv(origem / "dataset1_inputs.csv", sep="\t", encoding="utf-8-sig")
    saidas = pd.read_csv(origem / "dataset1_outputs.csv", sep="\t", encoding="utf-8-sig")
    dados = entradas.merge(saidas, on="ID", validate="one_to_one")
    dados = dados.rename(columns={"ID": "id", "Text": "text", "Label": "label"})
    dados["label"] = dados["label"].str.lower()
    Path(destino).parent.mkdir(parents=True, exist_ok=True)
    dados[["id", "text", "label"]].to_csv(destino, index=False)
    return dados


def preparar_dataset2_validacao(pasta="dataset1", destino="data/dataset2_validacao.csv"):
    """
    Lê dataset2 (formato: ID;texto;label numa linha).
    O texto pode conter ; por isso separamos pelo primeiro e último ";".
    """
    origem = Path(pasta) / "dataset2_complete.csv"
    registos = []
    with origem.open(encoding="utf-8", errors="replace") as f:
        next(f)  # skip header
        for linha in f:
            linha = linha.rstrip("\n\r")
            primeiro = linha.find(";")
            ultimo = linha.rfind(";")
            if primeiro <= 0 or ultimo <= primeiro:
                continue
            registos.append({
                "id": linha[:primeiro],
                "text": linha[primeiro + 1:ultimo],
                "label": linha[ultimo + 1:].strip().lower(),
            })
    dados = pd.DataFrame(registos)
    Path(destino).parent.mkdir(parents=True, exist_ok=True)
    dados.to_csv(destino, index=False)
    return dados


if __name__ == "__main__":
    raiz = Path(__file__).resolve().parents[1]
    treino = preparar_dataset1(str(raiz / "dataset1"), str(raiz / "data" / "dataset1_professor.csv"))
    validacao = preparar_dataset2_validacao(str(raiz / "dataset1"), str(raiz / "data" / "dataset2_validacao.csv"))
    print(f"Dataset1 (professor): {len(treino)} exemplos")
    print(f"Dataset2 (validação externa): {len(validacao)} exemplos")

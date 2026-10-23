# -*- coding: utf-8 -*-
"""
ficheiro: preparar.py
----------------------
Prepara os datasets fornecidos pelo professor para o formato usado no projecto.
Tarefa 1 do enunciado.
"""

from pathlib import Path
import argparse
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


def preparar_ficheiro(origem, destino):
    """Normaliza CSVs para id,text e, quando existir, label."""
    origem = Path(origem)
    # O Dataset 1 do professor vem dividido em inputs e outputs.
    if origem.name.lower() == "dataset1_inputs.csv":
        saidas = origem.with_name("dataset1_outputs.csv")
        if not saidas.exists():
            raise FileNotFoundError(f"Falta o ficheiro complementar: {saidas}")
        dados = pd.read_csv(origem, sep="\t", encoding="utf-8-sig")
        rotulos = pd.read_csv(saidas, sep="\t", encoding="utf-8-sig")
        resultado = dados.merge(rotulos, on="ID", validate="one_to_one")
        resultado = resultado.rename(columns={"ID": "id", "Text": "text", "Label": "label"})
        resultado["label"] = resultado["label"].str.strip().str.lower()
        destino = Path(destino)
        destino.parent.mkdir(parents=True, exist_ok=True)
        resultado[["id", "text", "label"]].to_csv(destino, index=False)
        return resultado[["id", "text", "label"]]
    if origem.name.lower() == "dataset1_outputs.csv":
        raise ValueError("Seleccione dataset1_inputs.csv: os rótulos são lidos automaticamente de dataset1_outputs.csv.")
    if origem.name.lower() == "dataset2_complete.csv":
        return preparar_dataset2_validacao(origem.parent, destino)
    try:
        # Detecta separador automaticamente (vírgula, ponto e vírgula ou tabulação).
        dados = pd.read_csv(origem, sep=None, engine="python", encoding="utf-8-sig")
    except (UnicodeDecodeError, pd.errors.ParserError):
        dados = pd.read_csv(origem, sep=";", encoding="utf-8-sig", engine="python")
    # Se o primeiro registo foi interpretado como cabe?alho mas n?o parece um nome
    # de coluna, rel? como ficheiro sem cabe?alho (um texto por linha).
    nomes = {str(c).strip().lower() for c in dados.columns}
    if not nomes.intersection({"id", "text", "texto", "label", "rotulo"}):
        dados = pd.read_csv(origem, header=None, sep=None, engine="python", encoding="utf-8-sig")
        dados.columns = ["text"] if len(dados.columns) == 1 else ["text"] + [f"extra_{i}" for i in range(1, len(dados.columns))]
    colunas = {str(c).strip().lower(): c for c in dados.columns}
    texto = colunas.get("text") or colunas.get("texto")
    rotulo = colunas.get("label") or colunas.get("rotulo")
    identificador = colunas.get("id")
    # Suporta também datasets contendo apenas texto, sem cabeçalho ou label.
    if texto is None:
        if len(dados.columns) == 1:
            texto = dados.columns[0]
        else:
            raise ValueError("O CSV deve conter uma coluna 'text'/'texto', mesmo quando não possui label.")
    resultado = pd.DataFrame({
        "id": dados[identificador] if identificador else range(1, len(dados) + 1),
        "text": dados[texto],
    })
    if rotulo is not None:
        resultado["label"] = dados[rotulo].astype("string").str.strip().str.lower()
        resultado = resultado.dropna(subset=["text", "label"])
        mapa = {"1": "ai", "generated": "ai", "ai": "ai", "0": "human", "human": "human"}
        resultado["label"] = resultado["label"].map(mapa).fillna(resultado["label"])
    else:
        resultado = resultado.dropna(subset=["text"])
    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    resultado.to_csv(destino, index=False)
    return resultado


if __name__ == "__main__":
    raiz = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description="Preparar um dataset fornecido pelo professor")
    parser.add_argument("--dataset", choices=("dataset1", "dataset2"), default="dataset1",
                        help="Origem: dataset1 (inputs + outputs) ou dataset2_complete")
    parser.add_argument("--origem", default=None, help="Caminho para um CSV de origem arbitr?rio")
    parser.add_argument("--saida", default=None, help="Nome do CSV de sa?da, gravado em data/")
    args = parser.parse_args()
    destino = args.saida or ("dataset1_professor.csv" if args.dataset == "dataset1" else "dataset2_validacao.csv")
    if Path(destino).name != destino:
        parser.error("--saida deve ser apenas um nome de ficheiro, sem pastas")
    caminho_saida = raiz / "data" / (destino if destino.lower().endswith(".csv") else destino + ".csv")
    if args.origem:
        dados = preparar_ficheiro(args.origem, caminho_saida)
    elif args.dataset == "dataset1":
        dados = preparar_dataset1(str(raiz / "dataset1"), str(caminho_saida))
    else:
        dados = preparar_dataset2_validacao(str(raiz / "dataset1"), str(caminho_saida))
    print(f"Dataset preparado: {caminho_saida.relative_to(raiz)} ({len(dados)} exemplos)")

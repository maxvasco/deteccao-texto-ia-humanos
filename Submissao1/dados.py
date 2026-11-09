# -*- coding: utf-8 -*-
"""
ficheiro: dados.py
------------------
Funções para carregar, limpar, dividir e avaliar os dados.
Baseado nas aulas práticas (Aula 1 - dataset.py, Aula 2 - data.py).
"""

import re
import json
import numpy as np
import pandas as pd
from pathlib import Path


def limpar_texto(texto: str) -> str:
    """Normaliza o texto: minúsculas, só letras, sem espaços duplicados."""
    texto = str(texto).lower()
    texto = re.sub(r"[^a-z\s]", " ", texto)       # remove pontuação e números
    return re.sub(r"\s+", " ", texto).strip()      # espaços duplicados -> um espaço


def ler_csv_rotulado(caminho: str) -> pd.DataFrame:
    """Lê um CSV com colunas id, text, label (human/ai)."""
    dados = pd.read_csv(caminho)
    # Verifica se as colunas obrigatórias existem
    obrigatorias = {"text", "label"}
    if not obrigatorias.issubset(dados.columns):
        raise ValueError(f"Faltam colunas: {sorted(obrigatorias - set(dados.columns))}")
    dados = dados.dropna(subset=["text", "label"]).copy()
    dados["label"] = dados["label"].str.lower().str.strip()
    # Só aceitamos human ou ai
    if not set(dados["label"]).issubset({"human", "ai"}):
        raise ValueError("label deve ser 'human' ou 'ai'.")
    return dados.reset_index(drop=True)


def ler_csv_sem_rotulo(caminho: str) -> pd.DataFrame:
    """Lê um CSV com colunas id, text (para submissão)."""
    dados = pd.read_csv(caminho)
    if not {"id", "text"}.issubset(dados.columns):
        raise ValueError("CSV de submissão precisa de colunas 'id' e 'text'.")
    return dados.dropna(subset=["text"]).reset_index(drop=True)


def dividir_por_classes(rotulos, seed=42, treino_ratio=0.70, val_ratio=0.15):
    """
    Divide os índices de forma estratificada (proporção por classe).
    Retorna índices para treino, validação e teste.
    """
    rng = np.random.default_rng(seed)
    rotulos = np.asarray(rotulos)
    grupos = []
    for valor in np.unique(rotulos):
        idx = np.flatnonzero(rotulos == valor)
        rng.shuffle(idx)
        n_treino = max(1, int(len(idx) * treino_ratio))
        n_val = max(1, int(len(idx) * val_ratio))
        grupos.append((idx[:n_treino], idx[n_treino:n_treino+n_val], idx[n_treino+n_val:]))
    treino = np.concatenate([g[0] for g in grupos])
    val = np.concatenate([g[1] for g in grupos])
    teste = np.concatenate([g[2] for g in grupos])
    rng.shuffle(treino); rng.shuffle(val); rng.shuffle(teste)
    return treino, val, teste


def codificar_rotulos(rotulos):
    """Converte 'human' -> 0.0, 'ai' -> 1.0."""
    return np.asarray([1.0 if str(r).lower() == "ai" else 0.0 for r in rotulos], dtype=np.float32)


def metricas_classificacao(verdadeiros, probabilidades, limiar=0.5):
    """
    Calcula accuracy, precision, recall, F1 sem dependências externas.
    (semelhante ao que foi feito nas aulas de avaliação)
    """
    verdadeiros = np.asarray(verdadeiros).astype(int)
    previstos = (np.asarray(probabilidades) >= limiar).astype(int)
    tp = int(np.sum((previstos == 1) & (verdadeiros == 1)))   # verdadeiros positivos
    tn = int(np.sum((previstos == 0) & (verdadeiros == 0)))   # verdadeiros negativos
    fp = int(np.sum((previstos == 1) & (verdadeiros == 0)))   # falsos positivos
    fn = int(np.sum((previstos == 0) & (verdadeiros == 1)))   # falsos negativos
    acc = (tp + tn) / max(1, len(verdadeiros))
    prec = tp / max(1, tp + fp)
    rev = tp / max(1, tp + fn)
    f1 = 2 * prec * rev / max(1e-12, prec + rev)
    return {"accuracy": acc, "precision": prec, "recall": rev, "f1": f1,
            "tp": tp, "tn": tn, "fp": fp, "fn": fn}


def guardar_json(caminho: str, conteudo: dict):
    """Guarda dicionário como JSON, criando pastas se necessário."""
    alvo = Path(caminho)
    alvo.parent.mkdir(parents=True, exist_ok=True)
    alvo.write_text(json.dumps(conteudo, indent=2), encoding="utf-8")

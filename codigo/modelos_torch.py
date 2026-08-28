# -*- coding: utf-8 -*-
"""
ficheiro: modelos_torch.py
--------------------------
Modelos PyTorch para classificação de texto (human vs ai).
Inspirado nas Aulas 3, 4 e 5:
  - Aula 3: redes densas (BoW), CNN
  - Aula 4: RNN / LSTM / GRU para texto
  - Aula 5: Transformers
"""

import re
from collections import Counter

import torch
from torch import nn

from .dados import limpar_texto


# ---------------------------------------------------------------------------
# Vocabulário (mapeia palavras para índices)
# ---------------------------------------------------------------------------
def construir_vocabulario(textos, max_palavras=5000):
    """
    Cria um dicionário palavra -> índice a partir dos textos de treino.
    tokens especiais: <pad> (0) para preenchimento, <unk> (1) para palavras desconhecidas.
    """
    contador = Counter(palavra for texto in textos for palavra in limpar_texto(texto).split())
    vocab = {"<pad>": 0, "<unk>": 1}
    vocab.update({palavra: i for i, (palavra, _) in enumerate(contador.most_common(max_palavras - 2), 2)})
    return vocab


def codificar(texto, vocab, max_len=100):
    """
    Converte texto para lista de índices, truncando ou preenchendo até max_len.
    """
    palavras = limpar_texto(texto).split()[:max_len]
    indices = [vocab.get(p, 1) for p in palavras]          # 1 = <unk>
    return indices + [0] * (max_len - len(indices))         # 0 = <pad>


# ---------------------------------------------------------------------------
# Dataset PyTorch
# ---------------------------------------------------------------------------
class DatasetTexto(torch.utils.data.Dataset):
    """
    Dataset que guarda textos já convertidos em tensores de índices.
    Se labels for None, funciona sem supervisão (para submissão).
    """

    def __init__(self, textos, labels, vocab, max_len):
        self.X = torch.tensor([codificar(t, vocab, max_len) for t in textos], dtype=torch.long)
        self.y = None if labels is None else torch.tensor(labels, dtype=torch.float32)

    def __len__(self):
        return len(self.X)

    def __getitem__(self, idx):
        if self.y is not None:
            return self.X[idx], self.y[idx]
        return self.X[idx]


# ---------------------------------------------------------------------------
# Classificador BoW (média de embeddings) - Aula 3
# ---------------------------------------------------------------------------
class ClassificadorBoW(nn.Module):
    """
    Bag-of-Words: média dos embeddings seguida de MLP simples.
    """

    def __init__(self, tamanho_vocab, dim_embedding=64):
        super().__init__()
        self.embedding = nn.Embedding(tamanho_vocab, dim_embedding, padding_idx=0)
        self.mlp = nn.Sequential(
            nn.Linear(dim_embedding, 64),
            nn.ReLU(),
            nn.Dropout(0.25),
            nn.Linear(64, 1),
        )

    def forward(self, tokens):
        # Média dos embeddings (ignorando padding)
        mascara = (tokens != 0).unsqueeze(-1)
        emb = self.embedding(tokens)
        media = (emb * mascara).sum(1) / mascara.sum(1).clamp(min=1)
        return self.mlp(media).squeeze(1)


# ---------------------------------------------------------------------------
# Classificador BiLSTM - Aula 4
# ---------------------------------------------------------------------------
class ClassificadorBiLSTM(nn.Module):
    """
    LSTM bidirecional com 2 camadas.
    Usa o estado final concatenado para classificar.
    """

    def __init__(self, tamanho_vocab, dim_embedding=64, dim_escondida=64):
        super().__init__()
        self.embedding = nn.Embedding(tamanho_vocab, dim_embedding, padding_idx=0)
        self.lstm = nn.LSTM(dim_embedding, dim_escondida, num_layers=2,
                            batch_first=True, bidirectional=True, dropout=0.2)
        self.classificador = nn.Sequential(
            nn.Dropout(0.3),
            nn.Linear(dim_escondida * 2, 1),
        )

    def forward(self, tokens):
        _, (hidden, _) = self.lstm(self.embedding(tokens))
        # Concatena último hidden forward + backward
        estado = torch.cat((hidden[-2], hidden[-1]), dim=1)
        return self.classificador(estado).squeeze(1)


# ---------------------------------------------------------------------------
# Classificador Transformer (pequeno) - Aula 5
# ---------------------------------------------------------------------------
class ClassificadorTransformer(nn.Module):
    """
    Transformer codificador treinado de raiz (sem pré-treino).
    """

    def __init__(self, tamanho_vocab, max_len=100, dim_embedding=64, cabecas=4):
        super().__init__()
        self.embedding = nn.Embedding(tamanho_vocab, dim_embedding, padding_idx=0)
        self.posicao = nn.Embedding(max_len, dim_embedding)
        bloco = nn.TransformerEncoderLayer(dim_embedding, cabecas, 128, 0.2, batch_first=True)
        self.codificador = nn.TransformerEncoder(bloco, num_layers=2)
        self.classificador = nn.Linear(dim_embedding, 1)

    def forward(self, tokens):
        # Codificação posicional
        pos = torch.arange(tokens.shape[1], device=tokens.device).unsqueeze(0)
        x = self.embedding(tokens) + self.posicao(pos)
        # Transformer com máscara de padding
        x = self.codificador(x, src_key_padding_mask=tokens.eq(0))
        # Pooling: média sobre tokens não-padding
        mascara = tokens.ne(0).unsqueeze(-1)
        media = (x * mascara).sum(1) / mascara.sum(1).clamp(min=1)
        return self.classificador(media).squeeze(1)

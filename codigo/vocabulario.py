# -*- coding: utf-8 -*-
"""
ficheiro: vocabulario.py
------------------------
Vectorização TF-IDF feita à mão com NumPy.
Inspirado nos exercícios de processamento de texto das aulas.
"""

import re
import numpy as np
from .dados import limpar_texto


class TfidfVectorizer:
    """
    Vectorizador TF-IDF com unigramas e bigramas.
    O vocabulário é aprendido APENAS no treino (fit).
    """

    def __init__(self, max_features=4000, ngram_range=(1, 2)):
        self.max_features = max_features
        self.ngram_range = ngram_range
        self.vocabulary_ = {}       # palavra -> índice
        self.idf_ = None            # pesos IDF

    def _extrair_tokens(self, texto):
        """Parte o texto em palavras e cria n-gramas."""
        palavras = re.findall(r"[a-z]+", limpar_texto(texto))
        tokens = []
        for n in range(self.ngram_range[0], self.ngram_range[1] + 1):
            # Exemplo: n=2 -> "hello_world"
            tokens.extend("_".join(palavras[i:i+n]) for i in range(len(palavras) - n + 1))
        return tokens

    def fit(self, textos):
        """Aprende o vocabulário e calcula IDF a partir dos textos de treino."""
        documentos = [self._extrair_tokens(t) for t in textos]
        frequencia = {}               # contagem total de cada token
        frequencia_doc = {}           # em quantos documentos cada token aparece
        for tokens in documentos:
            vistos = set(tokens)
            for token in tokens:
                frequencia[token] = frequencia.get(token, 0) + 1
            for token in vistos:
                frequencia_doc[token] = frequencia_doc.get(token, 0) + 1
        # Escolhe os max_features tokens mais frequentes
        ranking = sorted(frequencia, key=lambda t: (-frequencia[t], t))[:self.max_features]
        self.vocabulary_ = {t: i for i, t in enumerate(ranking)}
        n = len(documentos)
        self.idf_ = np.ones(len(ranking), dtype=np.float32)
        for token, idx in self.vocabulary_.items():
            # Fórmula IDF: log((1+N) / (1+df)) + 1  (evita divisão por zero)
            self.idf_[idx] = np.log((1 + n) / (1 + frequencia_doc[token])) + 1
        return self

    def transform(self, textos):
        """Converte textos para matriz TF-IDF usando o vocabulário aprendido."""
        matriz = np.zeros((len(textos), len(self.vocabulary_)), dtype=np.float32)
        for linha, texto in enumerate(textos):
            tokens = self._extrair_tokens(texto)
            for token in tokens:
                if token in self.vocabulary_:
                    matriz[linha, self.vocabulary_[token]] += 1
            total = matriz[linha].sum()
            if total > 0:
                matriz[linha] /= total      # normalização TF
        return matriz * self.idf_           # multiplica pelo IDF

    def fit_transform(self, textos):
        """Fit + transform num passo só."""
        return self.fit(textos).transform(textos)

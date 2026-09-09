# -*- coding: utf-8 -*-
"""
ficheiro: modelos_numpy.py
--------------------------
Modelos de classificação binária feitos apenas com NumPy.
Inspirado nas Aulas 1 (regressão logística) e Aula 2 (redes neuronais).

Contém:
  - RegressaoLogistica  -> regressão logística com gradiente descendente
  - RedeNeuralSimples   -> rede com 1 camada escondida, SGD e sigmóide
"""

import copy
import numpy as np


# ---------------------------------------------------------------------------
# Função de ativação (Aula 2 - activation.py)
# ---------------------------------------------------------------------------
def sigmoid(x):
    """Sigmóide: mapeia qualquer valor real para (0, 1)."""
    return np.where(x >= 0, 1 / (1 + np.exp(-x)), np.exp(x) / (1 + np.exp(x)))


# ---------------------------------------------------------------------------
# Regressão Logística (Aula 1 - logistic_regression_incomp.py)
# ---------------------------------------------------------------------------
class RegressaoLogistica:
    """
    Regressão logística binária com gradiente descendente.
    w = w - lr * ( (X^T * (y_pred - y)) / N + l2 * w )
    """

    def __init__(self, learning_rate=0.05, epochs=250, l2=1e-4):
        self.lr = learning_rate
        self.epochs = epochs
        self.l2 = l2

    def fit(self, X, y):
        """Treina o modelo com gradiente descendente."""
        rng = np.random.default_rng(42)
        self.w = rng.normal(0, 0.01, X.shape[1]).astype(np.float32)
        self.b = 0.0
        for _ in range(self.epochs):
            # forward: probabilidade sigmóide
            prob = sigmoid(X @ self.w + self.b)
            erro = prob - y
            # backward: gradiente com regularização L2
            self.w -= self.lr * ((X.T @ erro) / len(X) + self.l2 * self.w)
            self.b -= self.lr * erro.mean()
        return self

    def predict_proba(self, X):
        """Devolve a probabilidade de ser classe 'ai' (1)."""
        return sigmoid(X @ self.w + self.b)

    def predict(self, X):
        """Devolve 0 (human) ou 1 (ai) conforme limiar 0.5."""
        return (self.predict_proba(X) >= 0.5).astype(int)


# ---------------------------------------------------------------------------
# Camada densa (Aula 2 - layers.py)
# ---------------------------------------------------------------------------
class CamadaDensa:
    """
    Camada fully-connected com SGD simples (sem momentum).
    w = w - lr * ( (X^T * grad) / N + l2 * w )
    """

    def __init__(self, entrada, saida, rng):
        # Inicialização He (boa para ReLU)
        self.w = rng.normal(0, np.sqrt(2 / entrada), (entrada, saida)).astype(np.float32)
        self.b = np.zeros((1, saida), dtype=np.float32)
        self.cache = None  # guarda X para o backward

    def forward(self, X):
        """forward: Y = X @ W + B"""
        self.cache = X
        return X @ self.w + self.b

    def backward(self, grad, lr, l2):
        """
        backward: calcula gradientes e actualiza pesos com SGD.
        grad_w = (X^T * grad) / N + l2 * w
        grad_b = média do gradiente
        """
        X = self.cache
        grad_w = X.T @ grad / len(X) + self.l2_penalty(l2)
        grad_b = grad.mean(axis=0, keepdims=True)
        grad_X = grad @ self.w.T  # erro a passar para trás
        # SGD: w = w - lr * grad
        self.w -= lr * grad_w
        self.b -= lr * grad_b
        return grad_X

    def l2_penalty(self, l2):
        """Termo de regularização L2."""
        return l2 * self.w


# ---------------------------------------------------------------------------
# Rede Neural Simples (Aula 2 - neuralnet.py simplificado)
# ---------------------------------------------------------------------------
class RedeNeuralSimples:
    """
    Rede neural feedforward com:
      - 1 camada escondida (ReLU)
      - 1 camada de saída (sigmóide)
      - SGD com regularização L2
      - early stopping
    """

    def __init__(self, dim_entrada, dim_escondida=64, lr=0.01, epochs=100, l2=1e-4, paciencia=10, seed=42):
        rng = np.random.default_rng(seed)
        self.camada1 = CamadaDensa(dim_entrada, dim_escondida, rng)
        self.camada2 = CamadaDensa(dim_escondida, 1, rng)
        self.lr = lr
        self.epochs = epochs
        self.l2 = l2
        self.paciencia = paciencia

    def forward(self, X, treino=False):
        """forward: X -> Dense -> ReLU -> Dense -> Sigmoid"""
        self.z1 = self.camada1.forward(X)
        self.a1 = np.maximum(0, self.z1)     # ReLU
        self.z2 = self.camada2.forward(self.a1)
        return sigmoid(self.z2).ravel()

    @staticmethod
    def perda_bce(y, p):
        """Binary Cross-Entropy: - média( y*log(p) + (1-y)*log(1-p) )"""
        p = np.clip(p, 1e-7, 1 - 1e-7)
        return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))

    def fit(self, X, y, X_val=None, y_val=None):
        """Treina com early stopping pela perda de validação."""
        best_loss = np.inf
        best_params = None
        parado = 0
        self.historico = []

        for epoch in range(1, self.epochs + 1):
            # --- forward ---
            prob = self.forward(X, treino=True)
            # --- backward ---
            grad = (prob - y).reshape(-1, 1)
            grad = self.camada2.backward(grad, self.lr, self.l2)
            # derivada da ReLU: 1 onde z1 > 0
            grad *= (self.z1 > 0)
            self.camada1.backward(grad, self.lr, self.l2)

            # --- validação ---
            prob_val = self.predict_proba(X_val if X_val is not None else X)
            loss = self.perda_bce(y_val if y_val is not None else y, prob_val)
            self.historico.append(loss)

            if loss < best_loss - 1e-5:
                best_loss = loss
                best_params = (copy.deepcopy(self.camada1.w), copy.deepcopy(self.camada1.b),
                               copy.deepcopy(self.camada2.w), copy.deepcopy(self.camada2.b))
                parado = 0
            else:
                parado += 1
                if parado >= self.paciencia:
                    break  # early stopping

        # Restaura os melhores pesos
        if best_params is not None:
            self.camada1.w, self.camada1.b, self.camada2.w, self.camada2.b = best_params
        return self

    def predict_proba(self, X):
        """Probabilidade de ser 'ai'."""
        return self.forward(X, treino=False)

    def predict(self, X):
        """Classe prevista: 0 (human) ou 1 (ai)."""
        return (self.predict_proba(X) >= 0.5).astype(int)

# -*- coding: utf-8 -*-
"""
ficheiro: treinar_torch.py
---------------------------
Treina modelos PyTorch (BoW, BiLSTM, Transformer).
Tarefa 3 do enunciado.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader

import matplotlib
matplotlib.use("Agg")   # sem janela gráfica: guarda as figuras em ficheiro
import matplotlib.pyplot as plt

from .dados import (codificar_rotulos, guardar_json, ler_csv_rotulado,
                    metricas_classificacao, dividir_por_classes)
from .modelos_torch import (ClassificadorBiLSTM, ClassificadorBoW,
                            ClassificadorTransformer, DatasetTexto,
                            construir_vocabulario)


def avaliar(modelo, loader, dispositivo):
    """
    Avalia o modelo num conjunto sem actualizar pesos.
    Retorna (perda_média, métricas).
    """
    modelo.eval()
    perda_fn = nn.BCEWithLogitsLoss()
    perdas = []
    verdadeiros = []
    probabilidades = []

    with torch.no_grad():
        for textos, rotulos in loader:
            logits = modelo(textos.to(dispositivo))
            perdas.append(perda_fn(logits, rotulos.to(dispositivo)).item())
            verdadeiros.extend(rotulos.numpy())
            probabilidades.extend(torch.sigmoid(logits).cpu().numpy())

    return float(np.mean(perdas)), metricas_classificacao(verdadeiros, probabilidades)


def desenhar_curvas(history, destino):
    """
    Desenha as learning curves (acc e loss de treino vs validação)
    tal como nas aulas (pratica6_transformer_llm.ipynb) e guarda em PNG.
    """
    fig, axes = plt.subplots(1, 2, figsize=(12, 4))
    for ax, metric in zip(axes, ["acc", "loss"]):
        ax.plot(history[f"train_{metric}"], label="train")
        ax.plot(history[f"val_{metric}"],   label="val")
        ax.set_title(metric.capitalize())
        ax.set_xlabel("Epoch")
        ax.legend()
    plt.tight_layout()
    fig.savefig(destino, dpi=150)
    plt.close(fig)
    print(f"Curvas de aprendizagem guardadas em {destino}")


def criar_modelo(nome, tam_vocab, comprimento):
    """Cria o modelo PyTorch escolhido."""
    modelos = {
        "bow": ClassificadorBoW(tam_vocab),
        "bilstm": ClassificadorBiLSTM(tam_vocab),
        "transformer": ClassificadorTransformer(tam_vocab, comprimento),
    }
    return modelos[nome]


def treinar_e_guardar(nome, pasta, loader_treino, loader_val, loader_teste,
                      tamanho_vocab, comprimento, epocas, dispositivo, vocabulario):
    """Treina uma variante PyTorch e guarda pesos, métricas e curvas."""
    torch.manual_seed(42)
    modelo = criar_modelo(nome, tamanho_vocab, comprimento).to(dispositivo)
    otimizador = torch.optim.AdamW(modelo.parameters(), lr=1e-3, weight_decay=1e-4)
    perda_fn = nn.BCEWithLogitsLoss()

    melhor_perda = float("inf")
    melhores_pesos = None
    melhores_metricas_val = None
    parado = 0
    history = {"train_acc": [], "train_loss": [], "val_acc": [], "val_loss": []}

    print(f"\n=== Treino PyTorch: {nome} ===")
    for epoca in range(epocas):
        modelo.train()
        for textos, labels in loader_treino:
            otimizador.zero_grad()
            logits = modelo(textos.to(dispositivo))
            perda = perda_fn(logits, labels.to(dispositivo))
            perda.backward()
            torch.nn.utils.clip_grad_norm_(modelo.parameters(), 1.0)
            otimizador.step()

        perda_treino, metricas_treino = avaliar(modelo, loader_treino, dispositivo)
        perda_val, metricas = avaliar(modelo, loader_val, dispositivo)
        history["train_loss"].append(perda_treino)
        history["train_acc"].append(metricas_treino["accuracy"])
        history["val_loss"].append(perda_val)
        history["val_acc"].append(metricas["accuracy"])
        print(f"Época {epoca + 1}: perda={perda_val:.4f} F1={metricas['f1']:.4f}")

        if perda_val < melhor_perda:
            melhor_perda = perda_val
            melhores_pesos = {k: v.cpu().clone() for k, v in modelo.state_dict().items()}
            melhores_metricas_val = dict(metricas)
            parado = 0
        else:
            parado += 1
            if parado >= 5:
                print("Early stopping!")
                break

    modelo.load_state_dict(melhores_pesos)
    perda_teste, metricas_teste = avaliar(modelo, loader_teste, dispositivo)

    pasta.mkdir(parents=True, exist_ok=True)
    torch.save({
        "model_state": modelo.state_dict(),
        "model_name": nome,
        "vocabulary": vocabulario,
        "max_len": comprimento,
    }, pasta / "model.pt")
    guardar_json(str(pasta / "metrics.json"), {
        "val_loss": melhor_perda,
        "val": melhores_metricas_val,
        "test_loss": perda_teste,
        "test": metricas_teste,
    })
    guardar_json(str(pasta / "history.json"), history)
    desenhar_curvas(history, pasta / "learning_curves.png")
    print(f"\nMétricas de teste ({nome}):")
    print(json.dumps(metricas_teste, indent=2))
    return metricas_teste


def main():
    parser = argparse.ArgumentParser(description="Treino de modelos PyTorch")
    parser.add_argument("--data", required=True, help="CSV com id, text, label")
    parser.add_argument("--model", choices=["bow", "bilstm", "transformer", "all"], default="bilstm",
                        help="Variante a treinar; use 'all' para treinar BoW, BiLSTM e Transformer")
    parser.add_argument("--output", required=True,
                        help="Pasta do modelo; com --model all, pasta-base onde serão criadas as subpastas torch_*")
    parser.add_argument("--epochs", type=int, default=20)
    args = parser.parse_args()

    torch.manual_seed(42)

    # 1. Carregar dados
    dados = ler_csv_rotulado(args.data)
    rotulos = codificar_rotulos(dados["label"])
    treino, validacao, teste = dividir_por_classes(rotulos)

    # 2. Preparar datasets
    comprimento = 100
    vocab = construir_vocabulario(dados["text"].iloc[treino])
    ds_treino = DatasetTexto(dados["text"].iloc[treino], rotulos[treino], vocab, comprimento)
    ds_val = DatasetTexto(dados["text"].iloc[validacao], rotulos[validacao], vocab, comprimento)
    ds_teste = DatasetTexto(dados["text"].iloc[teste], rotulos[teste], vocab, comprimento)

    loader_treino = DataLoader(ds_treino, batch_size=16, shuffle=True)
    loader_val = DataLoader(ds_val, batch_size=32)
    loader_teste = DataLoader(ds_teste, batch_size=32)

    dispositivo = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    # 3. Treinar uma variante ou todas. No modo all cada variante fica numa pasta própria.
    nomes = ["bow", "bilstm", "transformer"] if args.model == "all" else [args.model]
    pasta_base = Path(args.output)
    for nome in nomes:
        destino = pasta_base / f"torch_{nome}" if args.model == "all" else pasta_base
        treinar_e_guardar(nome, destino, loader_treino, loader_val, loader_teste,
                          len(vocab), comprimento, args.epochs, dispositivo, vocab)


if __name__ == "__main__":
    main()

# -*- coding: utf-8 -*-
"""
ficheiro: prever_llm.py
-----------------------
Gera previsões para submissão (ou avaliação) usando um LLM via API,
com as estratégias zero-shot, few-shot e rag (ver modelos_llm.py).

Exemplos:
  # Avaliação no dataset2 com zero-shot (chave em GROQ_API_KEY)
  python -m codigo.prever_llm --data data/dataset2_validacao.csv --estrategia zero-shot

  # Submissão sem rótulos com few-shot
  python -m codigo.prever_llm --data data/exemplo_submissao.csv \
      --estrategia few-shot --exemplos data/dataset_unificado.csv \
      --output resultados/predicoes_llm.csv

  # Poucos exemplos para não gastar o nível gratuito
  python -m codigo.prever_llm --data data/dataset2_validacao.csv \
      --estrategia rag --max 40
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from .dados import (codificar_rotulos, guardar_json, ler_csv_rotulado,
                    ler_csv_sem_rotulo, metricas_classificacao)
from .modelos_llm import DEFAULT_BASE_URL, DEFAULT_MODELO, classificar_textos


def main():
    parser = argparse.ArgumentParser(description="Classificar texto humano vs ai com um LLM via API")
    parser.add_argument("--data", required=True, help="CSV com id, text (e, opcionalmente, label)")
    parser.add_argument("--output", help="CSV de saída; sem este argumento não guarda ficheiro")
    parser.add_argument("--output-metricas", help="Opcional: JSON onde guardar as métricas")
    parser.add_argument("--api-key", help="Chave da API (por omissão: GROQ_API_KEY ou OPENAI_API_KEY)")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Endpoint compatível com OpenAI")
    parser.add_argument("--model", default=DEFAULT_MODELO, help="Modelo a usar")
    parser.add_argument("--estrategia", choices=["zero-shot", "few-shot", "rag"],
                        default="zero-shot", help="Estratégia de prompting")
    parser.add_argument("--exemplos", help="CSV rotulado (text,label) com exemplos para few-shot/rag")
    parser.add_argument("--n-exemplos", type=int, default=3, help="Número de demonstrações no prompt")
    parser.add_argument("--temperatura", type=float, default=0.0, help="Criatividade do modelo (0 a 1)")
    parser.add_argument("--max-tokens", type=int, default=120, help="Limite de tokens por resposta")
    parser.add_argument("--max", type=int, help="Classifica apenas as primeiras N linhas (poupar API)")
    parser.add_argument("--limiar", type=float, default=0.5, help="Limiar que decide ai/human")
    parser.add_argument("--pausa", type=float, default=0.0, help="Espera entre chamadas (segundos)")
    args = parser.parse_args()

    # --data pode ser rotulado (avaliação) ou não (submissão).
    try:
        dados = ler_csv_rotulado(args.data)
        rotulado = True
    except ValueError:
        dados = ler_csv_sem_rotulo(args.data)
        rotulado = False

    exemplos = None
    if args.estrategia != "zero-shot":
        if args.exemplos:
            exemplos = ler_csv_rotulado(args.exemplos)
        elif rotulado:
            exemplos = dados  # reutiliza o próprio ficheiro como banco de exemplos
        else:
            parser.error(
                "As estratégias 'few-shot' e 'rag' precisam de --exemplos "
                "(ou de um --data rotulado)."
            )

    print(f"Estratégia: {args.estrategia} | Modelo: {args.model} | Linhas: {len(dados)}")

    try:
        previsto = classificar_textos(
            dados, estrategia=args.estrategia, exemplos=exemplos,
            n_exemplos=args.n_exemplos, modelo=args.model, base_url=args.base_url,
            api_key=args.api_key, temperatura=args.temperatura,
            max_tokens=args.max_tokens, pausa=args.pausa, limite=args.max,
        )
    except ValueError as erro:
        print(f"Erro: {erro}")
        return

    # Compatível com o formato de submissão dos outros modelos (id, label, probability_ai).
    dados_previstos = dados.iloc[:len(previsto)]
    resultado = pd.DataFrame({
        "id": dados_previstos["id"].astype(str).tolist(),
        "label": np.where(previsto["probability_ai"] >= args.limiar, "ai", "human"),
        "probability_ai": previsto["probability_ai"],
    })

    if args.output:
        destino = Path(args.output)
        destino.parent.mkdir(parents=True, exist_ok=True)
        resultado.to_csv(destino, index=False)
        print(f"Previsões guardadas em {destino}")
        print(f"  - human: {(resultado['label'] == 'human').sum()}")
        print(f"  - ai:    {(resultado['label'] == 'ai').sum()}")

    if rotulado:
        metricas = metricas_classificacao(
            codificar_rotulos(dados_previstos["label"]), previsto["probability_ai"], args.limiar
        )
        resumo = {
            "model": f"{args.base_url}/{args.model}",
            "type": "llm",
            "estratégia": args.estrategia,
            "n_exemplos": args.n_exemplos,
            "temperatura": args.temperatura,
            "data": str(args.data),
            "linhas_classificadas": int(len(previsto)),
            "metrics": metricas,
        }
        print(json.dumps(resumo, indent=2, ensure_ascii=False))

        if args.output_metricas:
            guardar_json(args.output_metricas, resumo)
            print(f"Métricas guardadas em {args.output_metricas}")

        if args.max and args.max < len(dados):
            print(f"Atenção: apenas {len(previsto)} de {len(dados)} linhas foram classificadas "
                  f"(--max {args.max}); as métricas referem-se a essa amostra.")
    else:
        print("Sem rótulos no CSV: gerado apenas o ficheiro de previsões.")


if __name__ == "__main__":
    main()
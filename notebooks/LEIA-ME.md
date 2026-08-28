# Notebooks

Execução interativa do projeto, célula a célula.

## Ordem recomendada

| # | Ficheiro | O que faz |
|---|----------|-----------|
| 0 | `00_executar_tudo.ipynb` | Pipeline completo: preparar → treinar → prever → avaliar |
| 1 | `01_analise_e_treino_numpy.ipynb` | Análise exploratória + treino NumPy com gráficos |
| 2 | `02_treino_pytorch_e_submissao.ipynb` | Comparação de modelos PyTorch e submissão |
| 3 | `04_tarefa4_avaliacao.ipynb` | Avaliação final no dataset2 |

## Como usar

1. Abrir no Jupyter: `jupyter notebook notebooks/`
2. Executar `00_executar_tudo.ipynb` para o pipeline completo
3. Explorar os restantes para análise detalhada e gráficos

> Os treinos longos são feitos pelos scripts `.py` (via `!python -m codigo.XXX`). Os notebooks servem para análise e visualização.

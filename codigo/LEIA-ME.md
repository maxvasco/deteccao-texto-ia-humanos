# Ordem lógica dos ficheiros em `codigo/`

Do mais básico ao mais alto nível:

| # | Ficheiro | Função | Depende de |
|---|----------|--------|------------|
| 1 | `dados.py` | Carregar, limpar, dividir e avaliar dados | — |
| 2 | `vocabulario.py` | Vectorização TF-IDF (texto → números) | `dados.py` |
| 3 | `modelos_numpy.py` | Regressão logística + rede neural (NumPy) | `dados.py` |
| 4 | `modelos_torch.py` | Modelos PyTorch (BoW, BiLSTM, Transformer) | `dados.py` |
| 5 | `treinar_numpy.py` | Treino dos modelos NumPy | 1 → 2 → 3 |
| 6 | `treinar_torch.py` | Treino dos modelos PyTorch | 1 → 4 |
| 7 | `prever.py` | Gerar previsões com modelo treinado | 2 + 3 ou 4 |
| 8 | `avaliar.py` | Avaliar modelo no dataset2 | 1 → 2 → 3 |
| 9 | `preparar.py` | Preparar datasets brutos do professor | — (corre primeiro) |
| 10 | `descarregar_dataset.py` | Descarregar dataset externo do HuggingFace | — (opcional) |
| 11 | `unificar.py` | Combinar datasets (professor + externo) num só | `dados.py` |

## Sequência típica de execução

```bash
# 0a. (uma vez) Preparar dados do professor
python -m codigo.preparar

# 0b. (opcional) Descarregar dataset externo para aumentar treino
python -m codigo.descarregar_dataset --nome silentone0725/ai-human-text-detection-v1 --saida data/dataset_externo.csv --max 2000

# 0c. (opcional) Unificar professor + externo num único dataset
python -m codigo.unificar --origens data/dataset1_professor.csv data/dataset_externo.csv --destino data/dataset_unificado.csv --equilibrar

# 1. Treinar modelos NumPy (com dataset unificado)
python -m codigo.treinar_numpy --data data/dataset_unificado.csv --output models/numpy_dataset1

# 2. Treinar modelos PyTorch
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bilstm --output models/torch_bilstm

# 3. Prever novos textos
python -m codigo.prever --model models/numpy_dataset1 --data data/exemplo_submissao.csv --output resultados/predicoes.csv --type numpy

# 4. Avaliar no dataset2
python -m codigo.avaliar --model models/numpy_dataset1
```

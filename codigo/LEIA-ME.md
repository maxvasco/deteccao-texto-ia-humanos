# Ordem lógica dos ficheiros em `codigo/`

Do mais básico ao mais alto nível:

| # | Ficheiro | Função | Depende de |
|---|----------|--------|------------|
| 1 | `dados.py` | Carregar, limpar, dividir e avaliar dados | — |
| 2 | `vocabulario.py` | Vectorização TF-IDF (texto → números) | `dados.py` |
| 3 | `modelos_numpy.py` | Regressão logística + rede neural (NumPy) | `dados.py` |
| 4 | `modelos_torch.py` | Modelos PyTorch (BoW, BiLSTM, Transformer) | `dados.py` |
| 5 | `modelos_llm.py` | **Abordagem extra:** LLMs via API (zero-shot, few-shot, RAG) | `dados.py` + `vocabulario.py` |
| 6 | `treinar_numpy.py` | Treino dos modelos NumPy | 1 → 2 → 3 |
| 7 | `treinar_torch.py` | Treino dos modelos PyTorch | 1 → 4 |
| 8 | `prever.py` | Gerar previsões com modelo treinado | 2 + 3 ou 4 |
| 9 | `prever_llm.py` | Prever/avaliar com LLM (idêntico formato de `prever.py`) | 1 → 5 |
| 10 | `avaliar.py` | Avaliar modelo no dataset2 | 1 → 2 → 3 |
| 11 | `preparar.py` | Preparar datasets brutos do professor | — (corre primeiro) |
| 12 | `descarregar_dataset.py` | Descarregar dataset externo do HuggingFace | — (opcional) |
| 13 | `unificar.py` | Combinar datasets (professor + externo) num só | `dados.py` |

## Sequência típica de execução

### Preparar datasets

Para seleccionar um CSV da pasta `dataset1/` ou de outra localização, abra `notebooks/00_preparar_dataset_interactivo.ipynb`. O notebook grava o dataset preparado em `data/` e aceita ficheiros com ou sem a coluna `label`.

### 1.ª submissão

O enunciado pede dois modelos nesta fase, incluindo um de implementação própria. Para gerar os pesos usados por `notebooks/01_primeira_submissao.ipynb`, execute os passos de preparação abaixo e treine apenas a Regressão Logística NumPy e a BiLSTM PyTorch:

```bash
# 0a. (uma vez) Preparar dados do professor
python -m codigo.preparar

# 0b. (opcional) Descarregar dataset externo para aumentar treino
python -m codigo.descarregar_dataset --nome silentone0725/ai-human-text-detection-v1 --saida data/dataset_externo.csv --max 2000

# 0c. (opcional) Unificar professor + externo num único dataset
python -m codigo.unificar --origens data/dataset1_professor.csv data/dataset_externo.csv --destino data/dataset_unificado.csv --equilibrar

# 1. Modelo de implementação própria: cria models/numpy_logistic
python -m codigo.treinar_numpy --data data/dataset_unificado.csv --model logistic --output models/numpy_logistic

# 2. Modelo PyTorch: cria models/torch_bilstm
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bilstm --output models/torch_bilstm
```

### Desenvolvimento posterior

Para comparar todas as variantes previstas nas tarefas 2 e 3, use:

```bash
python -m codigo.treinar_numpy --data data/dataset_unificado.csv --model all --output models
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model all --output models

# Ou treinar somente uma variante PyTorch
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bow --output models/torch_bow
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bilstm --output models/torch_bilstm
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model transformer --output models/torch_transformer

# 3. Prever novos textos
python -m codigo.prever --model models/numpy_logistic --data data/exemplo_submissao.csv --output resultados/predicoes_numpy_logistic.csv --type numpy

# 4. Avaliar no dataset2
python -m codigo.avaliar --model models/numpy_logistic
```

### 2.ª submissão

Para a 2.ª submissão, o notebook `notebooks/02_segunda_submissao.ipynb` utiliza
a DNN NumPy e o classificador BoW em PyTorch. Confirme que os respectivos pesos
existem antes de executar o notebook:

```bash
python -m codigo.treinar_numpy --data data/dataset_unificado.csv --model dnn --output models/numpy_dnn
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bow --output models/torch_bow
```

### Abordagem extra — LLMs (zero-shot, few-shot e RAG)

Sem treino de pesos: o LLM é usado directamente com prompts (ver
`modelos_llm.py` e o notebook `08_llm_abordagens_avancadas.ipynb`). Requer uma
chave gratuita do Groq (`GROQ_API_KEY`, https://console.groq.com). O formato de
saída é idêntico ao dos restantes modelos:

```bash
# Avaliação com métricas no dataset2 (--max limita o consumo gratuito)
python -m codigo.prever_llm --data data/dataset2_validacao.csv --estrategia zero-shot --max 30
python -m codigo.prever_llm --data data/dataset2_validacao.csv --estrategia few-shot --max 30
python -m codigo.prever_llm --data data/dataset2_validacao.csv --estrategia rag --max 30

# Submissão (CSV sem rótulos) com few-shot
python -m codigo.prever_llm --data data/exemplo_submissao.csv --estrategia few-shot \
    --exemplos data/dataset_unificado.csv --output resultados/predicoes_llm.csv
```

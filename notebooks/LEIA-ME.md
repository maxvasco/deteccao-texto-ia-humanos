# Notebooks

Execução interactiva do projecto, célula a célula.

## Ordem recomendada

| # | Ficheiro | O que faz |
|---|----------|-----------|
| 1 | `01_primeira_submissao.ipynb` | Entrega da 1.ª submissão: apenas Regressão Logística NumPy e BiLSTM PyTorch |
| 2 | `02_segunda_submissao.ipynb` | Entrega da 2.ª submissão: apenas DNN NumPy e BoW PyTorch |
| 3 | `03_validacao_todos_modelos.ipynb` | Validação: selecção interactiva de qualquer dataset e modelo treinado |
| 4 | `04_analise_e_treino_numpy.ipynb` | Análise exploratória + treino NumPy com gráficos |
| 5 | `05_treino_pytorch_e_submissao.ipynb` | Comparação de modelos PyTorch e submissões posteriores |
| 6 | `06_tarefa4_avaliacao.ipynb` | Avaliação externa no dataset2 |
| 7 | `07_executar_tudo.ipynb` | Pipeline completo de apoio: preparar → treinar → prever → avaliar |
| 8 | `08_llm_abordagens_avancadas.ipynb` | Abordagem extra: LLMs (zero-shot, few-shot e RAG) com API gratuita |

## Como preparar a 1.ª submissão

1. A partir da pasta `trabalho`, execute `python -m codigo.preparar` e prepare o dataset de treino (por exemplo, `data/dataset_unificado.csv`).
2. Treine os dois modelos exigidos: `python -m codigo.treinar_numpy --data data/dataset_unificado.csv --model logistic --output models/numpy_logistic` e `python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bilstm --output models/torch_bilstm`.
3. Abra `01_primeira_submissao.ipynb` e corra todas as células pela ordem apresentada. Seleccione o CSV do docente e uma das tecnologias. Os selectores não mostram outros modelos.
4. O CSV de previsões é gravado em `resultados/`. Mantenha o notebook e as pastas dos dois modelos treinados para a execução pelo docente.

## Como preparar a 2.ª submissão

1. Confirme que existem os ficheiros `models/numpy_dnn/model.npz` e `models/torch_bow/model.pt`.
2. Abra `02_segunda_submissao.ipynb` e execute todas as células pela ordem apresentada.
3. Escolha o CSV fornecido pelo docente e uma tecnologia. O selector apresenta apenas a DNN NumPy e o BoW PyTorch; o BoW foi escolhido por ter F1 de teste ligeiramente superior ao Transformer.
4. O CSV de previsões é gravado em `resultados/`. Mantenha o notebook e as duas pastas de modelos para a execução pelo docente.

## Treino das variantes PyTorch

Para treinar e guardar todas as variantes suportadas (`BoW`, `BiLSTM` e
`Transformer`) antes da validação, execute a partir da pasta `trabalho`:

```bash
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model all --output models
```

O comando cria as pastas `models/torch_bow`, `models/torch_bilstm` e
`models/torch_transformer`. Depois, reinicie ou execute novamente o notebook
`03_validacao_todos_modelos.ipynb` para os novos modelos aparecerem na lista PyTorch.

## Como usar

1. Abrir no Jupyter: `jupyter notebook notebooks/`
2. Executar `07_executar_tudo.ipynb` para o pipeline completo de apoio
3. Explorar os restantes para análise detalhada e gráficos

> Os treinos longos são feitos pelos scripts `.py` (via `!python -m codigo.XXX`). Os notebooks servem para análise e visualização.

## Preparar datasets do professor

Abra `00_preparar_dataset_interactivo.ipynb`, seleccione um CSV da pasta `dataset1/` ou de outra localização, indique o nome do CSV e clique em **Preparar dataset**. O ficheiro será criado em `data/`. O mesmo pode ser feito pela linha de comandos, por exemplo: `python -m codigo.preparar --dataset dataset1 --saida meu_dataset.csv`.

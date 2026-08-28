# Deteção de Texto Gerado por IA

# AI vs Human Text Classification

**UNIVERSIDADE KATYAVALA BWILA**

**INSTITUTO POLITÉCNICO**

**MESTRADO EM ENGENHARIA INFORMÁTICA**

**Módulo:** Aprendizagem Profunda (Deep Learning)

**Docentes:** Miguel Rocha, Lázaro Makili

## Grupo nº 4

| # | Nome |
|------|--------|
| 1 | Domingos Hengombe |
| 2 | Hélder Muiengeno |
| 3 | Janyra Dambi |
| 4 | Malaquias Mussungo |


## Objetivo

Desenvolver modelos de Machine/Deep Learning que distinguam entre texto gerado por IA e texto escrito por humanos. Classificação binária (AI / Human) em língua inglesa.


## Estrutura do projeto

```
trabalho/
├── dataset1/              # Dados originais do professor (não editar)
├── data/                  # Dados processados
├── codigo/                # Código fonte (único diretório de código)
│   ├── __init__.py
│   ├── dados.py           # Carregar, limpar, dividir e avaliar dados
│   ├── vocabulario.py     # Vectorização TF-IDF
│   ├── modelos_numpy.py   # Regressão Logística + Rede Neural (NumPy)
│   ├── modelos_torch.py   # Modelos PyTorch (BoW, BiLSTM, Transformer)
│   ├── treinar_numpy.py   # Treino dos modelos NumPy
│   ├── treinar_torch.py   # Treino dos modelos PyTorch
│   ├── prever.py          # Gerar previsões para submissão
│   ├── preparar.py        # Preparar datasets do professor
│   ├── descarregar_dataset.py  # Download de datasets externos
│   ├── unificar.py        # Combinar datasets num só
│   └── avaliar.py         # Avaliação externa (dataset2)
├── models/                # Pesos treinados e métricas
├── notebooks/             # Jupyter notebooks
└── resultados/            # CSVs de submissão
```

### Comandos

## 1. Preparação do ambiente
```bash
python -m venv .venv          # 1. criar a "caixa" isolada
.venv\Scripts\activate        # 2. ligar a caixa (Windows)
pip install -r requirements.txt  # 3. instalar as bibliotecas
```

## 2. Como executar
```bash
# 1. Preparar dados do professor
python -m codigo.preparar

# 2. (Opcional) Descarregar dataset externo
python -m codigo.descarregar_dataset --saida data/dataset_externo.csv --max 2000

# 3. (Opcional) Unificar professor + externo
python -m codigo.unificar --origens data/dataset1_professor.csv data/dataset_externo.csv --destino data/dataset_unificado.csv

# 4. Treinar modelos NumPy (Tarefa 2)
python -m codigo.treinar_numpy --data data/dataset_unificado.csv --output models/numpy_dataset1

# 5. Treinar modelo PyTorch (Tarefa 3)
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bilstm --output models/torch_bilstm

# 6. Gerar previsões (Tarefa 4)
python -m codigo.prever --model models/numpy_dataset1 --data data/exemplo_submissao.csv --output resultados/predicoes.csv --type numpy

# 7. Avaliar no dataset2 (Tarefa 4)
python -m codigo.avaliar --model models/numpy_dataset1
```

## Notebooks

Os notebooks estão em `notebooks/` e reproduzem as mesmas tarefas, célula a
célula. Executar `00_executar_tudo.ipynb` para o pipeline completo
(preparar → treinar → prever → avaliar). Os restantes cobrem partes do fluxo:

| Notebook | Conteúdo |
|---|---|
| `00_executar_tudo.ipynb` | Pipeline completo (preparar → treinar → prever → avaliar) |
| `01_analise_e_treino_numpy.ipynb` | Análise de dados e treino dos modelos NumPy |
| `02_treino_pytorch_e_submissao.ipynb` | Treino PyTorch e geração de previsões |
| `04_tarefa4_avaliacao.ipynb` | Avaliação no dataset2 |

Existem ainda notebooks auxiliares em `data/` (preparação e download de
datasets) e em `docs/` (`gerar_relatorio.ipynb` gera o relatório com as métricas
e gráficos reais).

## Dependências

```
numpy, pandas, torch, matplotlib, jupyter, datasets
```

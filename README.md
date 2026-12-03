# Distinção entre Textos Humanos e Gerados por IA: Uma Abordagem de Machine Learning e Deep Learning

## Distinguishing Human-Written and AI-Generated Text: A Machine Learning and Deep Learning Approach

**UNIVERSIDADE KATYAVALA BWILA**

**INSTITUTO POLITÉCNICO**

**MESTRADO EM ENGENHARIA INFORMÁTICA**

**Módulo:** Aprendizagem Profunda (Deep Learning)

**Docentes:** Miguel Rocha, Lázaro Makili

## Grupo nº 4

| # | Nome |
|------|--------|
| 1 | Domingos Hengombe |
| 2 | Hélder Muiengueno |
| 3 | Janyra Dambi |
| 4 | Malaquias Mussungo |


## Objectivo

Trabalho prático desenvolvido pelo Grupo nº 4 no âmbito da unidade curricular de Aprendizagem Profunda. O projecto estuda modelos de aprendizagem automática que distinguem texto gerado por sistemas de inteligência artificial de texto escrito por humanos, numa classificação binária (`ai` / `human`) para a língua inglesa.


**Relatório final:** disponível no diretório [`documents/`](documents/), no repositório GitHub do grupo. [Consultar o relatório em PDF](documents/MEI%20UKB%20-%20Grupo%204%20-%20Aprendizagem%20Profunda.pdf).

## Estrutura do projecto

```
trabalho/
├── dataset1/              # Dados originais do professor (não editar)
├── data/                  # Dados processados
├── codigo/                # Código-fonte (único directório de código)
│   ├── __init__.py
│   ├── dados.py           # Carregar, limpar, dividir e avaliar dados
│   ├── vocabulario.py     # Vectorização TF-IDF
│   ├── modelos_numpy.py   # Regressão Logística + Rede Neural (NumPy)
│   ├── modelos_torch.py   # Modelos PyTorch (BoW, BiLSTM, Transformer)
│   ├── treinar_numpy.py   # Treino dos modelos NumPy
│   ├── treinar_torch.py   # Treino dos modelos PyTorch
│   ├── modelos_llm.py     # Abordagem extra: LLMs (zero-shot, few-shot, RAG)
│   ├── prever_llm.py      # Prever/avaliar com LLM via API (chave gratuita)
│   ├── prever.py          # Gerar previsões para submissão
│   ├── preparar.py        # Preparar datasets do professor
│   ├── descarregar_dataset.py  # Download de datasets externos
│   ├── unificar.py        # Combinar datasets num só
│   └── avaliar.py         # Avaliação externa (dataset2)
├── models/                # Pesos treinados e métricas
├── notebooks/             # Jupyter notebooks
├── documents/             # Relatório final (PDF e DOCX)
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

### 1.ª submissão

Conforme o enunciado, a primeira entrega contém dois modelos: um de implementação própria e um em PyTorch. Neste projecto são, respectivamente, a **Regressão Logística NumPy** e a **BiLSTM PyTorch**. Prepare os dados e treine apenas estes dois modelos antes de abrir o notebook de entrega:

```bash
# 1. Preparar dados do professor
python -m codigo.preparar

# 2. (Opcional) Descarregar dataset externo
python -m codigo.descarregar_dataset --saida data/dataset_externo.csv --max 2000

# 3. (Opcional) Unificar professor + externo
python -m codigo.unificar --origens data/dataset1_professor.csv data/dataset_externo.csv --destino data/dataset_unificado.csv

# 4. Treinar o modelo de implementação própria da 1.ª submissão
# Cria models/numpy_logistic
python -m codigo.treinar_numpy --data data/dataset_unificado.csv --model logistic --output models/numpy_logistic

# 5. Treinar o modelo PyTorch da 1.ª submissão
# Cria models/torch_bilstm
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model bilstm --output models/torch_bilstm
```

Abra `notebooks/01_primeira_submissao.ipynb` no Jupyter e execute todas as células por ordem. No campo **Tecnologia**, seleccione NumPy ou PyTorch; o campo de modelo só disponibiliza, respectivamente, a Regressão Logística e a BiLSTM. Escolha o CSV (dataset), execute a classificação e entregue o notebook com os pesos já guardados em `models/numpy_logistic/` e `models/torch_bilstm/`.

### Desenvolvimento e validação final

Os notebooks seguintes suportam as restantes tarefas e as submissões posteriores. Para treinar todas as variantes disponíveis, use:

```bash
python -m codigo.treinar_numpy --data data/dataset_unificado.csv --model all --output models
python -m codigo.treinar_torch --data data/dataset_unificado.csv --model all --output models
python -m codigo.avaliar --model models/numpy_logistic
```

### 2.ª submissão

Abra `notebooks/02_segunda_submissao.ipynb`, execute as células pela ordem apresentada e escolha o CSV fornecido pelo docente. O selector mostra exclusivamente `models/numpy_dnn/` e `models/torch_bow/`. O BoW foi escolhido para PyTorch por apresentar F1 de teste ligeiramente superior ao Transformer. Inclua ambos os directórios, com os respectivos ficheiros de pesos, juntamente com o notebook.

## Notebooks

Os notebooks estão em `notebooks/`. O notebook 00 prepara datasets; os notebooks 01 e 02 correspondem, respectivamente, à 1.ª e à 2.ª submissões, e o notebook 03 permite validar todos os modelos treinados.

| Notebook | Conteúdo |
|---|---|
| `00_preparar_dataset_interactivo.ipynb` | Prepara??o interactiva de CSVs com ou sem `label` para `data/` |
| `01_primeira_submissao.ipynb` | **1.ª submissão:** selecção limitada a Regressão Logística NumPy e BiLSTM PyTorch |
| `02_segunda_submissao.ipynb` | **2.ª submissão:** selecção limitada a DNN NumPy e BoW PyTorch |
| `03_validacao_todos_modelos.ipynb` | Validação: selecção de qualquer dataset e modelo treinado |
| `04_analise_e_treino_numpy.ipynb` | Análise de dados e treino dos modelos NumPy |
| `05_treino_pytorch_e_submissao.ipynb` | Treino PyTorch e geração de previsões |
| `06_tarefa4_avaliacao.ipynb` | Avaliação no dataset2 |
| `07_executar_tudo.ipynb` | Pipeline completo de apoio (preparar → treinar → prever → avaliar) |
| `08_llm_abordagens_avancadas.ipynb` | Abordagem extra: LLMs (zero-shot, few-shot e RAG) com API gratuita |

Existem ainda notebooks auxiliares em `data/` (preparação e download de
datasets).

## Dependências

```
numpy, pandas, torch, matplotlib, jupyter, ipywidgets, ipyfilechooser, datasets, openai
```

## Abordagem extra — LLMs (opcional)

O notebook `08_llm_abordagens_avancadas.ipynb` usa um LLM **sem treino** para a
classificação `human` vs `ai`, com estratégias de **zero-shot**, **few-shot** e
um esquema inspirado em **RAG** (demonstrações recuperadas por TF-IDF). Segue a
prática 6 da Aula 7 e usa o nível gratuito da API do Groq (LLaMA 3.3 70B):
obtenha a chave em https://console.groq.com e defina a variável `GROQ_API_KEY`.

```bash
# Avaliar uma estratégia no dataset2 (30 linhas para poupar o nível gratuito)
python -m codigo.prever_llm --data data/dataset2_validacao.csv --estrategia zero-shot --max 30

# Gerar submissão (CSV sem rótulos) com few-shot
python -m codigo.prever_llm --data data/exemplo_submissao.csv --estrategia few-shot \
    --exemplos data/dataset_unificado.csv --output resultados/predicoes_llm.csv
```

## Vídeo de apresentação

[Assistir ao vídeo de apresentação do trabalho](https://drive.google.com/file/d/1Zf5bGnrGczUfsHLehlWEzudfbCTI6RFA/view?usp=sharing)

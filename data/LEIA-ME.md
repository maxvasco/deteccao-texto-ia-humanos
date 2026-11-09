# Datasets

## Dataset oficial do professor (fornecido)

- `dataset1_professor.csv` — 30 exemplos rotulados (human/ai) do professor
- `dataset2_validacao.csv` — dataset externo reservado para avaliação (Tarefa 4)

Gerados por `python -m codigo.preparar` a partir dos ficheiros em `dataset1/`.

Para preparar um CSV escolhido em `dataset1/` ou noutra pasta, use `notebooks/00_preparar_dataset_interactivo.ipynb`. O rótulo `label` é opcional; sem rótulos, o resultado contém `id,text`.

## Uso na 1.ª submissão

O ficheiro entregue aos notebooks de submissão (`notebooks/01_primeira_submissao.ipynb` ou `notebooks/02_segunda_submissao.ipynb`) deve ter as colunas `id` e `text`. Os rótulos não são necessários para a submissão externa; se existir uma coluna `label` com `human` e `ai`, o notebook mostra também as métricas de validação. O notebook grava o resultado em `resultados/` sem alterar o CSV de origem.

## Datasets externos recomendados (Tarefa 1)

Podem ser usados para aumentar o conjunto de treino:

- https://huggingface.co/datasets/MLNTeam-Unical/OpenTuringBench
- https://huggingface.co/datasets/artem9k/ai-text-detection-pile
- https://huggingface.co/datasets/dmitva/human_ai_generated_text
- https://huggingface.co/datasets/NicolaiSivesind/human-vs-machine
- https://www.kaggle.com/datasets/prajwaldongre/llm-detect-ai-generated-vs-student-generated-text
- https://www.kaggle.com/datasets/heleneeriksen/gpt-vs-human-a-corpus-of-research-abstracts
- https://github.com/LorenzM97/human-AI-generatedTextCorpus
- https://huggingface.co/datasets/Hello-SimpleAI/HC3
- https://github.com/mbzuai-nlp/M4
- https://huggingface.co/collections/byteprobe/ai-generated-text-detection

## Descarregamento interactivo por dominio

Use `descarregar_dataset_interactivo.ipynb` para escolher uma fonte por dominio (incluindo abstracts cientificos), definir o nome do CSV e descarregar ate ao limite indicado. O notebook normaliza as fontes suportadas para `id,text,label` e documenta as fontes que exigem credenciais ou adaptacao manual.

## Como descarregar

```bash
python -m codigo.descarregar_dataset --nome silentone0725/ai-human-text-detection-v1 --saida data/dataset_externo.csv --max 2000
```

O dataset será convertido automaticamente para o formato `id,text,label`.

## Unificacao interactiva

Use `unificar_datasets_interactivo.ipynb` para seleccionar tres ou mais CSVs com `text` e `label`, remover duplicados, normalizar labels e equilibrar classes antes de guardar o novo dataset.

## Dataset unificado

```bash
python -m codigo.unificar --origens data/dataset1_professor.csv data/dataset_externo.csv --destino data/dataset_unificado.csv --equilibrar
```

Combina professor + externo, remove duplicados e equilibra classes.

## Formato esperado

Para usar um dataset externo, cada linha deve conter:

```
id,text,label
```

Onde `label` é `human` ou `ai`. O separador é vírgula e o texto não deve conter vírgulas não escapadas.

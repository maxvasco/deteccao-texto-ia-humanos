# DetectAI Lab

Interface web interactiva construída **por cima** do projecto de distinção entre textos humanos e gerados por IA do Grupo 4. A aplicação lê os dados, os notebooks, os documentos e os cinco modelos reais do projecto que a contém (`..`) em tempo de execução — sem copiar, alterar ou reescrever uma única linha do projecto original.

A pasta `web/` é autónoma e pode ser movida: o backend detecta automaticamente a raiz do projecto (a pasta pai, se tiver `data/`, `models/`, `codigo/` e `notebooks/`; caso contrário a pasta irmã `trabalho/`). Tudo o que a aplicação escreve — CSV descarregados e cache — fica dentro de `web/`.

O resultado é um laboratório navegável: métricas reais, grelhas de dados filtráveis, gráficos, percursos de notebook com widgets e classificação de texto livre com os modelos verdadeiros.

---

## Arranque rápido

### Requisitos

- **Node.js 20+** (testado com Node 24)
- **Python 3.10+** com `numpy`, `torch` e as restantes dependências já usadas pelo projecto
- A raiz do projecto intacta, com `data/`, `models/`, `notebooks/`, `docs/` e `resultados/`

### Instalar e correr em desenvolvimento

```bash
# a partir da raiz do projecto (trabalho/)
cd web
npm install
npm run dev
```

O comando arranca duas coisas em paralelo:

| Processo | Endereço | Função |
| --- | --- | --- |
| API Express | <http://localhost:8787> | Lê o projecto e executa a inferência |
| Vite | <http://localhost:5173> | Interface com hot reload |

Abrir **<http://localhost:5173>**.

### Build de produção

```bash
npm run build   # typecheck + bundle para web/dist
npm start       # Express serve a API e o build em http://localhost:8787
```

O servidor detecta `dist/` automaticamente e serve a SPA (incluindo rotas profundas como `/modelos/torch_transformer`).

### Variáveis de ambiente

| Variável | Por omissão | Descrição |
| --- | --- | --- |
| `PROJECT_DIR` | Detectado automaticamente: a pasta pai se tiver `data/`, `models/`, `codigo/` e `notebooks/`; senão a pasta irmã `trabalho/` | Caminho para o projecto lido pela aplicação |
| `PORT` | `8787` | Porta da API / servidor de produção |
| `PYTHON` | `<projecto>/.venv` se existir; senão `python` (Windows) ou `python3` | Interpretador usado pelo worker de inferência |
| `INFERENCE_DEBUG` | — | Se definido, imprime o stderr do worker |

Exemplo:

```powershell
$env:PROJECT_DIR = "C:\caminho\para\trabalho"
$env:PYTHON = "C:\caminho\para\venv\Scripts\python.exe"
npm run dev
```

---

## O que a aplicação faz

### Páginas

| Rota | Conteúdo |
| --- | --- |
| `/` | Dashboard com KPIs, leaderboard, curvas, composição do treino, pipeline e percursos |
| `/modelos` | Os cinco modelos, filtros por framework, ordenação por métrica |
| `/modelos/:id` | Ficha completa: métricas internas/externas, matrizes de confusão, curvas, artefactos |
| `/comparar` | Radar, ranking externo e tabela comparativa; selecção guardada no URL |
| `/dados` | Grelha interactiva dos seis datasets: pesquisa, filtro por rótulo, ordenação, menu de colunas, paginação, drawer de texto e exportação CSV |
| `/descarregar` | Página dedicada para descarregar amostras reais do Hugging Face em `id,text,label`, com fontes do D2, limite, pré-visualização e histórico |
| `/classificador` | Texto livre, amostra de um dataset do projecto ou upload de CSV/JSONL/TXT, com probabilidades por modelo, limiar ajustável, consenso e explicações TF-IDF |
| `/notebooks` | Treze percursos convertidos dos notebooks reais, agrupados em **Dados** (D1–D4) e **Modelação** (00–08) |
| `/notebooks/:id` | Código e saídas originais + laboratório interactivo específico |
| `/documentacao` | Relatório, arquitectura, guias, conceitos e apresentação em Markdown |
| `/apresentacao` | Deck interactivo de 12 minutos com nove slides, notas do orador, cronómetro, atalhos de teclado e gráficos reais |
| `/sobre` | Ligação ao projecto, equipa, docentes e princípios de leitura apenas |

### Funcionalidades transversais

- Tema nocturno por omissão, com alternativa clara e persistência local
- Menu lateral colapsável: alterna entre etiquetas completas e apenas ícones, com a preferência guardada
- Paleta de comandos (`Ctrl/⌘ + K`) com pesquisa em modelos, datasets, notebooks e documentação
- Sidebar responsiva com scrim, topbar com breadcrumbs e estado da API/inferência
- Exportação CSV que respeita a pesquisa e o filtro activos
- Gráficos Recharts: leaderboard, radar, curvas de aprendizagem, histogramas, donuts e matrizes de confusão
- Números e percentagens formatados em português (`,` decimal, espaços finos nos milhares)

### Apresentação interactiva

A rota `/apresentacao` transforma o roteiro de 12 minutos num deck navegável:

- **Nove slides** seguem o roteiro, de uma capa institucional (universidade, curso, docentes, módulo e grupo) ao encerramento.
- **Navegação** por setas, espaço, `Home`/`End` e barra inferior; `F` entra em ecrã inteiro e a capa ocupa toda a área disponível; `N` abre as notas do orador.
- **Transições animadas** entre slides, seleccionáveis no menu **Transição** ou com `T`: **Transformer** (perspectiva 3D com varrimento de atenção), deslizar, fundir e zoom; a preferência fica guardada.
- **Cronómetro** de 12 minutos com pausa, reinício, tempo restante e aviso quando o tempo termina.
- **Interacções reais**: sigmóide ajustável, pipeline passo a passo, abas de código NumPy/PyTorch, ranking interno/externo e matriz de confusão por modelo.
- **Código e métricas reais**: os excertos vêm dos notebooks e os valores são lidos de `/api/overview`; nada é fixado no frontend.
- **Acessibilidade**: suporte a `prefers-reduced-motion`, foco visível e atalhos documentados numa ajuda integrada.

#### Versão PowerPoint

O mesmo deck tem uma versão `.pptx` em [`../apresentacao_detectai.pptx`](../apresentacao_detectai.pptx), com os nove slides, notas do orador, métricas reais, excertos de código e os gráficos estáticos equivalentes aos widgets da página.

Para a regenerar depois de alterar os dados ou o conteúdo:

```bash
python scripts/build_presentation_pptx.py
```

O script usa `python-pptx` (`pip install python-pptx`) e escreve sempre o ficheiro na raiz de `trabalho/`. Não altera dados, modelos nem documentação do projecto.

### Notebooks de dados (D1–D4)

Além dos oito notebooks de modelação, a aplicação lê e converte os quatro notebooks interactivos de [`../data`](../data):

| ID | Notebook | Laboratório na web |
| --- | --- | --- |
| `data--descarregar_dataset` | `descarregar_dataset.ipynb` | Escolha de fonte e domínio, amostra local, comando `codigo.descarregar_dataset` e descarga real do CSV |
| `data--descarregar_dataset_interactivo` | `descarregar_dataset_interactivo.ipynb` | Formulário fiel ao D2: seis fontes, filtro por domínio, `config`/`split`/`adaptador`, snippet `load_dataset`, ligação **Abrir página da fonte**, descarga real e pré-visualização `id,text,label` |
| `data--preparar_dados` | `preparar_dados.ipynb` | Pipeline em três etapas (professor → externo → unificado) com os totais reais |
| `data--unificar_datasets_interactivo` | `unificar_datasets_interactivo.ipynb` | Selecção de 3–5 CSV, remoção de duplicados, equilíbrio de classes e amostra `UNI-######` |

Os laboratórios **D1 e D2 têm descarga real**: o servidor consulta o Hugging Face, aplica os mesmos adaptadores do notebook e escreve o CSV `id,text,label` em `web/downloads/`. D3 e D4 continuam a simular os widgets **em memória**. Nada é escrito nos dados do projecto.

### Descarga real de datasets

- **Fontes**: as seis fontes do D2 (abstracts, OpenTuringBench notícias/ensaios, Pile, dmitva e HC3) e a fonte `silentone` usada pelo D1.
- **Formato**: `id,text,label`, com IDs `EXT-000001…`; textos emparelhados geram duas linhas e os duplicados `texto+rótulo` são removidos, como no notebook.
- **Quantidade de linhas editável**: o campo **Linhas** aceita qualquer número positivo; deixando-o vazio, a descarga percorre todas as linhas disponíveis da fonte. Os duplicados são removidos antes de gravar e o tempo depende do tamanho da fonte.
- **Armazenamento**: os CSV ficam em `web/downloads/` (ignorado pelo Git) e são servidos por `GET /api/downloads/:id/file`; o botão **Descarregar ficheiro** guarda-os no computador. Os dados e modelos do projecto continuam intocados.
- **Nomes**: se o ficheiro já existir, a API responde `409` com um nome alternativo sugerido; a opção **Substituir** permite reescrever.
- **OpenTuringBench**: a versão pública actual só expõe textos gerados pelos sete modelos abertos; a interface avisa quando a amostra obtida tem uma única classe.

### Classificador com datasets próprios

No modo **Sobre um dataset**, além dos seis conjuntos do projecto, a opção **Carregar novo ficheiro…** aceita:

- **Formatos**: CSV/TSV (detecção automática de `,`, `;`, tab ou `|`), JSON, JSONL/NDJSON e TXT (uma linha por texto).
- **Colunas**: uma coluna de texto (`text`, `texto`, `content`, `body`, …) e, opcionalmente, `label` (`human`/`ai` e sinónimos como `generated`, `machine`, `real`).
- **Quantidade editável**: o campo **Textos** aceita qualquer número positivo; deixando-o vazio, todos os textos são classificados. O ficheiro está limitado a 12 MB e a inferência corre em lotes internos de 500 para o worker.
- **Privacidade**: o ficheiro é enviado ao backend, analisado e classificado **em memória**; não é copiado nem guardado no projecto.
- Se existir `label`, a acurácia é calculada; se não existir, a coluna “Real” fica vazia.

---

## Arquitectura

```text
web/
├─ src/                     React 19 + TypeScript + Vite
│  ├─ pages/                Uma página por rota
│  ├─ components/           Shell, UI, gráficos, markdown, laboratórios
│  ├─ styles/               Tokens e camadas CSS (tema nocturno por omissão e variante clara)
│  └─ lib/                  Cliente API, tipos, hooks, formatação
├─ server/
│  ├─ index.mjs             API Express 5 + serving do build
│  ├─ project-data.mjs      Leitura, cache, pesquisa e estatística do projecto
│  ├─ dataset-downloads.mjs Descarga Hugging Face, adaptadores e CSV id,text,label
│  ├─ inference_worker.py   Worker Python persistente com os cinco modelos
│  └─ inference-client.mjs  Protocolo JSON-lines e ciclo de vida do worker
├─ downloads/               CSV descarregados pelo D1/D2 (gerado, ignorado pelo Git)
└─ dist/                    Build de produção (gerado)
```

### Fluxo de inferência

1. O browser chama `POST /api/predict`, `/api/evaluate` ou `/api/classify-dataset`.
2. O Express garante que o worker Python está vivo (arranque preguiçoso, uma única vez).
3. O worker carrega os artefactos de `models/` do projecto e reutiliza o **mesmo pré-processamento** do projecto (`codigo.vocabulario`, `codigo.modelos_numpy`, `codigo.modelos_torch`).
4. As probabilidades voltam por JSON-lines; para os modelos NumPy são também calculadas contribuições lineares por token TF-IDF.
5. O Express aplica o limiar, calcula consenso/métricas e devolve tudo ao frontend.

O arranque inicial do worker pode demorar alguns segundos (carrega NumPy + PyTorch). Pedidos seguintes são rápidos.

### Modelos ligados

| ID | Modelo | Framework |
| --- | --- | --- |
| `numpy_logistic` | Regressão Logística | NumPy |
| `numpy_dnn` | DNN NumPy | NumPy |
| `torch_bow` | BoW + MLP | PyTorch |
| `torch_bilstm` | BiLSTM | PyTorch |
| `torch_transformer` | Transformer | PyTorch |

---

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Estado da API, do projecto e do worker |
| `GET` | `/api/overview` | Agregado do dashboard |
| `GET` | `/api/models` | Lista completa de modelos, métricas e histórico |
| `GET` | `/api/models/:id` | Ficha de um modelo |
| `GET` | `/api/datasets` | Seis datasets com estatísticas |
| `GET` | `/api/datasets/:id` | Metadados e estatísticas de um dataset |
| `GET` | `/api/datasets/:id/rows` | Linhas com `page`, `pageSize`, `search`, `label`, `sort`, `dir` |
| `GET` | `/api/datasets/:id/export` | CSV filtrado |
| `GET` | `/api/notebooks` · `/api/notebooks/:id` | Índice (inclui `data--…`) e conteúdo dos 13 notebooks |
| `GET` | `/api/docs` · `/api/docs/:id` | Índice e Markdown dos documentos |
| `GET` | `/api/figures/:name` | Figuras de `docs/figuras` do projecto |
| `GET` | `/api/artifacts` | Artefactos de submissão |
| `GET` | `/api/downloads/sources` | Fontes, domínios, pasta de destino e descargas recentes |
| `GET` | `/api/downloads` | Lista dos CSV gerados |
| `POST` | `/api/downloads` | `{ source, limit, filename, overwrite }` — descarrega e grava um CSV |
| `GET` | `/api/downloads/:id/file` | Descarrega o CSV gerado |
| `DELETE` | `/api/downloads/:id` | Remove um CSV gerado |
| `GET` | `/api/search?q=` | Pesquisa global |
| `POST` | `/api/predict` | `{ texts, models, threshold }` |
| `POST` | `/api/evaluate` | `{ dataset, model, limit }` |
| `POST` | `/api/classify-dataset` | `{ dataset, model, limit, offset }` |
| `POST` | `/api/parse-dataset` | `{ filename, content }` — valida e resume um ficheiro carregado |
| `POST` | `/api/classify-upload` | `{ filename, content, model, limit, offset }` — classifica um ficheiro em memória |
| `POST` | `/api/unify-preview` | `{ datasets: string[], balance }` — pré-visualiza a unificação D4 |

Todos os endpoints são de **leitura** sobre o projecto. Os de inferência e os três de upload/unificação apenas calculam resultados em memória; nenhum escreve nos dados ou modelos do projecto.

### Limites dos uploads

| Limite | Valor |
| --- | --- |
| Tamanho do corpo JSON | 16 MB |
| Tamanho do ficheiro | 12 MB |
| Textos classificados por pedido | 1–50 |

---

## Garantia de leitura apenas

Os dados e modelos do projecto (`data/`, `models/`, `notebooks/`, `docs/`, `resultados/`) são tratados como fonte imutável:

- O backend só usa `fs.readFileSync`, `fs.statSync`, `fs.readdirSync` e `fs.existsSync` sobre o projecto.
- Nenhum dataset, modelo, notebook ou documento é copiado para fora do projecto nem duplicado dentro de `web/`.
- O worker Python corre com `PYTHONDONTWRITEBYTECODE=1` e `PYTHONUTF8=1`; não cria `__pycache__` no projecto.
- As exportações CSV são geradas em memória e enviadas como download.
- Os CSV descarregados pelo D1/D2 são gravados apenas em `web/downloads/`, nunca em `data/`.
- Os ficheiros carregados no classificador e a pré-visualização de unificação (D4) são processados em memória e nunca escritos no projecto.
- Alterações de pesquisa, colunas e filtros vivem apenas na sessão do browser.

## Comandos úteis

```bash
npm run typecheck   # tsc --noEmit
npm run build       # typecheck + build de produção
npm run dev:api     # apenas Express
npm run dev:web     # apenas Vite
npm start           # produção
```

## Resolução de problemas

- **“API indisponível”** — confirme que `npm run dev` está a correr e que a porta `8787` está livre.
- **Erro ao carregar modelos** — verifique se `PROJECT_DIR` aponta para `trabalho` e se o Python tem `numpy` e `torch`. O painel lateral mostra o `stderr` resumido do worker.
- **Primeira previsão lenta** — é o carregamento dos cinco modelos; as seguintes reutilizam o worker.
- **Porta ocupada** — use `PORT=8790 npm run dev:api` (e ajuste o proxy em `vite.config.ts`) ou termine o processo que ocupa `8787`.
- **Aviso de chunk > 500 kB no build** — é apenas informativo; o bundle inicial é servido localmente e comprimido com gzip (~297 kB).

---

Feito para o trabalho de **Aprendizagem Profunda** · Mestrado em Engenharia Informática · Instituto Politécnico da Universidade Katyavala Bwila · Grupo nº 4.



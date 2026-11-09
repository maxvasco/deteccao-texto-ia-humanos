import fs from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'csv-parse/sync'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const WEB_DIR = path.resolve(__dirname, '..')

/**
 * A aplicação web pode viver dentro do projecto (trabalho/web) ou ao lado
 * dele (web + trabalho). Em vez de fixar um caminho, procuramos a pasta que
 * realmente tem a estrutura do projecto — assim o directório pode ser movido
 * sem alterar configuração.
 */
const PROJECT_MARKERS = ['models', 'data', 'codigo', 'notebooks']

function hasProjectLayout(dir) {
  try {
    return PROJECT_MARKERS.every((name) => fs.statSync(path.join(dir, name)).isDirectory())
  } catch {
    return false
  }
}

function resolveProjectDir() {
  if (process.env.PROJECT_DIR) return path.resolve(process.env.PROJECT_DIR)
  const candidates = [
    path.join(WEB_DIR, '..'),
    path.join(WEB_DIR, '..', 'trabalho'),
  ]
  for (const candidate of candidates) {
    if (hasProjectLayout(candidate)) return path.resolve(candidate)
  }
  return path.resolve(candidates[candidates.length - 1])
}

export const PROJECT_DIR = resolveProjectDir()

export const DATASETS = [
  {
    id: 'dataset1_professor',
    file: 'data/dataset1_professor.csv',
    name: 'dataset1_professor.csv',
    short: 'Professor',
    group: 'Docente',
    role: 'Treino · amostra do docente',
    description:
      'Os 30 exemplos originais fornecidos pelo docente, equilibrados entre 15 textos humanos e 15 gerados por IA. Servem de semente ao conjunto de treino.',
    tone: 'teal',
  },
  {
    id: 'dataset2_validacao',
    file: 'data/dataset2_validacao.csv',
    name: 'dataset2_validacao.csv',
    short: 'Validação externa',
    group: 'Docente',
    role: 'Avaliação externa · Tarefa 4',
    description:
      'Conjunto reservado para a avaliação externa: 93 textos (51 humanos e 42 de IA) que nunca participaram no treino. É a prova de generalização do projecto.',
    tone: 'amber',
  },
  {
    id: 'dataset3_preparado',
    file: 'data/dataset3_preparado.csv',
    name: 'dataset3_preparado.csv',
    short: 'Submissão 3',
    group: 'Preparado',
    role: 'Submissão · sem rótulos',
    description:
      '100 textos preparados para gerar submissões. Não contém rótulos: serve para praticar o fluxo de classificação ponta a ponta.',
    tone: 'indigo',
  },
  {
    id: 'dataset_unificado',
    file: 'data/dataset_unificado.csv',
    name: 'dataset_unificado.csv',
    short: 'Unificado',
    group: 'Treino',
    role: 'Treino principal · 53 152 exemplos',
    description:
      'A base de treino do projecto: professor + dataset externo, sem duplicados e equilibrado. É o conjunto usado por todos os cinco modelos.',
    tone: 'emerald',
  },
  {
    id: 'dataset_externo',
    file: 'data/dataset_externo.csv',
    name: 'dataset_externo.csv',
    short: 'Externo',
    group: 'Treino',
    role: 'Fonte externa · HuggingFace',
    description:
      'Colecção pública silentone0725/ai-human-text-detection-v1 descarregada do Hugging Face e normalizada para id, text, label.',
    tone: 'cyan',
  },
  {
    id: 'dataset_cientifico',
    file: 'data/dataset_cientifico.csv',
    name: 'dataset_cientifico.csv',
    short: 'Científico',
    group: 'Domínio',
    role: 'Experiência de domínio · abstracts',
    description:
      '20 000 textos de domínio científico, equilibrados entre resumos humanos e gerados por IA. Permite estudar transferência de domínio.',
    tone: 'rose',
  },
]

const NOTEBOOK_META = {
  '00_preparar_dataset_interactivo': {
    short: '00 · Preparar dataset',
    description:
      'Preparação interactiva de CSVs em dataset1/ ou noutra pasta. Normaliza colunas, valida rótulos e grava o resultado em data/.',
    tags: ['Dados', 'Preparação', 'Widgets'],
    duration: '5 min',
    level: 'Iniciante',
    tone: 'teal',
  },
  '01_primeira_submissao': {
    short: '01 · 1.ª submissão',
    description:
      'Validação dos dois modelos da primeira entrega: Regressão Logística em NumPy e BiLSTM em PyTorch, com selector de dataset e modelo.',
    tags: ['Submissão', 'NumPy', 'PyTorch'],
    duration: '6 min',
    level: 'Intermédio',
    tone: 'indigo',
  },
  '02_segunda_submissao': {
    short: '02 · 2.ª submissão',
    description:
      'Segunda entrega com a DNN NumPy e o BoW PyTorch. O selector está limitado aos modelos escolhidos pelo grupo e gera o CSV final.',
    tags: ['Submissão', 'DNN', 'BoW'],
    duration: '6 min',
    level: 'Intermédio',
    tone: 'amber',
  },
  '03_validacao_todos_modelos': {
    short: '03 · Validação',
    description:
      'Validação de qualquer modelo treinado em qualquer dataset com coluna text. Compara previsões, calcula métricas e guarda resultados.',
    tags: ['Validação', 'Métricas', 'CSV'],
    duration: '8 min',
    level: 'Intermédio',
    tone: 'emerald',
  },
  '04_analise_e_treino_numpy': {
    short: '04 · Análise NumPy',
    description:
      'Análise exploratória dos dados e treino dos modelos implementados de raiz em NumPy, com TF-IDF, gradiente descendente e early stopping.',
    tags: ['EDA', 'NumPy', 'Treino'],
    duration: '12 min',
    level: 'Avançado',
    tone: 'cyan',
  },
  '05_treino_pytorch_e_submissao': {
    short: '05 · Treino PyTorch',
    description:
      'Treino e comparação das variantes BoW, BiLSTM e Transformer em PyTorch, com curvas de aprendizagem e geração de previsões.',
    tags: ['PyTorch', 'Treino', 'Curvas'],
    duration: '10 min',
    level: 'Avançado',
    tone: 'rose',
  },
  '06_tarefa4_avaliacao': {
    short: '06 · Tarefa 4',
    description:
      'Avaliação externa no dataset2 reservado. Regista accuracy, precision, recall, F1 e matriz de confusão para cada modelo.',
    tags: ['Avaliação', 'Tarefa 4', 'Matriz'],
    duration: '5 min',
    level: 'Intermédio',
    tone: 'amber',
  },
  '07_executar_tudo': {
    short: '07 · Pipeline completo',
    description:
      'O pipeline ponta a ponta: preparar dados, treinar modelos NumPy e PyTorch, gerar previsões e avaliar no conjunto externo.',
    tags: ['Pipeline', 'Automação', 'Reprodutibilidade'],
    duration: '8 min',
    level: 'Avançado',
    tone: 'slate',
  },
  '08_llm_abordagens_avancadas': {
    short: '08 · LLM avançado',
    description:
      'Abordagem extra com LLMs sem treino: zero-shot, few-shot e RAG com exemplos recuperados por similaridade TF-IDF.',
    tags: ['LLM', 'RAG', 'Extra'],
    duration: '10 min',
    level: 'Avançado',
    tone: 'indigo',
  },
  'data--descarregar_dataset': {
    short: 'D1 · Descarregar externo',
    description:
      'Descarga um dataset real do Hugging Face e converte-o para o formato id,text,label usado pelo projecto, com limite de linhas configurável.',
    tags: ['Dados', 'Hugging Face', 'Download'],
    duration: '3 min',
    level: 'Iniciante',
    tone: 'cyan',
    number: 'D1',
    category: 'Dados',
  },
  'data--descarregar_dataset_interactivo': {
    short: 'D2 · Fontes por domínio',
    description:
      'Formulário para escolher domínio e fonte, indicar o ficheiro de saída e o limite, e descarregar amostras normalizadas para data/.',
    tags: ['Dados', 'Domínios', 'Widgets'],
    duration: '5 min',
    level: 'Iniciante',
    tone: 'teal',
    number: 'D2',
    category: 'Dados',
  },
  'data--preparar_dados': {
    short: 'D3 · Pipeline de dados',
    description:
      'O percurso completo dos dados: preparar o dataset do professor, descarregar o conjunto externo e unificar tudo num CSV pronto para treino.',
    tags: ['Dados', 'Pipeline', 'Preparação'],
    duration: '6 min',
    level: 'Intermédio',
    tone: 'emerald',
    number: 'D3',
    category: 'Dados',
  },
  'data--unificar_datasets_interactivo': {
    short: 'D4 · Unificar datasets',
    description:
      'Combine três a cinco CSVs com text e label, remova duplicados, normalize rótulos e pré-visualize o conjunto equilibrado antes de gerar o ficheiro final.',
    tags: ['Dados', 'Unificação', 'Equilíbrio'],
    duration: '7 min',
    level: 'Intermédio',
    tone: 'indigo',
    number: 'D4',
    category: 'Dados',
  },
}

const MODEL_META = {
  torch_bilstm: {
    order: 1,
    name: 'BiLSTM',
    short: 'BiLSTM',
    framework: 'PyTorch',
    family: 'Recorrente',
    tone: 'rose',
    accent: '#e11d48',
    tagline: 'O melhor F1 no teste interno.',
    description:
      'LSTM bidireccional com duas camadas que lê o texto nos dois sentidos. Aprende dependências de longo alcance e foi o modelo mais forte na divisão interna.',
    architecture: 'Embeddings 64 → BiLSTM 2 × 64 → linear',
    training: 'AdamW · early stopping · 8 épocas · batch 16',
    params: 486017,
    inputs: 'Tokens (máx. 100)',
    strengths: ['Melhor F1 e precisão internos', 'Capta contexto sequencial', 'Curvas de validação estáveis'],
    limitations: ['Mais lento a treinar', 'Recall externo baixo no dataset2'],
  },
  torch_transformer: {
    order: 2,
    name: 'Transformer',
    short: 'Transformer',
    framework: 'PyTorch',
    family: 'Atenção',
    tone: 'amber',
    accent: '#d97706',
    tagline: 'O melhor F1 na avaliação externa.',
    description:
      'Encoder Transformer treinado de raiz com atenção multi-cabeça e codificação posicional. Generaliza melhor para os textos do docente.',
    architecture: 'Embeddings + posição → 2 blocos encoder (4 cabeças) → pooling',
    training: 'AdamW · early stopping · 8 épocas · batch 16',
    params: 393409,
    inputs: 'Tokens (máx. 100)',
    strengths: ['Melhor F1 externo (0.691)', 'Bom equilíbrio precisão/recall', 'Paralelizável'],
    limitations: ['Sem pré-treino, vocabulário limitado', 'Sobreajuste visível após a época 3'],
  },
  torch_bow: {
    order: 3,
    name: 'BoW + MLP',
    short: 'BoW',
    framework: 'PyTorch',
    family: 'Embeddings',
    tone: 'indigo',
    accent: '#4f46e5',
    tagline: 'Simples, rápido e surpreendentemente competitivo.',
    description:
      'Média dos embeddings das palavras seguida de um MLP. Ignora a ordem, mas aprende representações densas e generaliza bem no conjunto externo.',
    architecture: 'Embeddings 64 → média → MLP 64 → 1',
    training: 'AdamW · early stopping · 8 épocas · batch 16',
    params: 324225,
    inputs: 'Tokens (máx. 100)',
    strengths: ['Rápido e leve', 'F1 externo de 0.675', 'Boa linha de base neuronal'],
    limitations: ['Perde a ordem das palavras', 'Recall externo moderado'],
  },
  numpy_logistic: {
    order: 4,
    name: 'Regressão Logística',
    short: 'Logística',
    framework: 'NumPy',
    family: 'Linear',
    tone: 'teal',
    accent: '#0d9488',
    tagline: 'A baseline transparente, feita à mão.',
    description:
      'Classificador linear treinado com gradiente descendente sobre TF-IDF de unigramas e bigramas. Implementação própria, sem bibliotecas de machine learning.',
    architecture: 'TF-IDF (4 000 features) → sigmoide',
    training: 'Gradiente descendente · 250 épocas · L2 = 1e-4',
    params: 4001,
    inputs: 'TF-IDF 1–2 gramas',
    strengths: ['Totalmente interpretável', 'Treino muito rápido', 'Implementação didáctica'],
    limitations: ['Fronteira linear', 'F1 interno de 0.750', 'Sensível ao vocabulário'],
  },
  numpy_dnn: {
    order: 5,
    name: 'DNN NumPy',
    short: 'DNN NumPy',
    framework: 'NumPy',
    family: 'Rede densa',
    tone: 'cyan',
    accent: '#0891b2',
    tagline: 'Uma rede neuronal construída de raiz.',
    description:
      'Rede feedforward com uma camada escondida ReLU e saída sigmoide, retropropagação e early stopping. Mostra o custo de um vocabulário TF-IDF esparso.',
    architecture: 'TF-IDF 4 000 → 64 ReLU → 1 sigmoide',
    training: 'SGD · early stopping · L2 = 1e-4',
    params: 256129,
    inputs: 'TF-IDF 1–2 gramas',
    strengths: ['Implementação completa em NumPy', 'Recall interno alto', 'Boa para estudar overfitting'],
    limitations: ['Muitos falsos positivos', 'F1 interno de 0.669', 'Precisão externa de 0.50'],
  },
}

const DOCS = {
  relatorio: { file: 'docs/relatorio.md', name: 'Relatório final', description: 'Documento científico do projecto, com metodologia, resultados e discussão.', tone: 'teal' },
  arquitectura: { file: 'docs/arquitetura.md', name: 'Arquitectura', description: 'Mapa completo da linha de montagem: dados, modelos, treino e previsão.', tone: 'indigo' },
  guia_passo_a_passo: { file: 'docs/guia_passo_a_passo.md', name: 'Guia passo a passo', description: 'Percurso para principiantes, do ambiente virtual à submissão.', tone: 'amber' },
  guia_pratico_detalhado: { file: 'docs/guia_pratico_detalhado.md', name: 'Guia prático', description: 'Explicações detalhadas de cada script e decisão técnica.', tone: 'emerald' },
  guia_de_conceitos: { file: 'docs/guia_de_conceitos.md', name: 'Conceitos', description: 'Glossário e intuição dos conceitos de deep learning usados.', tone: 'cyan' },
  guia_apresentacao: { file: 'docs/guia_apresentacao.md', name: 'Apresentação', description: 'Roteiro e argumentos para defender o trabalho.', tone: 'rose' },
}

const cache = new Map()

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(PROJECT_DIR, file), 'utf8'))
}

function safeStat(file) {
  try {
    return fs.statSync(path.join(PROJECT_DIR, file))
  } catch {
    return null
  }
}

function normalizeNumbers(value) {
  if (Array.isArray(value)) return value.map(normalizeNumbers)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalizeNumbers(v)]))
  }
  if (typeof value === 'number' && !Number.isFinite(value)) return null
  return value
}

function niceStep(max, targetBins = 22) {
  const raw = max / targetBins
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(raw, 1)))
  const normalized = raw / magnitude
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return Math.max(10, nice * magnitude)
}

function median(sorted) {
  if (!sorted.length) return 0
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function datasetDefinition(id) {
  const dataset = DATASETS.find((item) => item.id === id)
  if (!dataset) throw new Error(`Dataset desconhecido: ${id}`)
  return dataset
}

function normalizeLabel(value) {
  const raw = String(value ?? '').trim().toLowerCase()
  if (!raw) return null
  if (['ai', 'ai-generated', 'generated', 'machine', 'machine-generated', 'chatgpt', 'llm', '1', 'true'].includes(raw)) return 'ai'
  if (['human', 'human-written', 'human written', 'real', '0', 'false'].includes(raw)) return 'human'
  return null
}

function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function textKey(value) {
  return createHash('sha1').update(normalizeText(value)).digest('base64')
}

function computeDatasetStats(rows) {
  const labeled = rows.filter((row) => row.label)
  const counts = { human: 0, ai: 0, unlabeled: 0 }
  for (const row of rows) {
    if (row.label) counts[row.label] += 1
    else counts.unlabeled += 1
  }

  const lengths = rows.map((row) => row.length).sort((a, b) => a - b)
  const maxLength = lengths.at(-1) || 0
  const step = niceStep(maxLength)
  const bins = []
  for (let from = 0; from <= maxLength; from += step) {
    bins.push({ from, to: from + step - 1, count: 0 })
  }
  if (!bins.length) bins.push({ from: 0, to: Math.max(step - 1, 0), count: 0 })
  for (const length of lengths) {
    const index = Math.min(Math.floor(length / step), bins.length - 1)
    bins[index].count += 1
  }

  const total = rows.length
  const average = total ? lengths.reduce((sum, value) => sum + value, 0) / total : 0
  const p90 = total ? lengths[Math.min(total - 1, Math.floor(total * 0.9))] : 0

  return {
    total,
    labeled: labeled.length,
    counts,
    hasLabels: labeled.length > 0,
    balanced: counts.human > 0 && counts.ai > 0 ? Math.min(counts.human, counts.ai) / Math.max(counts.human, counts.ai) : 0,
    avgLength: Math.round(average),
    medianLength: Math.round(median(lengths)),
    minLength: lengths[0] || 0,
    maxLength,
    p90Length: p90,
    histogram: bins,
    totalWords: rows.reduce((sum, row) => sum + row.words, 0),
    uniqueLabels: [...new Set(rows.map((row) => row.label).filter(Boolean))],
  }
}

export function loadDataset(id) {
  if (cache.has(id)) return cache.get(id)

  const definition = datasetDefinition(id)
  const absolute = path.join(PROJECT_DIR, definition.file)
  if (!fs.existsSync(absolute)) throw new Error(`Ficheiro não encontrado: ${definition.file}`)

  const started = Date.now()
  const content = fs.readFileSync(absolute, 'utf8')
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
    bom: true,
  })

  const rows = records.map((record, index) => {
    const text = typeof record.text === 'string' ? record.text : ''
    const label = normalizeLabel(record.label)
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    return {
      index,
      id: record.id || String(index + 1),
      text,
      label,
      length: text.length,
      words,
    }
  })

  const stats = computeDatasetStats(rows)

  const loaded = {
    definition,
    rows,
    stats,
    readMs: Date.now() - started,
    fileSize: safeStat(definition.file)?.size || 0,
  }
  cache.set(id, loaded)
  return loaded
}

export function datasetSummaries() {
  return DATASETS.map((definition) => {
    try {
      const loaded = loadDataset(definition.id)
      return {
        ...definition,
        stats: loaded.stats,
        fileSize: loaded.fileSize,
        readMs: loaded.readMs,
        available: true,
      }
    } catch (error) {
      return { ...definition, available: false, error: error.message }
    }
  })
}

function matchesLabel(row, label) {
  if (!label || label === 'all') return true
  if (label === 'unlabeled') return row.label === null
  return row.label === label
}

export function queryRows(id, options = {}) {
  const loaded = loadDataset(id)
  const {
    page = 1,
    pageSize = 25,
    search = '',
    label = 'all',
    sort = 'id',
    dir = 'asc',
  } = options

  const term = String(search || '').trim().toLowerCase()
  let rows = loaded.rows
  if (term) {
    rows = rows.filter((row) => row.text.toLowerCase().includes(term) || String(row.id).toLowerCase().includes(term))
  }
  if (label !== 'all') rows = rows.filter((row) => matchesLabel(row, label))

  const direction = dir === 'desc' ? -1 : 1
  const sorters = {
    id: (a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }),
    length: (a, b) => a.length - b.length,
    words: (a, b) => a.words - b.words,
    label: (a, b) => String(a.label || '').localeCompare(String(b.label || '')),
    index: (a, b) => a.index - b.index,
  }
  rows = [...rows].sort((a, b) => (sorters[sort] || sorters.id)(a, b) * direction)

  const pageSizeSafe = Math.min(Math.max(Number(pageSize) || 25, 5), 200)
  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / pageSizeSafe))
  const pageSafe = Math.min(Math.max(Number(page) || 1, 1), totalPages)
  const start = (pageSafe - 1) * pageSizeSafe
  const pageRows = rows.slice(start, start + pageSizeSafe).map((row) => ({
    index: row.index,
    id: row.id,
    label: row.label,
    length: row.length,
    words: row.words,
    text: row.text,
  }))

  return {
    dataset: { id, name: loaded.definition.name, short: loaded.definition.short },
    rows: pageRows,
    pagination: { page: pageSafe, pageSize: pageSizeSafe, total, totalPages },
    filters: { search: term, label, sort, dir },
    stats: loaded.stats,
  }
}

export function filteredRows(id, options = {}) {
  const loaded = loadDataset(id)
  const term = String(options.search || '').trim().toLowerCase()
  const label = options.label || 'all'
  let rows = loaded.rows
  if (term) rows = rows.filter((row) => row.text.toLowerCase().includes(term) || String(row.id).toLowerCase().includes(term))
  if (label !== 'all') rows = rows.filter((row) => matchesLabel(row, label))
  return { loaded, rows }
}

const TEXT_FIELDS = ['text', 'texto', 'content', 'conteudo', 'conteúdo', 'body', 'essay', 'article', 'abstract', 'review', 'prompt', 'message', 'frase']
const LABEL_FIELDS = ['label', 'rotulo', 'rótulo', 'classe', 'class', 'source', 'target', 'generated', 'is_ai', 'isai']
const ID_FIELDS = ['id', 'index', 'idx', 'numero', 'número']

function lowerKeys(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [String(key).trim().toLowerCase(), value]))
}

function pickValue(record, fields) {
  if (!record) return undefined
  for (const field of fields) {
    const value = record[field]
    if (value !== undefined && value !== null && String(value).trim() !== '') return value
  }
  return undefined
}

function detectDelimiter(content) {
  const line = content.split(/\r?\n/).find((item) => item.trim()) || ''
  const candidates = [',', ';', '\t', '|']
  let best = ','
  let bestCount = -1
  for (const delimiter of candidates) {
    const count = line.split(delimiter).length
    if (count > bestCount) {
      best = delimiter
      bestCount = count
    }
  }
  return best
}

function rowsFromRecords(records, format) {
  return records
    .map((record, index) => {
      const keys = lowerKeys(record)
      const text = keys ? String(pickValue(keys, TEXT_FIELDS) ?? '') : String(record ?? '')
      const label = keys ? normalizeLabel(pickValue(keys, LABEL_FIELDS)) : null
      const id = keys ? String(pickValue(keys, ID_FIELDS) ?? index + 1) : String(index + 1)
      return {
        index,
        id,
        text: text.trim(),
        label,
        length: text.trim().length,
        words: text.trim() ? text.trim().split(/\s+/).length : 0,
      }
    })
    .filter((row) => row.text)
    .map((row, index) => ({ ...row, index }))
}

function rowsFromDelimited(content) {
  let lastError = null
  let columnsSeen = null
  const delimiters = [...new Set([detectDelimiter(content), ',', ';', '\t', '|'])]
  for (const delimiter of delimiters) {
    try {
      const records = parse(content, {
        columns: true,
        delimiter,
        skip_empty_lines: true,
        relax_quotes: true,
        relax_column_count: true,
        bom: true,
        trim: true,
      })
      if (!records.length) continue
      const keys = lowerKeys(records[0])
      columnsSeen = keys ? Object.keys(keys) : columnsSeen
      if (pickValue(keys, TEXT_FIELDS) !== undefined) return rowsFromRecords(records, 'csv')
    } catch (error) {
      lastError = error
    }
  }

  if (columnsSeen?.length) {
    throw new Error(
      `Não encontrei uma coluna de texto. Colunas detectadas: ${columnsSeen.slice(0, 12).join(', ')}. Use "text" (ou content, texto, body).`,
    )
  }

  // Ficheiros de texto simples: uma linha por exemplo.
  try {
    const lines = content.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    if (lines.length) return rowsFromRecords(lines, 'text')
  } catch (error) {
    lastError = error
  }

  throw new Error(
    lastError?.message ||
      'Não encontrei uma coluna de texto. Use uma coluna "text" (ou content, texto, body) e, se existir, "label".',
  )
}

function rowsFromJson(content) {
  const items = []
  try {
    const parsed = JSON.parse(content)
    if (Array.isArray(parsed)) items.push(...parsed)
    else if (parsed && Array.isArray(parsed.data)) items.push(...parsed.data)
    else if (parsed && Array.isArray(parsed.rows)) items.push(...parsed.rows)
    else if (parsed && Array.isArray(parsed.records)) items.push(...parsed.records)
    else if (parsed && typeof parsed === 'object') items.push(parsed)
    else throw new Error('JSON inválido')
  } catch {
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        items.push(JSON.parse(trimmed))
      } catch {
        // Linhas que não são JSON são tratadas como texto simples mais abaixo.
      }
    }
  }
  const rows = rowsFromRecords(items, 'json')
  if (!rows.length) throw new Error('Não encontrei textos no ficheiro JSON/JSONL.')
  return rows
}

export function parseUploadedDataset({ filename = 'dataset.csv', content = '' } = {}) {
  const text = String(content || '')
  if (!text.trim()) throw new Error('O ficheiro está vazio.')
  const lower = String(filename).toLowerCase()
  let rows
  let format = 'csv'
  if (lower.endsWith('.json') || lower.endsWith('.jsonl') || lower.endsWith('.ndjson')) {
    rows = rowsFromJson(text)
    format = lower.endsWith('.jsonl') || lower.endsWith('.ndjson') ? 'jsonl' : 'json'
  } else if (lower.endsWith('.txt') || lower.endsWith('.text')) {
    rows = rowsFromRecords(text.split(/\r?\n/), 'text')
    format = 'text'
  } else {
    rows = rowsFromDelimited(text)
  }

  if (!rows.length) throw new Error('O ficheiro não contém textos válidos.')
  return { rows, stats: computeDatasetStats(rows), format }
}

export function unifyPreview({ ids = [], balance = true } = {}) {
  const started = Date.now()
  const unique = [...new Set((Array.isArray(ids) ? ids : []).map(String).filter(Boolean))]
  if (unique.length < 3) throw new Error('Seleccione pelo menos três datasets diferentes.')
  if (unique.length > 5) throw new Error('Pode combinar no máximo cinco datasets.')

  const seen = new Set()
  const perSource = []
  const samples = { human: [], ai: [] }
  const totals = { human: 0, ai: 0 }
  let total = 0
  let duplicates = 0

  for (const id of unique) {
    const loaded = loadDataset(id)
    let valid = 0
    let removed = 0
    for (const row of loaded.rows) {
      if (!row.label || !row.text.trim()) continue
      valid += 1
      const key = textKey(row.text)
      if (seen.has(key)) {
        removed += 1
        duplicates += 1
        continue
      }
      seen.add(key)
      total += 1
      totals[row.label] += 1
      if (samples[row.label].length < 8) {
        samples[row.label].push({
          id: `UNI-${String(total).padStart(6, '0')}`,
          label: row.label,
          text: row.text,
          source: loaded.definition.short,
        })
      }
    }
    perSource.push({
      id,
      name: loaded.definition.name,
      short: loaded.definition.short,
      available: valid,
      duplicates: removed,
      contributed: valid - removed,
    })
  }

  const smallest = Math.min(totals.human, totals.ai)
  const balanced = Boolean(balance) && smallest > 0
  const after = balanced
    ? { total: smallest * 2, human: smallest, ai: smallest }
    : { total, human: totals.human, ai: totals.ai }
  const sample = balanced ? [...samples.human.slice(0, 6), ...samples.ai.slice(0, 6)] : [...samples.human.slice(0, 5), ...samples.ai.slice(0, 5)]

  return {
    datasets: perSource,
    duplicates,
    beforeBalance: { total, human: totals.human, ai: totals.ai },
    balanced,
    afterBalance: after,
    sample,
    elapsedMs: Date.now() - started,
  }
}

export function loadModels() {
  const external = fs.existsSync(path.join(PROJECT_DIR, 'resultados/avaliacao_externa_modelos.json'))
    ? readJson('resultados/avaliacao_externa_modelos.json')
    : {}

  return Object.entries(MODEL_META)
    .map(([id, meta]) => {
      const raw = readJson(`models/${id}/metrics.json`)
      const validation = raw.validacao || raw.val || null
      const test = raw.teste || raw.test || null
      const history = fs.existsSync(path.join(PROJECT_DIR, `models/${id}/history.json`))
        ? readJson(`models/${id}/history.json`)
        : null
      const bestEpoch = history?.val_loss?.length
        ? history.val_loss.indexOf(Math.min(...history.val_loss)) + 1
        : null
      const dir = `models/${id}`
      let artifacts = []
      try {
        artifacts = fs
          .readdirSync(path.join(PROJECT_DIR, dir), { withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => {
            const stat = safeStat(`${dir}/${entry.name}`)
            return { name: entry.name, size: stat?.size || 0 }
          })
          .sort((a, b) => a.name.localeCompare(b.name))
      } catch {
        artifacts = []
      }
      return {
        id,
        ...meta,
        metrics: { validation, test, external: external[id] || null },
        history,
        bestEpoch,
        artifacts,
        trainedOn: 'dataset_unificado.csv',
        path: `models/${id}/`,
      }
    })
    .sort((a, b) => a.order - b.order)
}

export function loadNotebooks() {
  const folders = [
    { folder: 'notebooks', prefix: '' },
    { folder: 'data', prefix: 'data--' },
  ]
  const items = []
  for (const { folder, prefix } of folders) {
    const dir = path.join(PROJECT_DIR, folder)
    if (!fs.existsSync(dir)) continue
    const names = fs.readdirSync(dir).filter((name) => name.endsWith('.ipynb')).sort()
    names.forEach((name, index) => {
      const base = name.replace(/\.ipynb$/, '')
      const id = `${prefix}${base}`
      const notebook = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))
      const cells = notebook.cells || []
      const firstMarkdown = cells.find((cell) => cell.cell_type === 'markdown')
      const source = (firstMarkdown?.source || []).join('')
      const title = source.match(/^#\s+(.+)$/m)?.[1]?.trim() || base
      const rawDescription = source.replace(/^#.*$/m, '').replace(/[*_`#>]/g, '').trim()
      const meta = NOTEBOOK_META[id] || {}
      const isData = folder === 'data'
      items.push({
        id,
        file: `${folder}/${name}`,
        folder,
        number: meta.number || (isData ? `D${index + 1}` : base.slice(0, 2)),
        category: meta.category || (isData ? 'Dados' : 'Modelação'),
        title,
        description: meta.description || rawDescription.slice(0, 240),
        short: meta.short || title,
        tags: meta.tags || [],
        duration: meta.duration || '—',
        level: meta.level || '—',
        tone: meta.tone || 'slate',
        codeCells: cells.filter((cell) => cell.cell_type === 'code').length,
        markdownCells: cells.filter((cell) => cell.cell_type === 'markdown').length,
        steps: cells.filter((cell) => cell.cell_type === 'markdown').length,
        sizeBytes: safeStat(`${folder}/${name}`)?.size || 0,
      })
    })
  }
  return items
}

export function loadNotebook(id) {
  const dataMatch = /^data--([a-z0-9_]+)$/.exec(id)
  const modelMatch = /^[0-9]{2}_[a-z0-9_]+$/.exec(id)
  if (!dataMatch && !modelMatch) throw new Error('Notebook inválido')
  const folder = dataMatch ? 'data' : 'notebooks'
  const base = dataMatch ? dataMatch[1] : id
  const file = path.join(PROJECT_DIR, folder, `${base}.ipynb`)
  if (!fs.existsSync(file)) throw new Error('Notebook não encontrado')
  const notebook = JSON.parse(fs.readFileSync(file, 'utf8'))
  const summary = loadNotebooks().find((item) => item.id === id)
  const cells = (notebook.cells || []).map((cell, index) => {
    const source = Array.isArray(cell.source) ? cell.source.join('') : String(cell.source || '')
    const outputs = []
    for (const output of cell.outputs || []) {
      if (output.output_type === 'stream') {
        outputs.push({
          type: 'text',
          content: Array.isArray(output.text) ? output.text.join('') : String(output.text || ''),
        })
      } else if (output.output_type === 'error') {
        outputs.push({ type: 'error', content: [output.ename, output.evalue].filter(Boolean).join(': ') })
      } else if (output.data) {
        if (output.data['text/plain']) {
          outputs.push({
            type: 'text',
            content: Array.isArray(output.data['text/plain'])
              ? output.data['text/plain'].join('')
              : String(output.data['text/plain']),
          })
        }
        if (output.data['image/png']) {
          const image = Array.isArray(output.data['image/png'])
            ? output.data['image/png'].join('')
            : String(output.data['image/png'])
          if (image.length < 6_000_000) outputs.push({ type: 'image', content: `data:image/png;base64,${image}` })
        }
      }
    }
    return {
      id: `${id}-${index}`,
      index,
      type: cell.cell_type,
      source,
      executionCount: cell.execution_count ?? null,
      outputs,
    }
  })
  return { ...summary, cells }
}

export function loadDocsIndex() {
  return Object.entries(DOCS)
    .filter(([, doc]) => fs.existsSync(path.join(PROJECT_DIR, doc.file)))
    .map(([id, doc]) => {
      const stat = safeStat(doc.file)
      return { id, ...doc, size: stat?.size || 0 }
    })
}

export function loadDoc(id) {
  const doc = DOCS[id]
  if (!doc) throw new Error('Documento desconhecido')
  const file = path.join(PROJECT_DIR, doc.file)
  if (!fs.existsSync(file)) throw new Error('Documento não encontrado')
  return { id, ...doc, content: fs.readFileSync(file, 'utf8') }
}

export function figurePath(name) {
  if (!/^[\w.-]+\.png$/.test(name)) throw new Error('Figura inválida')
  const file = path.join(PROJECT_DIR, 'docs/figuras', name)
  if (!fs.existsSync(file)) throw new Error('Figura não encontrada')
  return file
}

export function submissionArtifacts() {
  const dir = path.join(PROJECT_DIR, 'resultados')
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.csv'))
    .map((entry) => {
      const stat = safeStat(`resultados/${entry.name}`)
      return { name: entry.name, size: stat?.size || 0, modified: stat?.mtime?.toISOString() || null }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function projectInfo() {
  return {
    projectDir: PROJECT_DIR,
    webDir: WEB_DIR,
    title: 'Distinção entre textos humanos e gerados por IA',
    subtitle: 'Uma abordagem de Machine Learning e Deep Learning',
    course: 'Aprendizagem Profunda',
    university: 'Universidade Katyavala Bwila',
    institute: 'Instituto Politécnico',
    degree: 'Mestrado em Engenharia Informática',
    group: 'Grupo nº 4',
    teachers: ['Miguel Rocha', 'Lázaro Makili'],
    team: ['Domingos Hengombe', 'Hélder Muiengueno', 'Janyra Dambi', 'Malaquias Mussungo'],
  }
}

export function overview() {
  const models = loadModels()
  const bestInternal = [...models].sort((a, b) => (b.metrics.test?.f1 || 0) - (a.metrics.test?.f1 || 0))[0]
  const bestExternal = [...models].sort((a, b) => (b.metrics.external?.f1 || 0) - (a.metrics.external?.f1 || 0))[0]
  const unified = loadDataset('dataset_unificado')
  const external = loadDataset('dataset2_validacao')
  return {
    project: projectInfo(),
    models: models.map(({ history, artifacts, ...model }) => ({ ...model, artifactsCount: artifacts.length })),
    bestInternal: { id: bestInternal.id, name: bestInternal.name, f1: bestInternal.metrics.test?.f1 ?? null },
    bestExternal: { id: bestExternal.id, name: bestExternal.name, f1: bestExternal.metrics.external?.f1 ?? null },
    data: {
      trainingExamples: unified.stats.total,
      trainingHuman: unified.stats.counts.human,
      trainingAi: unified.stats.counts.ai,
      externalExamples: external.stats.total,
      externalHuman: external.stats.counts.human,
      externalAi: external.stats.counts.ai,
    },
    datasets: datasetSummaries().map(({ stats, ...dataset }) => ({
      id: dataset.id,
      short: dataset.short,
      role: dataset.role,
      total: stats.total,
      counts: stats.counts,
      tone: dataset.tone,
    })),
    artifacts: submissionArtifacts(),
  }
}

export function evaluatePredictions(truth, probabilities) {
  let tp = 0
  let tn = 0
  let fp = 0
  let fn = 0
  const rows = []
  truth.forEach((expected, index) => {
    const probability = probabilities[index]
    const predicted = probability >= 0.5 ? 'ai' : 'human'
    if (expected === 'ai' && predicted === 'ai') tp += 1
    else if (expected === 'human' && predicted === 'human') tn += 1
    else if (expected === 'human' && predicted === 'ai') fp += 1
    else fn += 1
    rows.push({ index, expected, predicted, probability })
  })
  const accuracy = (tp + tn) / Math.max(truth.length, 1)
  const precision = tp / Math.max(tp + fp, 1)
  const recall = tp / Math.max(tp + fn, 1)
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
  return {
    metrics: {
      accuracy,
      precision,
      recall,
      f1,
      tp,
      tn,
      fp,
      fn,
      total: truth.length,
    },
    rows,
  }
}

function csvEscape(value) {
  const text = value == null ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function exportCsv(id, options = {}) {
  const { rows } = filteredRows(id, options)
  const header = ['id', 'label', 'length', 'words', 'text']
  const lines = [header.join(',')]
  for (const row of rows) {
    lines.push([row.id, row.label || '', row.length, row.words, row.text].map(csvEscape).join(','))
  }
  return lines.join('\n')
}

export { normalizeNumbers }

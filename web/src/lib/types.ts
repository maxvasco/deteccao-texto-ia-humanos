export type Tone = 'teal' | 'amber' | 'indigo' | 'emerald' | 'cyan' | 'rose' | 'slate'

export interface Metrics {
  accuracy: number
  precision: number
  recall: number
  f1: number
  tp: number
  tn: number
  fp: number
  fn: number
}

export interface History {
  train_acc: number[]
  train_loss: number[]
  val_acc: number[]
  val_loss: number[]
}

export interface Artifact {
  name: string
  size: number
  modified?: string | null
}

export interface ModelSummary {
  id: string
  order: number
  name: string
  short: string
  framework: string
  family: string
  tone: Tone
  accent: string
  tagline: string
  description: string
  architecture: string
  training: string
  params: number
  inputs: string
  strengths: string[]
  limitations: string[]
  metrics: {
    validation: Metrics | null
    test: Metrics | null
    external: Metrics | null
  }
  history?: History | null
  bestEpoch?: number | null
  artifacts?: Artifact[]
  artifactsCount?: number
  trainedOn: string
  path: string
}

export interface HistogramBin {
  from: number
  to: number
  count: number
}

export interface DatasetStats {
  total: number
  labeled: number
  counts: { human: number; ai: number; unlabeled: number }
  hasLabels: boolean
  balanced: number
  avgLength: number
  medianLength: number
  minLength: number
  maxLength: number
  p90Length: number
  histogram: HistogramBin[]
  totalWords: number
  uniqueLabels: string[]
}

export interface Dataset {
  id: string
  file: string
  name: string
  short: string
  group: string
  role: string
  description: string
  tone: Tone
  stats?: DatasetStats
  fileSize?: number
  readMs?: number
  available?: boolean
  error?: string
}

export interface DataRow {
  index: number
  id: string
  label: 'human' | 'ai' | null
  length: number
  words: number
  text: string
}

export interface RowsResponse {
  dataset: { id: string; name: string; short: string }
  rows: DataRow[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
  filters: { search: string; label: string; sort: string; dir: 'asc' | 'desc' }
  stats: DatasetStats
}

export interface NotebookSummary {
  id: string
  file: string
  folder: 'notebooks' | 'data'
  number: string
  category: 'Dados' | 'Modelação'
  title: string
  description: string
  short: string
  tags: string[]
  duration: string
  level: string
  tone: Tone
  codeCells: number
  markdownCells: number
  steps: number
  sizeBytes: number
}

export interface NotebookCell {
  id: string
  index: number
  type: 'markdown' | 'code' | 'raw'
  source: string
  executionCount: number | null
  outputs: Array<{ type: 'text' | 'error' | 'image'; content: string }>
}

export interface Notebook extends NotebookSummary {
  cells: NotebookCell[]
}

export interface DocSummary {
  id: string
  file: string
  name: string
  description: string
  tone: Tone
  size: number
}

export interface Doc extends DocSummary {
  content: string
}

export interface ProjectInfo {
  projectDir: string
  webDir: string
  title: string
  subtitle: string
  course: string
  university: string
  institute: string
  degree: string
  group: string
  teachers: string[]
  team: string[]
}

export interface Overview {
  project: ProjectInfo
  models: ModelSummary[]
  bestInternal: { id: string; name: string; f1: number | null }
  bestExternal: { id: string; name: string; f1: number | null }
  data: {
    trainingExamples: number
    trainingHuman: number
    trainingAi: number
    externalExamples: number
    externalHuman: number
    externalAi: number
  }
  datasets: Array<{
    id: string
    short: string
    role: string
    total: number
    counts: { human: number; ai: number; unlabeled: number }
    tone: Tone
  }>
  artifacts: Artifact[]
}

export interface Health {
  ok: boolean
  app: string
  project: ProjectInfo
  inference: {
    running: boolean
    ready: boolean
    models: string[]
    loadMs: number | null
    startedAt: string | null
    error: string | null
    stderr: string[]
  }
  time: string
}

export interface TokenContribution {
  token: string
  value: number
}

export interface Explanation {
  positive: TokenContribution[]
  negative: TokenContribution[]
  considered: number
}

export interface ModelPrediction {
  probabilities: number[]
  labels: Array<'ai' | 'human'>
  explanations: Explanation[] | null
  error?: string
}

export interface PredictResponse {
  ok: boolean
  count: number
  threshold: number
  elapsedMs: number
  results: Record<string, ModelPrediction>
}

export interface EvaluatedRow {
  id: string
  index: number
  expected: 'ai' | 'human'
  predicted: 'ai' | 'human'
  probability: number
  text: string
}

export interface EvaluateResponse {
  ok: boolean
  dataset: { id: string; name: string; total: number; evaluated: number }
  model: string
  elapsedMs: number
  metrics: Metrics & { total: number }
  rows: EvaluatedRow[]
}

export interface ClassifiedRow {
  id: string
  label: 'ai' | 'human' | null
  predicted: 'ai' | 'human'
  probability: number
  length: number
  text: string
}

export interface ClassifyDatasetResponse {
  ok: boolean
  dataset: { id: string; name: string }
  model: string
  elapsedMs: number
  stats?: DatasetStats
  rows: ClassifiedRow[]
}

export interface ParsedDatasetResponse {
  ok: boolean
  dataset: { id: string; name: string }
  format: 'csv' | 'json' | 'jsonl' | 'text'
  stats: DatasetStats
  sample: Array<{
    id: string
    label: 'ai' | 'human' | null
    length: number
    text: string
  }>
}

export interface UnifyPreviewResponse {
  ok: boolean
  datasets: Array<{
    id: string
    name: string
    short: string
    available: number
    duplicates: number
    contributed: number
  }>
  duplicates: number
  beforeBalance: { total: number; human: number; ai: number }
  balanced: boolean
  afterBalance: { total: number; human: number; ai: number }
  sample: Array<{
    id: string
    label: 'ai' | 'human'
    text: string
    source: string
  }>
  elapsedMs: number
}

export interface SearchResult {
  type: 'model' | 'dataset' | 'notebook' | 'doc'
  id: string
  title: string
  subtitle: string
  href: string
}

export interface DownloadSource {
  id: string
  name: string
  repo: string
  domain: string
  config: string | null
  split: string
  adapter: string
  url: string
  note: string
  local: string | null
  output: string
  rawFile?: string
}

export interface DownloadPreviewRow {
  id: string
  label: 'ai' | 'human'
  text: string
}

export interface DownloadRecord {
  id: string
  filename: string
  sourceId: string
  sourceName: string
  repo: string
  domain: string
  rows: number
  counts: { human: number; ai: number }
  bytes: number
  createdAt: string
  elapsedMs: number
  pages?: number
  scanned?: number
  totalAvailable?: number | null
  warning?: string | null
  url: string
  directory?: string
  preview?: DownloadPreviewRow[]
}

export interface DownloadSourcesResponse {
  sources: DownloadSource[]
  domains: string[]
  directory: string
  maxLimit: number
  presets: number[]
  recent: DownloadRecord[]
}

export interface DownloadResponse {
  ok: boolean
  download: DownloadRecord
}

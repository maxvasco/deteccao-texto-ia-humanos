import fs from 'node:fs'
import path from 'node:path'
import { WEB_DIR } from './project-data.mjs'

export const DOWNLOADS_DIR = path.join(WEB_DIR, 'downloads')
const INDEX_FILE = path.join(DOWNLOADS_DIR, '.index.json')
const CACHE_DIR = path.join(WEB_DIR, '.cache', 'huggingface')
const ROWS_ENDPOINT = 'https://datasets-server.huggingface.co/rows'
const PAGE_SIZE = 100
const MAX_LIMIT = 10_000
const PRESETS = [500, 1000, 2000, 5000, 10000]

export const DOWNLOAD_SOURCES = [
  {
    id: 'abstracts',
    name: 'Abstracts científicos (NicolaiSivesind)',
    repo: 'NicolaiSivesind/ChatGPT-Research-Abstracts',
    domain: 'Científico',
    config: null,
    split: 'train',
    adapter: 'abstracts',
    url: 'https://huggingface.co/datasets/NicolaiSivesind/ChatGPT-Research-Abstracts',
    note: 'Abstracts reais e gerados emparelhados; inglês; domínio científico.',
    local: 'dataset_cientifico',
    output: 'dataset_cientifico.csv',
  },
  {
    id: 'turing-news',
    name: 'OpenTuringBench — notícias',
    repo: 'MLNTeam-Unical/OpenTuringBench',
    domain: 'Notícias',
    config: 'in_domain',
    split: 'train',
    adapter: 'rotulado',
    url: 'https://huggingface.co/datasets/MLNTeam-Unical/OpenTuringBench',
    note: 'Textos de notícias HuffPost; a versão pública actual só traz textos gerados pelos sete modelos abertos. Use com essa limitação em conta.',
    local: null,
    output: 'dataset_noticias.csv',
  },
  {
    id: 'turing-essay',
    name: 'OpenTuringBench — ensaios',
    repo: 'MLNTeam-Unical/OpenTuringBench',
    domain: 'Ensaios/educação',
    config: 'out_of_distribution',
    split: 'essay',
    adapter: 'rotulado',
    url: 'https://huggingface.co/datasets/MLNTeam-Unical/OpenTuringBench',
    note: 'Ensaios do domínio fora da distribuição. A fonte pública actual contém apenas ensaios gerados por modelos abertos.',
    local: null,
    output: 'dataset_ensaios.csv',
    rawFile: 'out-of-distribution/essay.json',
  },
  {
    id: 'pile',
    name: 'AI Text Detection Pile (artem9k)',
    repo: 'artem9k/ai-text-detection-pile',
    domain: 'Ensaios/educação',
    config: null,
    split: 'train',
    adapter: 'rotulado',
    url: 'https://huggingface.co/datasets/artem9k/ai-text-detection-pile',
    note: 'Textos longos e ensaios; colunas TEXT e SOURCE (human/ai).',
    local: 'dataset_externo',
    output: 'dataset_pile.csv',
  },
  {
    id: 'dmitva',
    name: 'Human or AI-Generated Text (dmitva)',
    repo: 'dmitva/human_ai_generated_text',
    domain: 'Ensaios/educação',
    config: null,
    split: 'train',
    adapter: 'pares_dmitva',
    url: 'https://huggingface.co/datasets/dmitva/human_ai_generated_text',
    note: 'Conteúdo educacional em colunas human_text e ai_text; cada par origina duas linhas.',
    local: null,
    output: 'dataset_educacional.csv',
  },
  {
    id: 'hc3',
    name: 'HC3 — perguntas e respostas',
    repo: 'Hello-SimpleAI/HC3',
    domain: 'Perguntas e respostas',
    config: 'all',
    split: 'train',
    adapter: 'pares_hc3',
    url: 'https://huggingface.co/datasets/Hello-SimpleAI/HC3',
    note: 'Perguntas com respostas humanas e ChatGPT; inclui subdomínios como finanças, medicina e ciência.',
    local: null,
    output: 'dataset_hc3.csv',
  },
  {
    id: 'silentone',
    name: 'AI Human Text Detection (silentone)',
    repo: 'silentone0725/ai-human-text-detection-v1',
    domain: 'Geral',
    config: null,
    split: 'train',
    adapter: 'rotulado',
    url: 'https://huggingface.co/datasets/silentone0725/ai-human-text-detection-v1',
    note: 'Fonte usada pelo notebook D1 para criar o dataset_externo.csv; texto e rótulo já vêm em colunas próprias.',
    local: 'dataset_externo',
    output: 'dataset_externo.csv',
  },
]

export const DOWNLOAD_DOMAINS = ['Todos', 'Científico', 'Outros domínios', 'Notícias', 'Ensaios/educação', 'Perguntas e respostas']

export class DownloadError extends Error {
  constructor(message, status = 500, extra = {}) {
    super(message)
    this.name = 'DownloadError'
    this.status = status
    this.extra = extra
  }
}

const TEXT_COLUMNS = ['text', 'TEXT', 'content', 'essay', 'article']
const LABEL_COLUMNS = ['label', 'SOURCE', 'source', 'class', 'generated', 'model', 'model_name', 'generator', 'llm']

function textValue(value) {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== null && item !== undefined && String(item).trim())
      .map((item) => String(item).trim())
      .join('\n')
  }
  return String(value).trim()
}

function normalizeLabel(value) {
  const label = String(value ?? '').trim().toLowerCase()
  if (['human', 'human-written', 'human written', '0', 'false'].includes(label)) return 'human'
  if (['ai', 'machine', 'generated', 'ai-generated', '1', 'true'].includes(label)) return 'ai'
  return null
}

function rowsFromLabeled(row) {
  const textColumn = TEXT_COLUMNS.find((key) => key in row)
  const labelColumn = LABEL_COLUMNS.find((key) => key in row)
  if (!textColumn || !labelColumn) {
    throw new DownloadError(
      `Não reconheci as colunas desta fonte. Colunas encontradas: ${Object.keys(row).join(', ')}`,
      502,
    )
  }
  const text = textValue(row[textColumn])
  const raw = row[labelColumn]
  let label = normalizeLabel(raw)
  if (!label && ['model', 'model_name', 'generator', 'llm'].includes(labelColumn.toLowerCase())) {
    label = String(raw ?? '').trim().toLowerCase() === 'human' ? 'human' : 'ai'
  }
  if (!label && labelColumn.toLowerCase() === 'label') {
    const value = String(raw ?? '').trim().toLowerCase()
    if (/^(gpt|llama|mistral|qwen|gemma|phi|google\/|meta-|microsoft\/)/.test(value)) label = 'ai'
  }
  return text && label ? [{ text, label }] : []
}

function rowsFromDmitva(row) {
  return [
    ['human_text', 'human'],
    ['ai_text', 'ai'],
  ].flatMap(([column, label]) => {
    const text = textValue(row[column])
    return text ? [{ text, label }] : []
  })
}

function rowsFromHc3(row) {
  return [
    ['human_answers', 'human'],
    ['chatgpt_answers', 'ai'],
  ].flatMap(([column, label]) => {
    const answers = Array.isArray(row[column]) ? row[column] : row[column] ? [row[column]] : []
    return answers
      .map((answer) => textValue(answer))
      .filter(Boolean)
      .map((text) => ({ text, label }))
  })
}

function rowsFromAbstracts(row) {
  return [
    ['real_abstract', 'human'],
    ['generated_abstract', 'ai'],
  ].flatMap(([column, label]) => {
    const text = textValue(row[column])
    return text ? [{ text, label }] : []
  })
}

const ADAPTERS = {
  rotulado: rowsFromLabeled,
  pares_dmitva: rowsFromDmitva,
  pares_hc3: rowsFromHc3,
  abstracts: rowsFromAbstracts,
}

function pageUrl(source, offset) {
  const params = new URLSearchParams({
    dataset: source.repo,
    config: source.config || 'default',
    split: source.split,
    offset: String(offset),
    length: String(PAGE_SIZE),
  })
  return `${ROWS_ENDPOINT}?${params}`
}

async function fetchViewerPage(source, offset) {
  let response
  try {
    response = await fetch(pageUrl(source, offset), { headers: { Accept: 'application/json' } })
  } catch (error) {
    throw new DownloadError(`Não foi possível contactar o Hugging Face: ${error.message}`, 502)
  }
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300)
    throw new DownloadError(
      `O Hugging Face recusou o pedido (${response.status}) para ${source.repo}. ${detail}`,
      502,
    )
  }
  return response.json()
}

async function collectFromViewer(source, limit) {
  const convert = ADAPTERS[source.adapter]
  if (!convert) throw new DownloadError(`Adaptador desconhecido: ${source.adapter}`, 500)
  const lines = []
  let offset = 0
  let total = null
  let pages = 0

  while (lines.length < limit) {
    const data = await fetchViewerPage(source, offset)
    pages += 1
    total = Number.isFinite(Number(data.num_rows_total)) ? Number(data.num_rows_total) : total
    const rows = Array.isArray(data.rows) ? data.rows : []
    if (!rows.length) break
    for (const item of rows) {
      for (const line of convert(item.row || {})) {
        lines.push(line)
        if (lines.length >= limit) break
      }
      if (lines.length >= limit) break
    }
    offset += rows.length
    if (total !== null && offset >= total) break
    if (pages >= 400) break
  }

  if (!lines.length) {
    throw new DownloadError(
      'A fonte não produziu textos reconhecíveis. Confira se o esquema remoto foi alterado.',
      502,
    )
  }
  return { lines, pages, offset, total }
}

async function fetchRawJson(source) {
  if (!source.rawFile) throw new DownloadError('Esta fonte não tem ficheiro alternativo.', 500)
  fs.mkdirSync(CACHE_DIR, { recursive: true })
  const cacheName = `${source.repo.replace(/[^a-z0-9]+/gi, '_')}__${source.rawFile.replace(/[^a-z0-9]+/gi, '_')}`
  const cachePath = path.join(CACHE_DIR, cacheName)
  if (!fs.existsSync(cachePath)) {
    const url = `https://huggingface.co/datasets/${source.repo}/resolve/main/${source.rawFile}`
    let response
    try {
      response = await fetch(url)
    } catch (error) {
      throw new DownloadError(`Não foi possível contactar o Hugging Face: ${error.message}`, 502)
    }
    if (!response.ok) {
      throw new DownloadError(`O Hugging Face recusou o ficheiro original (${response.status}).`, 502)
    }
    const buffer = Buffer.from(await response.arrayBuffer())
    const temp = `${cachePath}.${process.pid}.tmp`
    fs.writeFileSync(temp, buffer)
    fs.renameSync(temp, cachePath)
  }
  try {
    JSON.parse(fs.readFileSync(cachePath, 'utf8'))
  } catch {
    throw new DownloadError('O ficheiro original não é um JSON válido.', 502)
  }
  return cachePath
}

async function collectFromRaw(source, limit) {
  const convert = ADAPTERS[source.adapter]
  const cachePath = await fetchRawJson(source)
  let data
  try {
    data = JSON.parse(fs.readFileSync(cachePath, 'utf8'))
  } catch (error) {
    throw new DownloadError(`Não foi possível ler o ficheiro original: ${error.message}`, 502)
  }
  if (!Array.isArray(data)) throw new DownloadError('O ficheiro original não contém uma lista de exemplos.', 502)
  const lines = []
  for (const row of data) {
    for (const line of convert(row || {})) {
      lines.push(line)
      if (lines.length >= limit) break
    }
    if (lines.length >= limit) break
  }
  if (!lines.length) throw new DownloadError('A fonte não produziu textos reconhecíveis.', 502)
  return { lines, pages: 1, offset: data.length, total: data.length }
}

function dedupe(lines) {
  const seen = new Set()
  const unique = []
  for (const line of lines) {
    const key = `${line.label}\u0000${line.text}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(line)
  }
  return unique
}

function csvCell(value) {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsv(rows) {
  const header = 'id,text,label'
  const body = rows.map((row) => [row.id, row.text, row.label].map(csvCell).join(','))
  return `${[header, ...body].join('\n')}\n`
}

function safeFilename(input, fallback = 'dataset_descarregado.csv') {
  let name = String(input ?? '').trim() || fallback
  if (!name.toLowerCase().endsWith('.csv')) name += '.csv'
  if (name.length > 120) throw new DownloadError('O nome do ficheiro é demasiado longo (máximo 120 caracteres).', 400)
  if (path.basename(name) !== name) throw new DownloadError('Indique apenas o nome do ficheiro, sem pastas.', 400)
  if (/[<>:"/\\|?*\u0000-\u001f]/.test(name)) {
    throw new DownloadError('O nome do ficheiro contém caracteres inválidos.', 400)
  }
  if (['.csv', '..csv', 'con.csv', 'prn.csv', 'aux.csv', 'nul.csv'].includes(name.toLowerCase())) {
    throw new DownloadError('Escolha um nome de ficheiro diferente.', 400)
  }
  return name
}

function suggestFilename(filename) {
  const base = filename.replace(/\.csv$/i, '')
  for (let index = 2; index < 1000; index += 1) {
    const candidate = `${base}-${index}.csv`
    if (!fs.existsSync(path.join(DOWNLOADS_DIR, candidate))) return candidate
  }
  return `${base}-${Date.now()}.csv`
}

function readIndex() {
  try {
    const parsed = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeIndex(entries) {
  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true })
  const temp = `${INDEX_FILE}.${process.pid}.tmp`
  fs.writeFileSync(temp, JSON.stringify(entries.slice(0, 100), null, 2))
  fs.renameSync(temp, INDEX_FILE)
}

function filePathFor(id) {
  const name = safeFilename(id, '')
  if (!name) throw new DownloadError('Ficheiro inválido.', 400)
  const resolved = path.resolve(DOWNLOADS_DIR, name)
  if (!resolved.startsWith(path.resolve(DOWNLOADS_DIR) + path.sep)) {
    throw new DownloadError('Ficheiro inválido.', 400)
  }
  return resolved
}

export function downloadSourcesPayload() {
  return {
    sources: DOWNLOAD_SOURCES,
    domains: DOWNLOAD_DOMAINS,
    directory: DOWNLOADS_DIR,
    maxLimit: MAX_LIMIT,
    presets: PRESETS,
    recent: listDownloads().slice(0, 8),
  }
}

export function listDownloads() {
  const entries = readIndex()
  return entries
    .filter((entry) => entry?.id && fs.existsSync(filePathFor(entry.id)))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map((entry) => ({ ...entry, url: `/api/downloads/${encodeURIComponent(entry.id)}/file` }))
}

export async function downloadDataset({ sourceId, limit = 2000, filename, overwrite = false }) {
  const source = DOWNLOAD_SOURCES.find((item) => item.id === sourceId)
  if (!source) throw new DownloadError('Fonte desconhecida.', 400)

  const count = Math.min(Math.max(Number(limit) || 2000, 1), MAX_LIMIT)
  const name = safeFilename(filename, source.output)
  const destination = path.join(DOWNLOADS_DIR, name)
  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true })

  if (fs.existsSync(destination) && !overwrite) {
    throw new DownloadError(`O ficheiro já existe: ${name}. Escolha outro nome ou active "Substituir".`, 409, {
      suggested: suggestFilename(name),
    })
  }

  const started = Date.now()
  const collected = source.rawFile
    ? await collectFromRaw(source, count)
    : await collectFromViewer(source, count)
  const unique = dedupe(collected.lines).slice(0, count)
  const rows = unique.map((row, index) => ({
    id: `EXT-${String(index + 1).padStart(6, '0')}`,
    text: row.text,
    label: row.label,
  }))
  const csv = toCsv(rows)
  const temp = `${destination}.${process.pid}.tmp`
  fs.writeFileSync(temp, csv, 'utf8')
  fs.renameSync(temp, destination)

  const bytes = Buffer.byteLength(csv, 'utf8')
  const counts = {
    human: rows.filter((row) => row.label === 'human').length,
    ai: rows.filter((row) => row.label === 'ai').length,
  }
  const entry = {
    id: name,
    filename: name,
    sourceId: source.id,
    sourceName: source.name,
    repo: source.repo,
    domain: source.domain,
    rows: rows.length,
    counts,
    bytes,
    createdAt: new Date().toISOString(),
    elapsedMs: Date.now() - started,
    pages: collected.pages,
    scanned: collected.offset,
    totalAvailable: collected.total,
    warning: counts.human === 0 || counts.ai === 0 ? 'A amostra obtida só contém uma das classes.' : null,
    url: `/api/downloads/${encodeURIComponent(name)}/file`,
  }

  const entries = readIndex().filter((item) => item.id !== name)
  entries.unshift(entry)
  writeIndex(entries)

  return {
    ...entry,
    directory: DOWNLOADS_DIR,
    preview: rows.slice(0, 6).map((row) => ({
      id: row.id,
      label: row.label,
      text: row.text.slice(0, 300),
    })),
  }
}

export function downloadFile(id) {
  const filePath = filePathFor(id)
  if (!fs.existsSync(filePath)) throw new DownloadError('Ficheiro não encontrado.', 404)
  return filePath
}

export function removeDownload(id) {
  const name = safeFilename(id, '')
  const filePath = filePathFor(name)
  if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true })
  writeIndex(readIndex().filter((entry) => entry.id !== name))
  return { removed: true, id: name }
}

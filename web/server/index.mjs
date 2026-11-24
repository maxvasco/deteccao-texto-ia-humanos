import express from 'express'
import compression from 'compression'
import fs from 'node:fs'
import path from 'node:path'
import {
  DATASETS,
  WEB_DIR,
  datasetSummaries,
  evaluatePredictions,
  exportCsv,
  figurePath,
  loadDataset,
  loadDoc,
  loadDocsIndex,
  loadModels,
  loadNotebook,
  loadNotebooks,
  overview,
  parseUploadedDataset,
  projectInfo,
  queryRows,
  submissionArtifacts,
  unifyPreview,
} from './project-data.mjs'
import { inferenceStatus, requestInference, stopInference } from './inference-client.mjs'
import {
  downloadDataset,
  downloadFile,
  downloadSourcesPayload,
  listDownloads,
  removeDownload,
} from './dataset-downloads.mjs'

const app = express()
const PORT = Number(process.env.PORT || 8787)

app.use(compression())
app.use(express.json({ limit: '16mb' }))
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

const wrap = (handler) => async (req, res) => {
  try {
    await handler(req, res)
  } catch (error) {
    console.error(`[api] ${req.method} ${req.originalUrl}:`, error.message)
    if (!res.headersSent) res.status(error.status || 500).json({ error: error.message, ...(error.extra || {}) })
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'DetectAI Lab',
    project: projectInfo(),
    inference: inferenceStatus(),
    time: new Date().toISOString(),
  })
})

app.get('/api/overview', wrap((req, res) => {
  res.json(overview())
}))

app.get('/api/models', wrap((req, res) => {
  res.json({ models: loadModels() })
}))

app.get('/api/models/:id', wrap((req, res) => {
  const model = loadModels().find((item) => item.id === req.params.id)
  if (!model) return res.status(404).json({ error: 'Modelo não encontrado' })
  res.json({ model })
}))

app.get('/api/datasets', wrap((req, res) => {
  res.json({ datasets: datasetSummaries() })
}))

app.get('/api/datasets/:id', wrap((req, res) => {
  const loaded = loadDataset(req.params.id)
  res.json({
    dataset: {
      ...loaded.definition,
      stats: loaded.stats,
      fileSize: loaded.fileSize,
      readMs: loaded.readMs,
      available: true,
    },
  })
}))

app.get('/api/datasets/:id/rows', wrap((req, res) => {
  res.json(queryRows(req.params.id, {
    page: req.query.page,
    pageSize: req.query.pageSize,
    search: req.query.search,
    label: req.query.label,
    sort: req.query.sort,
    dir: req.query.dir,
  }))
}))

app.get('/api/datasets/:id/export', wrap((req, res) => {
  const id = req.params.id
  const definition = DATASETS.find((item) => item.id === id)
  if (!definition) return res.status(404).json({ error: 'Dataset não encontrado' })
  const csv = exportCsv(id, { search: req.query.search, label: req.query.label })
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${definition.id}-filtrado.csv"`)
  res.send('\uFEFF' + csv)
}))

app.get('/api/notebooks', wrap((req, res) => {
  res.json({ notebooks: loadNotebooks() })
}))

app.get('/api/notebooks/:id', wrap((req, res) => {
  res.json({ notebook: loadNotebook(req.params.id) })
}))

app.get('/api/docs', wrap((req, res) => {
  res.json({ docs: loadDocsIndex() })
}))

app.get('/api/docs/:id', wrap((req, res) => {
  res.json({ doc: loadDoc(req.params.id) })
}))

app.get('/api/figures/:name', wrap((req, res) => {
  res.sendFile(figurePath(req.params.name))
}))

app.get('/api/artifacts', wrap((req, res) => {
  res.json({ artifacts: submissionArtifacts() })
}))

app.get('/api/downloads/sources', wrap((req, res) => {
  res.json(downloadSourcesPayload())
}))

app.get('/api/downloads', wrap((req, res) => {
  res.json({ downloads: listDownloads(), directory: downloadSourcesPayload().directory })
}))

app.post('/api/downloads', wrap(async (req, res) => {
  const { source: sourceId, limit, filename, overwrite = false } = req.body || {}
  const download = await downloadDataset({ sourceId, limit, filename, overwrite: Boolean(overwrite) })
  res.json({ ok: true, download })
}))

app.get('/api/downloads/:id/file', wrap((req, res) => {
  const filePath = downloadFile(req.params.id)
  res.download(filePath, req.params.id)
}))

app.delete('/api/downloads/:id', wrap((req, res) => {
  res.json({ ok: true, ...removeDownload(req.params.id) })
}))

app.get('/api/search', wrap((req, res) => {
  const term = String(req.query.q || '').trim().toLowerCase()
  if (!term) return res.json({ results: [] })
  const results = []
  for (const model of loadModels()) {
    const haystack = `${model.name} ${model.framework} ${model.family} ${model.description}`.toLowerCase()
    if (haystack.includes(term)) {
      results.push({ type: 'model', id: model.id, title: model.name, subtitle: `${model.framework} · ${model.family}`, href: `/modelos/${model.id}` })
    }
  }
  for (const dataset of datasetSummaries()) {
    const haystack = `${dataset.name} ${dataset.short} ${dataset.role} ${dataset.description}`.toLowerCase()
    if (haystack.includes(term)) {
      results.push({ type: 'dataset', id: dataset.id, title: dataset.short, subtitle: dataset.role, href: `/dados?dataset=${dataset.id}` })
    }
  }
  for (const notebook of loadNotebooks()) {
    const haystack = `${notebook.title} ${notebook.description} ${notebook.tags.join(' ')}`.toLowerCase()
    if (haystack.includes(term)) {
      results.push({ type: 'notebook', id: notebook.id, title: notebook.short, subtitle: notebook.tags.join(' · '), href: `/notebooks/${notebook.id}` })
    }
  }
  for (const doc of loadDocsIndex()) {
    const haystack = `${doc.name} ${doc.description}`.toLowerCase()
    if (haystack.includes(term)) {
      results.push({ type: 'doc', id: doc.id, title: doc.name, subtitle: 'Documentação', href: `/documentacao?doc=${doc.id}` })
    }
  }
  res.json({ results: results.slice(0, 20) })
}))

app.post('/api/predict', wrap(async (req, res) => {
  const { texts, models, threshold = 0.5 } = req.body || {}
  if (!Array.isArray(texts) || !texts.length) return res.status(400).json({ error: 'Indique pelo menos um texto.' })
  if (texts.length > 25) return res.status(400).json({ error: 'Máximo de 25 textos por pedido.' })
  const cleanTexts = texts.map((text) => String(text || '').slice(0, 20000)).filter((text) => text.trim())
  if (!cleanTexts.length) return res.status(400).json({ error: 'Os textos estão vazios.' })
  const allowed = loadModels().map((model) => model.id)
  const requested = Array.isArray(models) && models.length ? models.filter((id) => allowed.includes(id)) : allowed
  if (!requested.length) return res.status(400).json({ error: 'Nenhum modelo válido seleccionado.' })
  const payload = await requestInference({ texts: cleanTexts, models: requested })
  const limit = Math.min(Math.max(Number(threshold) || 0.5, 0.01), 0.99)
  const results = {}
  for (const [id, result] of Object.entries(payload.results)) {
    if (result.error) {
      results[id] = result
      continue
    }
    results[id] = {
      probabilities: result.probabilities,
      labels: result.probabilities.map((value) => (value >= limit ? 'ai' : 'human')),
      explanations: result.explanations,
    }
  }
  res.json({
    ok: true,
    count: cleanTexts.length,
    threshold: limit,
    elapsedMs: payload.elapsed_ms,
    results,
  })
}))

app.post('/api/evaluate', wrap(async (req, res) => {
  const { dataset: datasetId, model: modelId, limit } = req.body || {}
  const loaded = loadDataset(datasetId)
  if (!loaded.stats.hasLabels) return res.status(400).json({ error: 'O dataset não tem rótulos para avaliação.' })
  const allowed = loadModels().map((model) => model.id)
  if (!allowed.includes(modelId)) return res.status(400).json({ error: 'Modelo inválido.' })
  const labeled = loaded.rows.filter((row) => row.label)
  const requested = Number(limit)
  const rows =
    Number.isFinite(requested) && requested > 0
      ? labeled.slice(0, Math.floor(requested))
      : labeled
  const payload = await requestInference({ texts: rows.map((row) => row.text), models: [modelId] })
  const probabilities = payload.results[modelId]?.probabilities
  if (!probabilities) {
    const error = payload.results[modelId]?.error || 'O modelo não devolveu previsões.'
    return res.status(500).json({ error })
  }
  const evaluation = evaluatePredictions(rows.map((row) => row.label), probabilities)
  res.json({
    ok: true,
    dataset: { id: datasetId, name: loaded.definition.name, total: loaded.stats.total, evaluated: rows.length },
    model: modelId,
    elapsedMs: payload.elapsed_ms,
    metrics: evaluation.metrics,
    rows: evaluation.rows.map((row, index) => ({
      id: rows[index].id,
      ...row,
      text: rows[index].text.slice(0, 400),
    })),
  })
}))

app.post('/api/classify-dataset', wrap(async (req, res) => {
  const { dataset: datasetId, model: modelId, limit, offset = 0 } = req.body || {}
  const loaded = loadDataset(datasetId)
  const allowed = loadModels().map((model) => model.id)
  if (!allowed.includes(modelId)) return res.status(400).json({ error: 'Modelo inválido.' })
  const start = Math.max(Number(offset) || 0, 0)
  const requested = Number(limit)
  const rows =
    Number.isFinite(requested) && requested > 0
      ? loaded.rows.slice(start, start + Math.floor(requested))
      : loaded.rows.slice(start)
  if (!rows.length) return res.status(400).json({ error: 'O dataset não tem textos para classificar.' })
  const payload = await requestInference({ texts: rows.map((row) => row.text), models: [modelId] })
  const probabilities = payload.results[modelId]?.probabilities || []
  res.json({
    ok: true,
    dataset: { id: datasetId, name: loaded.definition.name },
    model: modelId,
    elapsedMs: payload.elapsed_ms,
    rows: rows.map((row, index) => ({
      id: row.id,
      label: row.label,
      predicted: probabilities[index] >= 0.5 ? 'ai' : 'human',
      probability: probabilities[index],
      length: row.length,
      text: row.text.slice(0, 300),
    })),
  })
}))

app.post('/api/parse-dataset', wrap((req, res) => {
  const { filename = 'dataset.csv', content = '' } = req.body || {}
  if (typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'Carregue um ficheiro com textos.' })
  }
  if (content.length > 12_000_000) {
    return res.status(413).json({ error: 'O ficheiro excede o limite de 12 MB.' })
  }
  let parsed
  try {
    parsed = parseUploadedDataset({ filename, content })
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
  res.json({
    ok: true,
    dataset: { id: 'upload', name: String(filename) },
    format: parsed.format,
    stats: parsed.stats,
    sample: parsed.rows.slice(0, 5).map((row) => ({
      id: row.id,
      label: row.label,
      length: row.length,
      text: row.text.slice(0, 240),
    })),
  })
}))

app.post('/api/classify-upload', wrap(async (req, res) => {
  const { filename = 'dataset.csv', content = '', model: modelId, limit, offset = 0 } = req.body || {}
  if (typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'Carregue um ficheiro com textos.' })
  }
  if (content.length > 12_000_000) {
    return res.status(413).json({ error: 'O ficheiro excede o limite de 12 MB.' })
  }
  const allowed = loadModels().map((model) => model.id)
  if (!allowed.includes(modelId)) return res.status(400).json({ error: 'Modelo inválido.' })
  let parsed
  try {
    parsed = parseUploadedDataset({ filename, content })
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
  const start = Math.max(Number(offset) || 0, 0)
  const requested = Number(limit)
  const rows =
    Number.isFinite(requested) && requested > 0
      ? parsed.rows.slice(start, start + Math.floor(requested))
      : parsed.rows.slice(start)
  if (!rows.length) return res.status(400).json({ error: 'O ficheiro não tem linhas suficientes.' })
  const payload = await requestInference({ texts: rows.map((row) => row.text), models: [modelId] })
  const probabilities = payload.results[modelId]?.probabilities || []
  if (!probabilities.length) {
    const error = payload.results[modelId]?.error || 'O modelo não devolveu previsões.'
    return res.status(500).json({ error })
  }
  res.json({
    ok: true,
    dataset: { id: 'upload', name: String(filename) },
    model: modelId,
    elapsedMs: payload.elapsed_ms,
    stats: parsed.stats,
    rows: rows.map((row, index) => ({
      id: row.id,
      label: row.label,
      predicted: probabilities[index] >= 0.5 ? 'ai' : 'human',
      probability: probabilities[index],
      length: row.length,
      text: row.text.slice(0, 300),
    })),
  })
}))

app.post('/api/unify-preview', (req, res) => {
  try {
    const { datasets: ids = [], balance = true } = req.body || {}
    res.json({ ok: true, ...unifyPreview({ ids, balance }) })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

const dist = path.join(WEB_DIR, 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h', index: false }))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next()
    res.sendFile(path.join(dist, 'index.html'))
  })
}

app.use((req, res) => {
  res.status(404).json({ error: `Rota não encontrada: ${req.path}` })
})

const server = app.listen(PORT, () => {
  console.log(`\n  DetectAI Lab · API em http://localhost:${PORT}`)
  console.log(`  Projecto lido de: ${projectInfo().projectDir}`)
  console.log(`  Frontend de desenvolvimento: npm run dev\n`)
})

function shutdown() {
  stopInference()
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 2000).unref()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

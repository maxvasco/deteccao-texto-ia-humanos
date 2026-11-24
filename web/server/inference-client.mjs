import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import { PROJECT_DIR } from './project-data.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const WORKER = path.join(__dirname, 'inference_worker.py')

function resolvePython() {
  if (process.env.PYTHON) return process.env.PYTHON
  const venv = path.join(
    PROJECT_DIR,
    '.venv',
    process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
  )
  if (existsSync(venv)) return venv
  return process.platform === 'win32' ? 'python' : 'python3'
}

let child = null
let sequence = 0
let ready = false
let starting = null
let lastError = null
let models = []
let loadMs = null
let startedAt = null
const pending = new Map()
const stderrLines = []

function rejectPending(error) {
  for (const [, entry] of pending) {
    clearTimeout(entry.timer)
    entry.reject(error)
  }
  pending.clear()
}

function spawnWorker() {
  if (ready && child) return Promise.resolve()
  if (starting) return starting
  ready = false
  lastError = null
  let startupTimer = null
  starting = new Promise((resolve, reject) => {
    const python = resolvePython()
    try {
      child = spawn(python, ['-u', WORKER], {
        cwd: PROJECT_DIR,
        env: {
          ...process.env,
          PROJECT_DIR,
          PYTHONIOENCODING: 'utf-8',
          PYTHONDONTWRITEBYTECODE: '1',
          PYTHONUTF8: '1',
        },
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      })
    } catch (error) {
      child = null
      starting = null
      reject(error)
      return
    }

    startedAt = new Date().toISOString()
    const stdout = readline.createInterface({ input: child.stdout })
    stdout.on('line', (line) => {
      let payload
      try {
        payload = JSON.parse(line)
      } catch {
        return
      }
      if (payload.ready !== undefined) {
        if (payload.ready) {
          ready = true
          models = payload.models || []
          loadMs = payload.load_ms ?? null
          starting = null
          resolve()
        } else {
          lastError = payload.error || 'Falha ao carregar os modelos'
          starting = null
          reject(new Error(lastError))
        }
        return
      }
      const entry = pending.get(payload.id)
      if (!entry) return
      pending.delete(payload.id)
      clearTimeout(entry.timer)
      if (payload.ok) entry.resolve(payload)
      else entry.reject(new Error(payload.error || 'Erro de inferência'))
    })

    child.stderr.on('data', (chunk) => {
      const text = chunk.toString('utf8').trim()
      if (!text) return
      stderrLines.push(text)
      while (stderrLines.length > 30) stderrLines.shift()
      if (process.env.INFERENCE_DEBUG) console.error('[inference]', text)
    })

    child.on('error', (error) => {
      lastError = error.message
      ready = false
      starting = null
      reject(error)
      rejectPending(error)
    })

    child.on('exit', (code, signal) => {
      const error = new Error(
        `Processo de inferência terminou (código ${code ?? 'nulo'}${signal ? `, sinal ${signal}` : ''}).`,
      )
      lastError = error.message
      ready = false
      starting = null
      child = null
      rejectPending(error)
    })

    startupTimer = setTimeout(() => {
      if (ready) return
      lastError = 'Os modelos demoraram mais de 180 s a carregar.'
      starting = null
      if (child) {
        child.kill()
        child = null
      }
      reject(new Error(lastError))
    }, 180_000)
  })
  // The timer only guards startup; it is cleared once ready resolves.
  starting.finally(() => clearTimeout(startupTimer)).catch(() => {})
  return starting
}

const INFERENCE_CHUNK_SIZE = 500

function sendInference({ texts, models: requested, timeoutMs }) {
  const id = `req-${++sequence}-${Date.now()}`
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      reject(new Error('O pedido de inferência excedeu o tempo limite.'))
    }, timeoutMs)
    pending.set(id, { resolve, reject, timer })
    const payload = JSON.stringify({ id, texts, models: requested })
    child.stdin.write(payload + '\n', (error) => {
      if (!error) return
      pending.delete(id)
      clearTimeout(timer)
      reject(error)
    })
  })
}

export async function requestInference({ texts, models: requested, timeoutMs = 120_000 }) {
  await spawnWorker()
  if (!child || !ready) throw new Error(lastError || 'Serviço de inferência indisponível')
  const modelIds = requested?.length ? requested : models
  if (texts.length <= INFERENCE_CHUNK_SIZE) {
    return sendInference({ texts, models: modelIds, timeoutMs })
  }

  const started = Date.now()
  const results = {}
  const errors = new Map()
  for (let index = 0; index < texts.length; index += INFERENCE_CHUNK_SIZE) {
    const chunk = texts.slice(index, index + INFERENCE_CHUNK_SIZE)
    const payload = await sendInference({ texts: chunk, models: modelIds, timeoutMs })
    for (const modelId of modelIds) {
      const result = payload.results?.[modelId]
      if (!result) throw new Error(`O modelo ${modelId} não devolveu previsões.`)
      if (result.error) {
        errors.set(modelId, result.error)
        continue
      }
      const merged = results[modelId] || { probabilities: [], labels: [], explanations: null }
      merged.probabilities.push(...(result.probabilities || []))
      merged.labels.push(...(result.labels || []))
      if (!merged.explanations && result.explanations) merged.explanations = result.explanations
      results[modelId] = merged
    }
  }
  for (const [modelId, error] of errors) results[modelId] = { error }
  for (const modelId of modelIds) {
    const result = results[modelId]
    if (result && !result.error && result.probabilities.length !== texts.length) {
      throw new Error(`O modelo ${modelId} devolveu ${result.probabilities.length} previsões para ${texts.length} textos.`)
    }
  }
  return {
    ok: true,
    models: modelIds,
    count: texts.length,
    results,
    elapsed_ms: Date.now() - started,
  }
}

export function inferenceStatus() {
  return {
    running: Boolean(child),
    ready,
    models,
    loadMs,
    startedAt,
    error: lastError,
    python: resolvePython(),
    stderr: stderrLines.slice(-5),
  }
}

export function stopInference() {
  if (child) {
    child.kill()
    child = null
  }
  ready = false
  rejectPending(new Error('Serviço de inferência encerrado'))
}

export { PROJECT_DIR }

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Braces,
  Check,
  ChevronDown,
  Database,
  FileText,
  FlaskConical,
  Layers,
  RefreshCw,
  ScanText,
  Sparkles,
  Split,
  Target,
  UploadCloud,
  Wand2,
  X,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatBytes, formatNumber, formatPercent } from '../lib/format'
import { MODEL_NAMES } from '../lib/constants'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingBlock,
  PageHeader,
  Spinner,
} from '../components/ui'
import { ProbabilityBars } from '../components/charts'
import type { DataRow, Explanation, ModelPrediction, ModelSummary, ParsedDatasetResponse } from '../lib/types'

type Mode = 'text' | 'dataset'

const THRESHOLD_MIN = 0.05
const THRESHOLD_MAX = 0.95

function Words({ text }: { text: string }) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  return (
    <span className="text-xs muted">
      {formatNumber(text.length)} caracteres · {formatNumber(words)} palavras
    </span>
  )
}

export function Classifier() {
  const [params] = useSearchParams()
  const initialModel = params.get('modelo')
  const initialText = params.get('texto') || ''
  const initialDataset = params.get('dataset') || ''
  const initialMode: Mode = params.get('modo') === 'dataset' || initialDataset ? 'dataset' : 'text'
  const { data: modelsData, error: modelsError, loading: modelsLoading, reload: reloadModels } = useAsync(
    () => api.models(),
    [],
  )
  const { data: datasetsData } = useAsync(() => api.datasets(), [])

  const [mode, setMode] = useState<Mode>(initialMode)
  const [text, setText] = useState(initialText)
  const [selected, setSelected] = useState<string[]>(initialModel ? [initialModel] : [])
  const [threshold, setThreshold] = useState(0.5)
  const [predicting, setPredicting] = useState(false)
  const [result, setResult] = useState<{ models: Record<string, ModelPrediction>; elapsed: number; threshold: number } | null>(null)
  const [predictError, setPredictError] = useState<string | null>(null)
  const [explainId, setExplainId] = useState('numpy_logistic')

  const [datasetSamples, setDatasetSamples] = useState<{ human: DataRow | null; ai: DataRow | null }>({ human: null, ai: null })
  const [sampleNonce, setSampleNonce] = useState(0)
  const [samplesLoading, setSamplesLoading] = useState(false)

  const [datasetMode, setDatasetMode] = useState(initialDataset || 'dataset2_validacao')
  const [datasetModel, setDatasetModel] = useState('torch_transformer')
  const [datasetCount, setDatasetCount] = useState('')
  const [classifying, setClassifying] = useState(false)
  const [classified, setClassified] = useState<Awaited<ReturnType<typeof api.classifyDataset>> | null>(null)
  const [classifyError, setClassifyError] = useState<string | null>(null)

  const fileInput = useRef<HTMLInputElement>(null)
  const [uploadFile, setUploadFile] = useState<{ name: string; size: number; content: string } | null>(null)
  const [uploadPreview, setUploadPreview] = useState<ParsedDatasetResponse | null>(null)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)

  const models: ModelSummary[] = modelsData?.models || []
  const selectedModels = models.filter((model) => selected.includes(model.id))

  useEffect(() => {
    if (!modelsData) return
    if (initialModel) {
      const exists = modelsData.models.some((model) => model.id === initialModel)
      if (exists) {
        setSelected([initialModel])
        return
      }
    }
    setSelected((value) => (value.length ? value : modelsData.models.map((model) => model.id)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelsData])

  useEffect(() => {
    let active = true
    setSamplesLoading(true)
    const page = () => 1 + Math.floor(Math.random() * 30)
    Promise.all([
      api.rows('dataset2_validacao', { label: 'human', page: page(), pageSize: 1, sort: 'index' }),
      api.rows('dataset2_validacao', { label: 'ai', page: page(), pageSize: 1, sort: 'index' }),
    ])
      .then(([human, ai]) => {
        if (!active) return
        setDatasetSamples({ human: human.rows[0] || null, ai: ai.rows[0] || null })
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSamplesLoading(false)
      })
    return () => {
      active = false
    }
  }, [sampleNonce])

  useEffect(() => {
    if (initialText) setText(initialText)
  }, [initialText])

  useEffect(() => {
    if (!datasetsData || datasetMode === '__upload') return
    if (!datasetsData.datasets.some((item) => item.id === datasetMode)) {
      setDatasetMode('dataset2_validacao')
    }
  }, [datasetsData, datasetMode])

  const explanation = useMemo<Explanation | null>(() => {
    if (!result) return null
    const prediction = result.models[explainId]
    return prediction?.explanations?.[0] || null
  }, [result, explainId])

  const numpySelected = selectedModels.filter((model) => model.framework === 'NumPy')

  const entries = useMemo(() => {
    if (!result) return []
    return selectedModels
      .map((model) => {
        const prediction = result.models[model.id]
        if (!prediction || prediction.error) {
          return { id: model.id, name: model.name, short: model.short, tone: model.tone, value: null, error: prediction?.error }
        }
        return {
          id: model.id,
          name: model.name,
          short: model.short,
          tone: model.tone,
          value: prediction.probabilities[0] ?? null,
        }
      })
      .sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
  }, [result, selectedModels])

  const consensus = useMemo(() => {
    if (!result) return null
    const valid = entries.filter((entry) => entry.value != null)
    if (!valid.length) return null
    const ai = valid.filter((entry) => (entry.value ?? 0) >= (result.threshold ?? threshold)).length
    const average = valid.reduce((sum, entry) => sum + (entry.value ?? 0), 0) / valid.length
    return { ai, human: valid.length - ai, total: valid.length, average }
  }, [entries, result, threshold])

  const datasetAccuracy = useMemo(() => {
    if (!classified) return null
    const labeled = classified.rows.filter((row) => row.label)
    if (!labeled.length) return null
    const correct = labeled.filter((row) => row.predicted === row.label).length
    return { correct, total: labeled.length }
  }, [classified])

  function toggleModel(id: string) {
    setSelected((value) => (value.includes(id) ? value.filter((item) => item !== id) : [...value, id]))
  }

  async function run() {
    if (!text.trim() || !selected.length) return
    setPredicting(true)
    setPredictError(null)
    try {
      const payload = await api.predict({ texts: [text], models: selected, threshold })
      setResult({ models: payload.results, elapsed: payload.elapsedMs, threshold: payload.threshold })
      if (!selected.includes(explainId)) {
        setExplainId(selectedModels.find((model) => model.framework === 'NumPy')?.id || selected[0])
      }
    } catch (reason) {
      setPredictError(reason instanceof Error ? reason.message : 'Falha na previsão.')
      setResult(null)
    } finally {
      setPredicting(false)
    }
  }

  async function loadUpload(file: File) {
    setUploadError(null)
    setClassifyError(null)
    setClassified(null)
    setUploadPreview(null)
    if (file.size > 12 * 1024 * 1024) {
      setUploadError('O ficheiro excede o limite de 12 MB.')
      setUploadFile(null)
      return
    }
    try {
      const content = await file.text()
      setUploadFile({ name: file.name, size: file.size, content })
      setUploadLoading(true)
      const parsed = await api.parseDataset({ filename: file.name, content })
      setUploadPreview(parsed)
    } catch (reason) {
      setUploadFile(null)
      setUploadError(reason instanceof Error ? reason.message : 'Não foi possível ler o ficheiro.')
    } finally {
      setUploadLoading(false)
    }
  }

  function clearUpload() {
    setUploadFile(null)
    setUploadPreview(null)
    setUploadError(null)
    setClassified(null)
    if (fileInput.current) fileInput.current.value = ''
  }

  function changeDatasetMode(value: string) {
    setDatasetMode(value)
    setClassified(null)
    setClassifyError(null)
  }

  function readDatasetLimit(): number | undefined | null {
    if (!datasetCount.trim()) return undefined
    const value = Number(datasetCount)
    if (!Number.isFinite(value) || value < 1) return null
    return Math.floor(value)
  }

  async function runDataset() {
    setClassifying(true)
    setClassifyError(null)
    try {
      const limit = readDatasetLimit()
      if (limit === null) {
        setClassifyError('Indique um número positivo ou deixe o campo vazio para classificar todos os textos.')
        return
      }
      if (datasetMode === '__upload') {
        if (!uploadFile) {
          setClassifyError('Escolha um ficheiro CSV, JSONL ou TXT antes de classificar.')
          return
        }
        const payload = await api.classifyUpload({
          filename: uploadFile.name,
          content: uploadFile.content,
          model: datasetModel,
          limit,
        })
        setClassified(payload)
        return
      }
      const payload = await api.classifyDataset({ dataset: datasetMode, model: datasetModel, limit })
      setClassified(payload)
    } catch (reason) {
      setClassifyError(reason instanceof Error ? reason.message : 'Falha ao classificar o dataset.')
      setClassified(null)
    } finally {
      setClassifying(false)
    }
  }

  function useSample(sample: DataRow | null) {
    if (!sample) return
    setText(sample.text.slice(0, 4000))
    setResult(null)
    setPredictError(null)
  }

  function handleKey(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      run()
    }
  }

  if (modelsLoading) {
    return (
      <div>
        <PageHeader eyebrow="Laboratório" title="Classificador interactivo" lead="A carregar os modelos…" />
        <LoadingBlock rows={6} />
      </div>
    )
  }

  if (modelsError) {
    return <ErrorState message={modelsError} onRetry={reloadModels} />
  }

  return (
    <div>
      <PageHeader
        eyebrow="Laboratório"
        title="Desafie os cinco modelos"
        lead={
          <>
            Escreva ou cole um texto e veja a probabilidade atribuída por cada modelo real do projecto. A inferência
            corre num processo Python isolado que lê os artefactos de <code className="mono" style={{ fontSize: 12 }}>trabalho/models</code>.
          </>
        }
        actions={
          <div className="segmented">
            <button type="button" className={mode === 'text' ? 'active' : ''} onClick={() => setMode('text')}>
              Texto livre
            </button>
            <button type="button" className={mode === 'dataset' ? 'active' : ''} onClick={() => setMode('dataset')}>
              Sobre um dataset
            </button>
          </div>
        }
      />

      {mode === 'text' ? (
        <div className="classify-layout">
          <div className="card classify-input-card">
            <div className="card-head">
              <div>
                <div className="card-title">Texto a analisar</div>
                <div className="card-sub">O mesmo texto é enviado a todos os modelos seleccionados.</div>
              </div>
              <Badge variant="neutral"><ScanText style={{ width: 12 }} /> Texto único</Badge>
            </div>
            <div className="card-body stack stack-4">
              <div className="field">
                <div className="field-label">
                  <span>Conteúdo</span>
                  <Words text={text} />
                </div>
                <textarea
                  className="textarea"
                  style={{ minHeight: 220 }}
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value)
                    if (result) setResult(null)
                  }}
                  onKeyDown={handleKey}
                  placeholder="Cole aqui um texto em português ou inglês. Experimente um parágrafo de um trabalho, uma resposta de chat ou um abstract científico…"
                  aria-label="Texto a classificar"
                />
                <div className="spread" style={{ marginTop: 2, flexWrap: 'wrap', gap: 8 }}>
                  <div className="sample-btns">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={samplesLoading || !datasetSamples.human}
                      onClick={() => useSample(datasetSamples.human)}
                    >
                      <Sparkles /> Exemplo humano
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={samplesLoading || !datasetSamples.ai}
                      onClick={() => useSample(datasetSamples.ai)}
                    >
                      <Wand2 /> Exemplo IA
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm btn-icon"
                      onClick={() => setSampleNonce((value) => value + 1)}
                      title="Carregar outros exemplos"
                      aria-label="Carregar outros exemplos"
                    >
                      {samplesLoading ? <Spinner /> : <RefreshCw />}
                    </button>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setText(''); setResult(null) }}>
                    Limpar
                  </button>
                </div>
              </div>

              <div className="field">
                <div className="field-label">
                  <span>Modelos</span>
                  <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 600 }}>
                    {selected.length} de {models.length}
                  </span>
                </div>
                <div className="model-picker">
                  {models.map((model) => (
                    <button
                      key={model.id}
                      type="button"
                      className={`model-pick${selected.includes(model.id) ? ' on' : ''}`}
                      data-tone={model.tone}
                      onClick={() => toggleModel(model.id)}
                      aria-pressed={selected.includes(model.id)}
                    >
                      <i />
                      {model.short}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <div className="field-label">
                  <span>Limiar de decisão</span>
                  <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 600 }}>
                    p ≥ {threshold.toFixed(2)} → IA
                  </span>
                </div>
                <div className="threshold-row">
                  <input
                    className="range"
                    type="range"
                    min={THRESHOLD_MIN}
                    max={THRESHOLD_MAX}
                    step={0.01}
                    value={threshold}
                    onChange={(event) => setThreshold(Number(event.target.value))}
                    aria-label="Limiar de decisão"
                  />
                  <input
                    className="input input-sm"
                    type="number"
                    min={THRESHOLD_MIN}
                    max={THRESHOLD_MAX}
                    step={0.01}
                    value={threshold}
                    aria-label="Valor do limiar de decisão"
                    onChange={(event) => {
                      const value = Number(event.target.value)
                      if (Number.isFinite(value)) setThreshold(Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, value)))
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={run}
                disabled={predicting || !text.trim() || !selected.length}
                style={{ width: '100%' }}
              >
                {predicting ? <Spinner /> : <FlaskConical />}
                {predicting ? 'A interrogar os modelos…' : 'Classificar texto'}
              </button>

              {predicting ? (
                <div className="loading-inline">
                  <Spinner /> A primeira previsão carrega os cinco modelos em Python. Pode demorar alguns segundos.
                </div>
              ) : (
                <div className="text-xs muted" style={{ textAlign: 'center' }}>
                  <span className="kbd">Ctrl</span> + <span className="kbd">↵</span> para executar · máximo 20 000 caracteres
                </div>
              )}

              {predictError ? (
                <div className="alert alert-danger">
                  <AlertCircle />
                  <div>
                    <b>Não foi possível obter previsões.</b>
                    <div style={{ marginTop: 3 }}>{predictError}</div>
                    <div className="text-xs" style={{ marginTop: 5 }}>
                      Confirme que o Python e as dependências do projecto estão disponíveis no ambiente.
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="stack stack-4">
            {!result && !predicting ? (
              <div className="card">
                <EmptyState
                  title="Aguardando um texto"
                  description="Escreva algo ou use um dos exemplos reais do dataset de validação. Os resultados aparecem aqui com probabilidades, consenso e explicações por token."
                  icon={<Braces />}
                  action={
                    <button type="button" className="btn btn-outline btn-sm" disabled={!datasetSamples.human} onClick={() => useSample(datasetSamples.human)}>
                      <Sparkles /> Começar com um exemplo
                    </button>
                  }
                />
                <div className="card-foot">
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <span className="tag">Regressão logística</span>
                    <span className="tag">DNN NumPy</span>
                    <span className="tag">BoW + MLP</span>
                    <span className="tag">BiLSTM</span>
                    <span className="tag">Transformer</span>
                  </div>
                </div>
              </div>
            ) : null}

            {predicting ? (
              <div className="card">
                <LoadingBlock rows={5} />
                <div className="card-body text-xs muted" style={{ paddingTop: 0 }}>
                  A carregar artefactos e a calcular probabilidades…
                </div>
              </div>
            ) : null}

            {result && consensus ? (
              <div className="stack stack-4 result-enter">
                <div className="card card-body">
                  <div className="spread" style={{ marginBottom: 16 }}>
                    <div>
                      <div className="eyebrow">Consenso dos modelos</div>
                      <div className="card-title" style={{ marginTop: 3 }}>
                        {consensus.ai > consensus.human
                          ? 'Maioria aponta para IA'
                          : consensus.human > consensus.ai
                            ? 'Maioria aponta para humano'
                            : 'Empate técnico'}
                      </div>
                    </div>
                    <Badge variant="neutral">{formatNumber(result.elapsed)} ms</Badge>
                  </div>

                  <div className="verdict">
                    <div
                      className="v-dial"
                      data-tone={consensus.average >= result.threshold ? 'rose' : 'emerald'}
                      style={{ '--p': Math.round(consensus.average * 100) } as CSSProperties}
                    >
                      <b>{formatPercent(consensus.average, 1)}</b>
                      <span>média IA</span>
                    </div>
                    <div>
                      <h3>
                        {consensus.average >= result.threshold ? 'Provável texto de IA' : 'Provável texto humano'}
                      </h3>
                      <p>
                        {consensus.ai} modelo{consensus.ai === 1 ? '' : 's'} acima do limiar e {consensus.human} abaixo,
                        num total de {consensus.total}. Limiar aplicado: {result.threshold.toFixed(2)}.
                      </p>
                      <div className="row" style={{ gap: 7, marginTop: 9, flexWrap: 'wrap' }}>
                        <Badge variant="ai">{consensus.ai} IA</Badge>
                        <Badge variant="human">{consensus.human} humano</Badge>
                        <span className="text-xs muted">Probabilidades não calibradas entre modelos</span>
                      </div>
                    </div>
                  </div>

                  <div className="divider" />

                  <ProbabilityBars entries={entries} threshold={result.threshold} />
                </div>

                <div className="card">
                  <div className="card-head">
                    <div>
                      <div className="card-title">Leitura por modelo</div>
                      <div className="card-sub">Confiança = distância à fronteira de 0,5</div>
                    </div>
                    <Target style={{ width: 17, color: 'var(--muted)' }} />
                  </div>
                  <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
                    <table className="data">
                      <thead>
                        <tr>
                          <th>Modelo</th>
                          <th>Decisão</th>
                          <th style={{ textAlign: 'right' }}>Prob. IA</th>
                          <th style={{ textAlign: 'right' }}>Confiança</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entries.map((entry) => (
                          <tr key={entry.id}>
                            <td>
                              <div className="row" style={{ gap: 7 }}>
                                <i style={{ width: 7, height: 7, borderRadius: 999, background: `var(--c-${entry.tone})` }} />
                                <span className="strong">{entry.name}</span>
                              </div>
                            </td>
                            <td>
                              {entry.error ? (
                                <Badge variant="amber">Erro</Badge>
                              ) : (entry.value ?? 0) >= result.threshold ? (
                                <Badge variant="ai">IA</Badge>
                              ) : (
                                <Badge variant="human">Humano</Badge>
                              )}
                            </td>
                            <td className="num">{entry.value == null ? '—' : entry.value.toFixed(4)}</td>
                            <td className="num">{entry.value == null ? '—' : formatPercent(Math.max(entry.value, 1 - entry.value), 1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <div className="card-head">
                    <div>
                      <div className="card-title">Porque decidiu assim?</div>
                      <div className="card-sub">Contribuição dos tokens TF-IDF nos modelos NumPy.</div>
                    </div>
                    <Badge variant="neutral"><Sparkles /> Explicação</Badge>
                  </div>
                  <div className="card-body">
                    {numpySelected.length ? (
                      <>
                        <div className="row" style={{ gap: 7, marginBottom: 14, flexWrap: 'wrap' }}>
                          {numpySelected.map((model) => (
                            <button
                              key={model.id}
                              type="button"
                              className={`chip${explainId === model.id ? ' active' : ''}`}
                              data-tone={model.tone}
                              onClick={() => setExplainId(model.id)}
                            >
                              <span className="chip-dot" /> {model.short}
                            </button>
                          ))}
                        </div>
                        {explanation && (explanation.positive.length || explanation.negative.length) ? (
                          <>
                            <div className="contrib-cols">
                              <div>
                                <div className="eyebrow" style={{ color: 'var(--danger)', marginBottom: 8 }}>
                                  Empurram para IA
                                </div>
                                {explanation.positive.map((token) => (
                                  <div className="contrib" key={`p-${token.token}`}>
                                    <span className="token" title={token.token}>{token.token}</span>
                                    <div className="bar-track">
                                      <div
                                        className="bar pos"
                                        style={{ width: `${Math.min(100, (Math.abs(token.value) / Math.max(...explanation.positive.map((item) => Math.abs(item.value)), 0.0001)) * 100)}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                                {!explanation.positive.length ? <span className="text-xs muted">Sem contribuições positivas.</span> : null}
                              </div>
                              <div>
                                <div className="eyebrow" style={{ color: 'var(--success)', marginBottom: 8 }}>
                                  Empurram para humano
                                </div>
                                {explanation.negative.map((token) => (
                                  <div className="contrib" key={`n-${token.token}`}>
                                    <span className="token" title={token.token}>{token.token}</span>
                                    <div className="bar-track">
                                      <div
                                        className="bar neg"
                                        style={{ width: `${Math.min(100, (Math.abs(token.value) / Math.max(...explanation.negative.map((item) => Math.abs(item.value)), 0.0001)) * 100)}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                                {!explanation.negative.length ? <span className="text-xs muted">Sem contribuições negativas.</span> : null}
                              </div>
                            </div>
                            <div className="text-xs muted" style={{ marginTop: 14 }}>
                              {formatNumber(explanation.considered)} tokens do vocabulário contribuíram para esta decisão.
                              Apenas os modelos NumPy expõem atribuições lineares por token.
                            </div>
                          </>
                        ) : (
                          <div className="empty text-sm" style={{ padding: 22 }}>
                            <span>Este texto não activou tokens do vocabulário TF-IDF.</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="alert">
                        <AlertCircle />
                        <div>
                          As explicações por token só existem para a Regressão Logística e a DNN NumPy. Active um destes
                          modelos para ver a contribuição de cada palavra.
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="panel">
                  <div className="spread" style={{ flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <b style={{ fontSize: 12.5 }}>Quer ver este texto em todos os modelos?</b>
                      <div className="text-xs muted">A lista inclui {selected.length} modelos.</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSelected(models.map((model) => model.id))}
                    >
                      <Layers /> Seleccionar todos
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="stack stack-4">
          <div className="card">
            <div className="card-head">
              <div>
                <div className="card-title">Classificar um dataset ou ficheiro</div>
                <div className="card-sub">
                  Use um dataset do projecto ou carregue um CSV/JSONL/TXT. A inferência usa os textos originais e,
                  quando existem rótulos, a exactidão é calculada automaticamente.
                </div>
              </div>
              <Badge variant="neutral"><Database style={{ width: 12 }} /> Lote</Badge>
            </div>
            <div className="card-body">
              <div className="grid grid-4" style={{ alignItems: 'end', gap: 12 }}>
                <div className="field">
                  <label className="field-label" htmlFor="dataset-select">Dataset</label>
                  <select
                    id="dataset-select"
                    className="select"
                    value={datasetMode}
                    onChange={(event) => changeDatasetMode(event.target.value)}
                  >
                    {(datasetsData?.datasets || []).map((item) => (
                      <option key={item.id} value={item.id}>{item.short} · {item.stats?.total ?? 0}</option>
                    ))}
                    <option value="__upload">Carregar novo ficheiro…</option>
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="model-select">Modelo</label>
                  <select
                    id="model-select"
                    className="select"
                    value={datasetModel}
                    onChange={(event) => setDatasetModel(event.target.value)}
                  >
                    {models.map((model) => (
                      <option key={model.id} value={model.id}>{model.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="count-input">Textos</label>
                  <input
                    id="count-input"
                    className="input"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    placeholder="Todos"
                    value={datasetCount}
                    onChange={(event) => setDatasetCount(event.target.value)}
                    title="Deixe vazio para classificar todos os textos"
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={runDataset}
                  disabled={classifying || (datasetMode === '__upload' && (!uploadFile || uploadLoading))}
                >
                  {classifying ? <Spinner /> : datasetMode === '__upload' ? <UploadCloud /> : <FlaskConical />}
                  {classifying ? 'A classificar…' : datasetMode === '__upload' ? 'Classificar ficheiro' : 'Classificar dataset'}
                </button>
              </div>

              <div className="text-xs muted" style={{ marginTop: 9 }}>
                Escolha um dataset do projecto ou carregue um CSV/JSONL/TXT com uma coluna <code className="mono">text</code>.
                Indique a quantidade de textos ou deixe o campo vazio para usar todos. Se existir uma coluna <code className="mono">label</code>, a exactidão é calculada automaticamente.
              </div>

              {datasetMode === '__upload' ? (
                <div style={{ marginTop: 12 }}>
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt,text/csv,application/json,text/plain"
                    style={{ display: 'none' }}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) loadUpload(file)
                    }}
                  />
                  <div
                    className={`upload-zone${dragActive ? ' drag' : ''}${uploadFile ? ' has-file' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInput.current?.click()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        fileInput.current?.click()
                      }
                    }}
                    onDragOver={(event) => {
                      event.preventDefault()
                      setDragActive(true)
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(event) => {
                      event.preventDefault()
                      setDragActive(false)
                      const file = event.dataTransfer.files?.[0]
                      if (file) loadUpload(file)
                    }}
                  >
                    <span className="upload-icon">{uploadFile ? <FileText /> : <UploadCloud />}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b>{uploadFile ? uploadFile.name : 'Arraste um ficheiro ou clique para escolher'}</b>
                      <span>
                        {uploadFile
                          ? `${formatBytes(uploadFile.size)} · ${uploadPreview ? `${formatNumber(uploadPreview.stats.total)} linhas` : 'a validar…'}`
                          : 'CSV, TSV, JSONL ou TXT · até 12 MB · uma coluna text e, opcionalmente, label'}
                      </span>
                    </div>
                    {uploadFile ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm btn-icon"
                        title="Remover ficheiro"
                        aria-label="Remover ficheiro"
                        onClick={(event) => {
                          event.stopPropagation()
                          clearUpload()
                        }}
                      >
                        <X />
                      </button>
                    ) : null}
                  </div>

                  {uploadLoading ? (
                    <div className="loading-inline" style={{ marginTop: 10 }}><Spinner /> A ler e validar o ficheiro…</div>
                  ) : null}

                  {uploadError ? (
                    <div className="alert alert-danger" style={{ marginTop: 10 }}>
                      <AlertCircle />
                      <div>{uploadError}</div>
                    </div>
                  ) : null}

                  {uploadPreview ? (
                    <div className="panel" style={{ marginTop: 10, padding: '10px 12px' }}>
                      <div className="spread" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <b style={{ fontSize: 12 }}>{uploadPreview.dataset.name}</b>
                        <Badge variant="neutral">{uploadPreview.format.toUpperCase()}</Badge>
                      </div>
                      <div className="lab-grid" style={{ marginTop: 8 }}>
                        <div className="lab-stat"><b>{formatNumber(uploadPreview.stats.total)}</b><span>Linhas</span></div>
                        <div className="lab-stat"><b>{formatNumber(uploadPreview.stats.counts.human)}</b><span>Humanos</span></div>
                        <div className="lab-stat"><b>{formatNumber(uploadPreview.stats.counts.ai)}</b><span>IA</span></div>
                        <div className="lab-stat"><b>{formatNumber(uploadPreview.stats.counts.unlabeled)}</b><span>Sem rótulo</span></div>
                      </div>
                      <div className="stack stack-2" style={{ marginTop: 8 }}>
                        {uploadPreview.sample.slice(0, 3).map((row) => (
                          <div key={row.id} className="text-xs" style={{ padding: '4px 0', borderBottom: '1px dashed var(--line)' }}>
                            <span className="mono" style={{ fontSize: 10 }}>{row.id}</span>
                            {' · '}
                            {row.label === 'ai' ? 'IA' : row.label === 'human' ? 'Humano' : 'sem rótulo'}
                            {' · '}
                            <span style={{ color: 'var(--ink-soft)' }}>{row.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {classifyError ? (
            <div className="alert alert-danger">
              <AlertCircle />
              <div>{classifyError}</div>
            </div>
          ) : null}

          {classifying ? <div className="card"><LoadingBlock rows={6} /></div> : null}

          {classified && !classifying ? (
            <div className="stack stack-4 result-enter">
              <div className="kpi-grid">
                <div className="kpi" data-tone="teal">
                  <div className="kpi-top"><span className="kpi-icon"><Database /></span><Badge variant="neutral">{classified.dataset.name}</Badge></div>
                  <div className="kpi-value">{classified.rows.length}</div>
                  <div className="kpi-label">Textos classificados</div>
                  <div className="kpi-foot">{formatNumber(classified.elapsedMs)} ms · {MODEL_NAMES[classified.model] || classified.model}</div>
                </div>
                <div className="kpi" data-tone="rose">
                  <div className="kpi-top"><span className="kpi-icon"><Wand2 /></span><Badge variant="neutral">p ≥ 0,5</Badge></div>
                  <div className="kpi-value">{classified.rows.filter((row) => row.predicted === 'ai').length}</div>
                  <div className="kpi-label">Previstos como IA</div>
                  <div className="kpi-foot">{classified.rows.filter((row) => row.predicted === 'human').length} previstos como humanos</div>
                </div>
                <div className="kpi" data-tone="emerald">
                  <div className="kpi-top"><span className="kpi-icon"><Target /></span><Badge variant="neutral">Se rotulado</Badge></div>
                  <div className="kpi-value">
                    {datasetAccuracy ? formatPercent(datasetAccuracy.correct / datasetAccuracy.total, 1) : '—'}
                  </div>
                  <div className="kpi-label">Exactidão no dataset</div>
                  <div className="kpi-foot">
                    {datasetAccuracy ? `${datasetAccuracy.correct} de ${datasetAccuracy.total} rótulos correctos` : 'Dataset sem rótulos'}
                  </div>
                </div>
                <div className="kpi" data-tone="amber">
                  <div className="kpi-top"><span className="kpi-icon"><Split /></span><Badge variant="neutral">Distribuição</Badge></div>
                  <div className="kpi-value">
                    {formatPercent(
                      classified.rows.reduce((sum, row) => sum + row.probability, 0) / Math.max(classified.rows.length, 1),
                      1,
                    )}
                  </div>
                  <div className="kpi-label">Probabilidade média de IA</div>
                  <div className="kpi-foot">Média simples das probabilidades</div>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div>
                    <div className="card-title">{classified.dataset.id === 'upload' ? 'Resultados do ficheiro' : 'Resultados do dataset'}</div>
                    <div className="card-sub">
                      {classified.dataset.id === 'upload'
                        ? classified.stats && classified.stats.total > classified.rows.length
                          ? `${formatNumber(classified.rows.length)} de ${formatNumber(classified.stats.total)} linhas classificadas.`
                          : `${formatNumber(classified.rows.length)} linhas classificadas.`
                        : 'Clique numa linha para ler o texto completo no dataset.'}
                    </div>
                  </div>
                  {classified.dataset.id === 'upload' ? (
                    <Badge variant="neutral"><UploadCloud style={{ width: 12 }} /> Carregado</Badge>
                  ) : (
                    <Link to={`/dados?dataset=${classified.dataset.id}`} className="link">
                      Abrir grelha <ArrowRight />
                    </Link>
                  )}
                </div>
                <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
                  <table className="data">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Real</th>
                        <th>Previsto</th>
                        <th style={{ textAlign: 'right' }}>Prob. IA</th>
                        <th>Texto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classified.rows.map((row) => {
                        const correct = row.label ? row.label === row.predicted : null
                        return (
                          <tr key={`${row.id}-${row.probability}`}>
                            <td className="mono" style={{ fontSize: 11 }}>{row.id}</td>
                            <td>
                              {row.label === 'ai' ? <Badge variant="ai">IA</Badge> : row.label === 'human' ? <Badge variant="human">Humano</Badge> : <Badge variant="neutral">—</Badge>}
                            </td>
                            <td>
                              <span className="row" style={{ gap: 6 }}>
                                <Badge variant={row.predicted === 'ai' ? 'ai' : 'human'}>{row.predicted === 'ai' ? 'IA' : 'Humano'}</Badge>
                                {correct === true ? <Check style={{ width: 13, color: 'var(--success)' }} /> : null}
                                {correct === false ? <AlertCircle style={{ width: 13, color: 'var(--danger)' }} /> : null}
                              </span>
                            </td>
                            <td className="num">{row.probability.toFixed(4)}</td>
                            <td><div className="row-text">{row.text}</div></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {!classified && !classifying ? (
            <div className="card">
              <EmptyState
                title="Escolha um dataset ou carregue um ficheiro"
                description="O classificador usa a quantidade indicada no campo Textos; deixando-o vazio, usa todos os textos do dataset ou ficheiro. Em dataset2 e dataset_unificado pode comparar a previsão com o rótulo real. Também aceita CSV ou JSONL próprios."
                icon={<ChevronDown />}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

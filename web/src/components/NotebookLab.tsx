import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronRight,
  CircleDashed,
  Download,
  ExternalLink,
  FileSpreadsheet,
  GitBranch,
  GitMerge,
  Layers,
  LineChart,
  ListChecks,
  Play,
  RefreshCw,
  Rocket,
  ScanText,
  Target,
  Trash2,
  Wand2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatBytes, formatMetric, formatNumber, formatPercent, truncate } from '../lib/format'
import { Badge, CopyButton, Meter, Spinner } from './ui'
import { ConfusionMatrix, LearningCurve } from './charts'
import type { Dataset, DownloadRecord, ModelSummary, Notebook } from '../lib/types'

interface LabProps {
  notebook: Notebook
  models: ModelSummary[]
  datasets: Dataset[]
}

function LabShell({
  title,
  description,
  icon,
  children,
  badge = 'Laboratório',
}: {
  title: string
  description: string
  icon: ReactNode
  children: ReactNode
  badge?: string
}) {
  return (
    <section className="lab">
      <div className="lab-head">
        <span className="lab-icon">{icon}</span>
        <div style={{ flex: 1 }}>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <Badge variant="accent">{badge}</Badge>
      </div>
      <div className="lab-body">{children}</div>
    </section>
  )
}

function ResultTable({
  rows,
  showTruth = true,
}: {
  rows: Array<{ id: string; label?: string | null; predicted: string; probability: number; text: string }>
  showTruth?: boolean
}) {
  return (
    <div className="table-wrap" style={{ marginTop: 12 }}>
      <table className="data">
        <thead>
          <tr>
            <th>ID</th>
            {showTruth ? <th>Real</th> : null}
            <th>Previsão</th>
            <th style={{ textAlign: 'right' }}>Prob. IA</th>
            <th>Texto</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.id}-${index}`}>
              <td className="mono" style={{ fontSize: 10.5 }}>{row.id}</td>
              {showTruth ? (
                <td>
                  {row.label === 'ai' ? <Badge variant="ai">IA</Badge> : row.label === 'human' ? <Badge variant="human">Humano</Badge> : <Badge variant="neutral">—</Badge>}
                </td>
              ) : null}
              <td>
                <Badge variant={row.predicted === 'ai' ? 'ai' : 'human'}>{row.predicted === 'ai' ? 'IA' : 'Humano'}</Badge>
              </td>
              <td className="num">{row.probability.toFixed(3)}</td>
              <td><div className="row-text">{truncate(row.text, 120)}</div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DatasetPrepLab({ datasets }: LabProps) {
  const [datasetId, setDatasetId] = useState('dataset2_validacao')
  const rows = useAsync(() => api.rows(datasetId, { pageSize: 3, sort: 'index' }), [datasetId])
  const dataset = datasets.find((item) => item.id === datasetId)
  const stats = dataset?.stats

  return (
    <LabShell
      title="Inspeccionar e validar"
      description="Escolha um CSV do projecto, veja os rótulos e confirme se está pronto para treino."
      icon={<ListChecks />}
    >
      <div className="field">
        <label className="field-label" htmlFor="prep-dataset">Ficheiro</label>
        <select id="prep-dataset" className="select" value={datasetId} onChange={(event) => setDatasetId(event.target.value)}>
          {datasets.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
      </div>

      {stats ? (
        <>
          <div className="lab-grid" style={{ marginTop: 12 }}>
            <div className="lab-stat"><b>{formatNumber(stats.total)}</b><span>Linhas</span></div>
            <div className="lab-stat"><b>{formatNumber(stats.counts.human)}</b><span>Humanos</span></div>
            <div className="lab-stat"><b>{formatNumber(stats.counts.ai)}</b><span>IA</span></div>
            <div className="lab-stat"><b>{formatNumber(stats.counts.unlabeled)}</b><span>Sem rótulo</span></div>
          </div>
          <div className={`alert ${stats.hasLabels ? 'alert-success' : 'alert-amber'}`} style={{ marginTop: 12 }}>
            {stats.hasLabels ? <BadgeCheck /> : <AlertTriangle />}
            <div>
              {stats.hasLabels
                ? `Rótulos válidos: ${stats.uniqueLabels.join(' e ')}. Equilíbrio de ${formatPercent(stats.balanced, 0)}.`
                : 'Este ficheiro não tem rótulos. Pode ser usado para gerar submissões, mas não para treinar ou avaliar.'}
            </div>
          </div>
        </>
      ) : null}

      {rows.loading ? (
        <div className="loading-inline" style={{ marginTop: 12 }}><Spinner /> A ler as primeiras linhas…</div>
      ) : (
        <div className="stack stack-2" style={{ marginTop: 12 }}>
          {(rows.data?.rows || []).map((row) => (
            <div key={row.index} className="panel" style={{ padding: '10px 12px' }}>
              <div className="spread" style={{ marginBottom: 4 }}>
                <span className="mono text-xs muted">#{row.id}</span>
                {row.label === 'ai' ? <Badge variant="ai">IA</Badge> : row.label === 'human' ? <Badge variant="human">Humano</Badge> : <Badge variant="neutral">Sem rótulo</Badge>}
              </div>
              <div className="text-xs" style={{ color: 'var(--ink-soft)', lineHeight: 1.5 }}>{truncate(row.text, 150)}</div>
            </div>
          ))}
        </div>
      )}

      <Link to={`/dados?dataset=${datasetId}`} className="link" style={{ marginTop: 12 }}>
        Abrir na grelha completa <ArrowRight />
      </Link>
    </LabShell>
  )
}

function SubmissionLab({ models, datasets, allowed, title }: LabProps & { allowed: string[]; title: string }) {
  const allowedModels = models.filter((model) => allowed.includes(model.id))
  const [datasetId, setDatasetId] = useState('dataset3_preparado')
  const [modelId, setModelId] = useState(allowed[0])
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.classifyDataset>> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const dataset = datasets.find((item) => item.id === datasetId)

  async function run() {
    setLoading(true)
    setError(null)
    try {
      setResult(await api.classifyDataset({ dataset: datasetId, model: modelId, limit: 8 }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao classificar.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <LabShell
      title={title}
      description="Simule a submissão: escolha o conjunto e o modelo, gere previsões e veja o CSV lógico."
      icon={<FileSpreadsheet />}
    >
      <div className="lab-grid">
        <div className="field">
          <label className="field-label" htmlFor="sub-dataset">Dataset</label>
          <select id="sub-dataset" className="select" value={datasetId} onChange={(event) => setDatasetId(event.target.value)}>
            {datasets.map((item) => (
              <option key={item.id} value={item.id}>{item.short}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="sub-model">Modelo</label>
          <select id="sub-model" className="select" value={modelId} onChange={(event) => setModelId(event.target.value)}>
            {allowedModels.map((model) => (
              <option key={model.id} value={model.id}>{model.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="row" style={{ marginTop: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <span className="text-xs muted">{dataset ? `${formatNumber(dataset.stats?.total)} textos · ${dataset.role}` : ''}</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={loading}>
          {loading ? <Spinner /> : <Play />} Gerar previsões
        </button>
      </div>
      {error ? <div className="alert alert-danger" style={{ marginTop: 10 }}><AlertTriangle /><div>{error}</div></div> : null}
      {result ? (
        <>
          <div className="row text-xs muted" style={{ marginTop: 10, gap: 10 }}>
            <span>{result.rows.length} linhas</span>
            <span>{formatNumber(result.elapsedMs)} ms</span>
            <span>{result.rows.filter((row) => row.predicted === 'ai').length} IA · {result.rows.filter((row) => row.predicted === 'human').length} humano</span>
          </div>
          <ResultTable rows={result.rows.map((row) => ({ ...row, label: row.label }))} />
        </>
      ) : null}
    </LabShell>
  )
}

function EvaluationLab({ models, datasets, title = 'Avaliar um modelo' }: LabProps & { title?: string }) {
  const labeled = datasets.filter((item) => item.stats?.hasLabels)
  const [datasetId, setDatasetId] = useState(labeled.find((item) => item.id === 'dataset2_validacao')?.id || labeled[0]?.id || 'dataset2_validacao')
  const [modelId, setModelId] = useState('torch_transformer')
  const [limit, setLimit] = useState('')
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.evaluate>> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function readLimit(): number | undefined | null {
    if (!limit.trim()) return undefined
    const value = Number(limit)
    if (!Number.isFinite(value) || value < 1) return null
    return Math.floor(value)
  }

  async function run() {
    setLoading(true)
    setError(null)
    try {
      const parsedLimit = readLimit()
      if (parsedLimit === null) {
        setError('Indique um número positivo ou deixe o campo vazio para avaliar todos os textos.')
        return
      }
      setResult(await api.evaluate({ dataset: datasetId, model: modelId, limit: parsedLimit }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha na avaliação.')
    } finally {
      setLoading(false)
    }
  }

  const errors = useMemo(() => result?.rows.filter((row) => row.expected !== row.predicted).slice(0, 4) || [], [result])

  return (
    <LabShell
      title={title}
      description="Corra a inferência real sobre os textos rotulados e recalcule accuracy, precision, recall e F1. Deixe a quantidade vazia para usar todos."
      icon={<Target />}
    >
      <div className="field">
        <label className="field-label" htmlFor="eval-dataset">Dataset rotulado</label>
        <select id="eval-dataset" className="select" value={datasetId} onChange={(event) => setDatasetId(event.target.value)}>
          {labeled.map((item) => (
            <option key={item.id} value={item.id}>{item.short} · {formatNumber(item.stats?.total)}</option>
          ))}
        </select>
      </div>
      <div className="lab-grid" style={{ marginTop: 10 }}>
        <div className="field">
          <label className="field-label" htmlFor="eval-model">Modelo</label>
          <select id="eval-model" className="select" value={modelId} onChange={(event) => setModelId(event.target.value)}>
            {models.map((model) => <option key={model.id} value={model.id}>{model.short}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="eval-limit">Amostra</label>
          <input
            id="eval-limit"
            className="input"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="Todas"
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
            title="Deixe vazio para avaliar todos os textos rotulados"
          />
        </div>
      </div>
      <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={loading} style={{ width: '100%', marginTop: 10 }}>
        {loading ? <Spinner /> : <Play />} {loading ? 'A avaliar…' : 'Executar avaliação'}
      </button>
      {error ? <div className="alert alert-danger" style={{ marginTop: 10 }}><AlertTriangle /><div>{error}</div></div> : null}
      {result ? (
        <div className="stack stack-3" style={{ marginTop: 12 }}>
          <div className="lab-grid">
            <div className="lab-stat"><b>{formatMetric(result.metrics.f1)}</b><span>F1</span></div>
            <div className="lab-stat"><b>{formatPercent(result.metrics.accuracy, 1)}</b><span>Exactidão</span></div>
            <div className="lab-stat"><b>{formatMetric(result.metrics.precision)}</b><span>Precisão</span></div>
            <div className="lab-stat"><b>{formatMetric(result.metrics.recall)}</b><span>Recall</span></div>
          </div>
          <div className="text-xs muted">
            {result.dataset.evaluated} textos · {formatNumber(result.elapsedMs)} ms · modelo {models.find((model) => model.id === result.model)?.short}
          </div>
          <ConfusionMatrix metrics={result.metrics} />
          {errors.length ? (
            <div>
              <div className="eyebrow" style={{ margin: '8px 0 6px' }}>Erros da amostra</div>
              {errors.map((row) => (
                <div key={row.index} className="text-xs" style={{ padding: '5px 0', borderBottom: '1px dashed var(--line)' }}>
                  <span className="mono" style={{ fontSize: 10 }}>{row.id}</span> · previsto {row.predicted} · real {row.expected} · {truncate(row.text, 90)}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </LabShell>
  )
}

function NumpyLab({ models }: LabProps) {
  const numpy = models.filter((model) => model.framework === 'NumPy')
  const [selectedId, setSelectedId] = useState(numpy[0]?.id || 'numpy_logistic')
  const model = numpy.find((item) => item.id === selectedId) || numpy[0]

  return (
    <LabShell
      title="Ler os números do NumPy"
      description="Alterne entre a regressão logística e a DNN, ambas treinadas sem bibliotecas de machine learning."
      icon={<Layers />}
    >
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {numpy.map((item) => (
          <button key={item.id} type="button" className={`chip${selectedId === item.id ? ' active' : ''}`} data-tone={item.tone} onClick={() => setSelectedId(item.id)}>
            <span className="chip-dot" /> {item.short}
          </button>
        ))}
      </div>
      {model ? (
        <>
          <div className="lab-grid">
            <div className="lab-stat"><b>{formatMetric(model.metrics.test?.f1)}</b><span>F1 interno</span></div>
            <div className="lab-stat"><b>{formatMetric(model.metrics.external?.f1)}</b><span>F1 externo</span></div>
            <div className="lab-stat"><b>{formatNumber(model.params)}</b><span>Parâmetros</span></div>
            <div className="lab-stat"><b>{model.inputs}</b><span>Entrada</span></div>
          </div>
          <div className="stack stack-3" style={{ marginTop: 12 }}>
            {(['accuracy', 'precision', 'recall', 'f1'] as const).map((key) => (
              <div key={key} className="metric-row" data-tone={model.tone} style={{ gridTemplateColumns: '78px minmax(0, 1fr) 50px' }}>
                <span className="metric-name">{key === 'f1' ? 'F1' : key === 'accuracy' ? 'Exact.' : key === 'precision' ? 'Precisão' : 'Recall'}</span>
                <Meter value={model.metrics.test?.[key]} tone={model.tone} />
                <span className="metric-value">{formatMetric(model.metrics.test?.[key])}</span>
              </div>
            ))}
          </div>
          <div className="text-xs muted" style={{ marginTop: 12, lineHeight: 1.6 }}>{model.architecture}<br />{model.training}</div>
        </>
      ) : null}
      <Link to="/comparar" className="link" style={{ marginTop: 12 }}>Comparar com os modelos PyTorch <ArrowRight /></Link>
    </LabShell>
  )
}

function TorchLab({ models }: LabProps) {
  const torch = models.filter((model) => model.framework === 'PyTorch')
  const [selectedId, setSelectedId] = useState('torch_bilstm')
  const [metric, setMetric] = useState<'loss' | 'accuracy'>('loss')
  const model = torch.find((item) => item.id === selectedId) || torch[0]

  return (
    <LabShell
      title="Explorar as curvas"
      description="Veja como a perda e a exactidão evoluíram durante o treino de cada rede PyTorch."
      icon={<LineChart />}
    >
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {torch.map((item) => (
          <button key={item.id} type="button" className={`chip${selectedId === item.id ? ' active' : ''}`} data-tone={item.tone} onClick={() => setSelectedId(item.id)}>
            <span className="chip-dot" /> {item.short}
          </button>
        ))}
      </div>
      <div className="segmented" style={{ marginBottom: 8 }}>
        <button type="button" className={metric === 'loss' ? 'active' : ''} onClick={() => setMetric('loss')}>Perda</button>
        <button type="button" className={metric === 'accuracy' ? 'active' : ''} onClick={() => setMetric('accuracy')}>Exactidão</button>
      </div>
      {model?.history ? (
        <>
          <div className="chart-box" style={{ height: 210 }}>
            <LearningCurve history={model.history} metric={metric} />
          </div>
          <div className="row text-xs muted" style={{ justifyContent: 'space-between', marginTop: 6 }}>
            <span>Melhor época: <b style={{ color: 'var(--ink)' }}>{model.bestEpoch}</b></span>
            <span>F1 interno: <b style={{ color: 'var(--ink)' }}>{formatMetric(model.metrics.test?.f1)}</b></span>
          </div>
        </>
      ) : (
        <div className="text-sm muted">Sem histórico disponível.</div>
      )}
    </LabShell>
  )
}

function ExternalLab({ models }: LabProps) {
  const ranking = [...models].sort((a, b) => (b.metrics.external?.f1 ?? 0) - (a.metrics.external?.f1 ?? 0))
  const [modelId, setModelId] = useState('torch_transformer')
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.evaluate>> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const model = models.find((item) => item.id === modelId)

  async function run() {
    setLoading(true)
    setError(null)
    try {
      setResult(await api.evaluate({ dataset: 'dataset2_validacao', model: modelId }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha na avaliação externa.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <LabShell
      title="Repetir a Tarefa 4"
      description="Ranking externo já registado no projecto e possibilidade de recalcular com inferência real."
      icon={<BookOpen />}
    >
      <div className="stack stack-3">
        {ranking.map((item) => (
          <div key={item.id} className="metric-row" data-tone={item.tone} style={{ gridTemplateColumns: '100px minmax(0, 1fr) 46px' }}>
            <span className="metric-name" style={{ color: 'var(--ink)' }}>{item.short}</span>
            <Meter value={item.metrics.external?.f1} tone={item.tone} />
            <span className="metric-value">{formatMetric(item.metrics.external?.f1)}</span>
          </div>
        ))}
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label className="field-label" htmlFor="ext-model">Recalcular com o modelo</label>
        <select id="ext-model" className="select" value={modelId} onChange={(event) => setModelId(event.target.value)}>
          {models.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={loading} style={{ width: '100%', marginTop: 8 }}>
        {loading ? <Spinner /> : <RefreshCw />} {loading ? 'A avaliar 93 textos…' : 'Recalcular avaliação externa'}
      </button>
      {error ? <div className="alert alert-danger" style={{ marginTop: 10 }}><AlertTriangle /><div>{error}</div></div> : null}
      {result ? (
        <div className="stack stack-3" style={{ marginTop: 12 }}>
          <div className="row text-xs muted" style={{ gap: 9 }}>
            <Badge variant="tone" tone={model?.tone}>{model?.short}</Badge>
            <span>{formatMetric(result.metrics.f1)} F1</span>
            <span>{formatNumber(result.elapsedMs)} ms</span>
          </div>
          <ConfusionMatrix metrics={result.metrics} />
          <div className="text-xs muted">
            {result.metrics.tp + result.metrics.tn} acertos em {result.metrics.total} textos.
          </div>
        </div>
      ) : null}
    </LabShell>
  )
}

const PIPELINE_STEPS = [
  { title: 'Preparar dataset', detail: 'python -m codigo.preparar', command: 'codigo.preparar' },
  { title: 'Unificar fontes', detail: 'Professor + dataset externo, sem duplicados.', command: 'codigo.unificar' },
  { title: 'Treinar NumPy', detail: 'Regressão logística e DNN com TF-IDF.', command: 'codigo.treinar_numpy' },
  { title: 'Treinar PyTorch', detail: 'BoW, BiLSTM e Transformer.', command: 'codigo.treinar_torch' },
  { title: 'Prever e avaliar', detail: 'Submissões e avaliação externa.', command: 'codigo.avaliar' },
]

function PipelineLab() {
  const [current, setCurrent] = useState(-1)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    if (current >= PIPELINE_STEPS.length) {
      setRunning(false)
      return
    }
    const timer = window.setTimeout(() => setCurrent((value) => value + 1), 850)
    return () => window.clearTimeout(timer)
  }, [running, current])

  function start() {
    setCurrent(0)
    setRunning(true)
  }

  const done = current >= PIPELINE_STEPS.length
  const progress = Math.min(100, Math.max(0, (Math.max(current, 0) / PIPELINE_STEPS.length) * 100))

  return (
    <LabShell
      title="Simular o pipeline"
      description="Uma visualização do encadeamento documentado no notebook 07. A execução real corre no projecto."
      icon={<GitBranch />}
    >
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <span className="text-xs muted">{done ? 'Concluído' : running ? 'Em execução…' : 'Pronto para simular'}</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={start} disabled={running}>
          {running ? <Spinner /> : <Rocket />} {running ? 'A correr…' : done ? 'Repetir' : 'Executar'}
        </button>
      </div>
      <div className="meter lg" style={{ marginBottom: 16 }}><span style={{ width: `${done ? 100 : progress}%` }} /></div>
      <div className="pipeline">
        {PIPELINE_STEPS.map((step, index) => {
          const state = done || index < current ? 'done' : index === current ? 'active' : ''
          return (
            <div key={step.title} className={`pipeline-step ${state}`}>
              <span className="pipeline-dot">
                {state === 'done' ? <Check style={{ width: 13 }} /> : state === 'active' ? <Spinner /> : index + 1}
              </span>
              <div style={{ flex: 1 }}>
                <div className="spread">
                  <b>{step.title}</b>
                  <span className="mono text-xs muted">{step.command}</span>
                </div>
                <span>{step.detail}</span>
              </div>
            </div>
          )
        })}
      </div>
      {done ? (
        <div className="alert alert-success" style={{ marginTop: 6 }}>
          <Check />
          <div>Simulação concluída. No projecto, cada etapa é executada pelos módulos <code className="mono">codigo.*</code>.</div>
        </div>
      ) : (
        <div className="text-xs muted" style={{ lineHeight: 1.55 }}>
          A simulação não escreve ficheiros. Para executar a sério, use os comandos do README dentro de <code className="mono">trabalho/</code>.
        </div>
      )}
    </LabShell>
  )
}

const STRATEGIES = [
  {
    id: 'zero-shot',
    name: 'Zero-shot',
    description: 'O modelo recebe apenas a instrução e o texto, sem exemplos.',
    prompt: 'Classifica o texto como "humano" ou "ia". Responde apenas com o rótulo.\n\nTexto: {{texto}}',
    tone: 'teal',
  },
  {
    id: 'few-shot',
    name: 'Few-shot',
    description: 'Dois ou três exemplos rotulados antecedem o texto a classificar.',
    prompt: 'Exemplo 1: "A fotossíntese..." → humano\nExemplo 2: "Em suma, é importante notar..." → ia\n\nTexto: {{texto}}',
    tone: 'amber',
  },
  {
    id: 'rag',
    name: 'RAG + TF-IDF',
    description: 'Exemplos semelhantes são recuperados por TF-IDF e injectados no pedido.',
    prompt: 'Contexto recuperado (top-3 similares):\n{{exemplos}}\n\nClassifica: {{texto}}',
    tone: 'indigo',
  },
]

const LLM_SAMPLE = `Nos últimos anos, a utilização de modelos de linguagem tornou-se um tema central na investigação em processamento de linguagem natural. Neste trabalho, exploramos a distinção entre textos escritos por pessoas e textos produzidos automaticamente, comparando abordagens lineares e redes neuronais.`

function StrategyLab() {
  const [strategy, setStrategy] = useState(STRATEGIES[0].id)
  const [text, setText] = useState(LLM_SAMPLE)
  const [result, setResult] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const active = STRATEGIES.find((item) => item.id === strategy) || STRATEGIES[0]

  async function run() {
    setLoading(true)
    setError(null)
    try {
      const payload = await api.predict({ texts: [text], models: ['torch_transformer'], threshold: 0.5 })
      const probability = payload.results.torch_transformer?.probabilities?.[0]
      setResult(typeof probability === 'number' ? probability : null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha na demonstração.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <LabShell
      title="Comparar estratégias LLM"
      description="As três abordagens do notebook 08, com uma demonstração pelo Transformer local."
      icon={<Wand2 />}
    >
      <div className="stack stack-2">
        {STRATEGIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`strategy${strategy === item.id ? '' : ''}`}
            data-tone={item.tone}
            onClick={() => setStrategy(item.id)}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
              borderColor: strategy === item.id ? 'var(--tone)' : 'var(--line)',
              background: strategy === item.id ? 'var(--tone-soft)' : 'var(--surface)',
            }}
          >
            <b>
              <span className="row" style={{ gap: 7 }}><span className="chip-dot" />{item.name}</span>
              {strategy === item.id ? <Check style={{ width: 14, color: 'var(--tone)' }} /> : <ChevronRight style={{ width: 14, color: 'var(--faint)' }} />}
            </b>
            <p>{item.description}</p>
          </button>
        ))}
      </div>

      <div className="field" style={{ marginTop: 12 }}>
        <label className="field-label" htmlFor="llm-text">Texto</label>
        <textarea id="llm-text" className="textarea" style={{ minHeight: 110 }} value={text} onChange={(event) => setText(event.target.value)} />
      </div>

      <details className="panel" style={{ marginTop: 10, padding: '8px 10px' }}>
        <summary style={{ cursor: 'pointer', fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>Ver prompt da estratégia</summary>
        <pre className="mono text-xs" style={{ whiteSpace: 'pre-wrap', margin: '8px 0 0', color: 'var(--ink-soft)', lineHeight: 1.6 }}>{active.prompt}</pre>
      </details>

      <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={loading || !text.trim()} style={{ width: '100%', marginTop: 10 }}>
        {loading ? <Spinner /> : <ScanText />} {loading ? 'A calcular…' : 'Demonstrar com o Transformer local'}
      </button>
      {error ? <div className="alert alert-danger" style={{ marginTop: 10 }}><AlertTriangle /><div>{error}</div></div> : null}
      {result != null ? (
        <div className="verdict" style={{ marginTop: 12, padding: 12 }} data-tone={result >= 0.5 ? 'rose' : 'emerald'}>
          <div className="v-dial" style={{ '--p': Math.round(result * 100), width: 68, height: 68 } as CSSProperties}>
            <b style={{ fontSize: 18 }}>{formatPercent(result, 1)}</b>
            <span style={{ bottom: 9, fontSize: 6.5 }}>prob. IA</span>
          </div>
          <div>
            <b style={{ fontSize: 13 }}>{result >= 0.5 ? 'O Transformer local inclina para IA' : 'O Transformer local inclina para humano'}</b>
            <p className="text-xs">Demonstração com o modelo treinado. Zero-shot, few-shot e RAG com LLM exigem chaves de API e correm fora desta página.</p>
          </div>
        </div>
      ) : null}
    </LabShell>
  )
}

const LEGACY_SOURCE_IDS = ['silentone', 'pile', 'hc3', 'abstracts']
const INTERACTIVE_SOURCE_IDS = ['abstracts', 'turing-news', 'turing-essay', 'pile', 'dmitva', 'hc3']
const DOWNLOAD_WORKER_NOTE = 'A descarga é feita pelo servidor a partir do Hugging Face, com os mesmos adaptadores do notebook. O CSV fica guardado em web/downloads/, fora dos dados do projecto, e não altera nenhum ficheiro existente.'

export function DownloadLab({ datasets, interactive = false }: { datasets: Dataset[]; interactive?: boolean }) {
  const sourcesState = useAsync(() => api.downloadSources(), [])
  const allowedIds = interactive ? INTERACTIVE_SOURCE_IDS : LEGACY_SOURCE_IDS
  const allSources = useMemo(
    () => (sourcesState.data?.sources || []).filter((item) => allowedIds.includes(item.id)),
    [sourcesState.data, allowedIds.join(',')],
  )
  const [domain, setDomain] = useState('Todos')
  const [sourceId, setSourceId] = useState(interactive ? 'abstracts' : 'silentone')
  const [limit, setLimit] = useState('')
  const [filename, setFilename] = useState('')
  const [overwrite, setOverwrite] = useState(false)
  const [busy, setBusy] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [suggested, setSuggested] = useState<string | null>(null)
  const [result, setResult] = useState<DownloadRecord | null>(null)
  const [recent, setRecent] = useState<DownloadRecord[]>([])

  const domains = interactive
    ? sourcesState.data?.domains || ['Todos']
    : ['Todos', ...new Set(allSources.map((item) => item.domain))]

  const visible = allSources.filter((item) => {
    if (domain === 'Todos') return true
    if (domain === 'Outros domínios') return item.domain !== 'Científico'
    return item.domain === domain
  })
  const current = visible.find((item) => item.id === sourceId) || visible[0] || allSources[0]
  const local = current?.local ? datasets.find((item) => item.id === current.local) : undefined
  const currentId = current?.id

  useEffect(() => {
    if (sourcesState.data) setRecent(sourcesState.data.recent)
  }, [sourcesState.data])

  useEffect(() => {
    if (current) setFilename(current.output)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId])

  useEffect(() => {
    if (!busy) return
    const started = Date.now()
    setElapsed(0)
    const timer = window.setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 500)
    return () => window.clearInterval(timer)
  }, [busy])

  function readLimit(): number | undefined | null {
    if (!limit.trim()) return undefined
    const value = Number(limit)
    if (!Number.isFinite(value) || value < 1) return null
    return Math.floor(value)
  }

  const limitNote = limit.trim() ? `guardar ${formatNumber(Number(limit))} linhas` : 'guardar todas as linhas'
  const command = current
    ? interactive
      ? [
          'from datasets import load_dataset',
          '',
          'ds = load_dataset(',
          `    "${current.repo}",`,
          ...(current.config ? [`    name="${current.config}",`] : []),
          `    split="${current.split}",`,
          '    streaming=True,',
          ')',
          '',
          `# adaptador: ${current.adapter} · ${limitNote} em data/${filename || current.output}`,
        ].join('\n')
      : `python -m codigo.descarregar_dataset --nome ${current.repo} --saida data/${filename || current.output}${limit.trim() ? ` --max ${limit}` : ''}`
    : ''

  function chooseSource(id: string) {
    const next = allSources.find((item) => item.id === id)
    if (!next) return
    setSourceId(next.id)
    setFilename(next.output)
    setResult(null)
    setError(null)
    setSuggested(null)
  }

  async function runDownload() {
    if (!current || busy) return
    setBusy(true)
    setError(null)
    setSuggested(null)
    setResult(null)
    try {
      const parsedLimit = readLimit()
      if (parsedLimit === null) {
        setError('Indique um número positivo ou deixe o campo vazio para descarregar todas as linhas.')
        return
      }
      const response = await api.downloadDataset({
        source: current.id,
        limit: parsedLimit,
        filename: filename || current.output,
        overwrite,
      })
      setResult(response.download)
      setRecent((items) => [response.download, ...items.filter((item) => item.id !== response.download.id)].slice(0, 8))
      setFilename(response.download.filename)
      setOverwrite(false)
    } catch (reason) {
      const apiError = reason instanceof ApiError ? reason : null
      setError(reason instanceof Error ? reason.message : 'Não foi possível descarregar o dataset.')
      const suggestion = apiError?.extra?.suggested
      if (typeof suggestion === 'string') setSuggested(suggestion)
    } finally {
      setBusy(false)
    }
  }

  async function deleteRecent(item: DownloadRecord) {
    try {
      await api.deleteDownload(item.id)
      setRecent((items) => items.filter((entry) => entry.id !== item.id))
      if (result?.id === item.id) setResult(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível remover o ficheiro.')
    }
  }

  if (sourcesState.loading) {
    return (
      <LabShell
        title={interactive ? 'Descarregar uma fonte real' : 'Descarregar dataset externo'}
        description="A carregar as fontes disponíveis…"
        icon={<Download />}
      >
        <div className="loading-inline"><Spinner /> A preparar o descarregador…</div>
      </LabShell>
    )
  }

  if (sourcesState.error) {
    return (
      <LabShell
        title={interactive ? 'Descarregar uma fonte real' : 'Descarregar dataset externo'}
        description="O descarregador precisa da API local."
        icon={<Download />}
      >
        <div className="alert alert-amber">
          <AlertTriangle />
          <div>{sourcesState.error}</div>
        </div>
      </LabShell>
    )
  }

  if (!current) {
    return (
      <LabShell
        title={interactive ? 'Descarregar uma fonte real' : 'Descarregar dataset externo'}
        description="Sem fontes disponíveis."
        icon={<Download />}
      >
        <div className="alert alert-amber"><AlertTriangle /><div>Nenhuma fonte configurada.</div></div>
      </LabShell>
    )
  }

  return (
    <LabShell
      title={interactive ? 'Descarregar uma fonte real' : 'Descarregar dataset externo'}
      description={
        interactive
          ? 'Escolha o domínio e a fonte, indique quantas linhas quer (ou deixe vazio para todas) e descarregue o CSV id,text,label.'
          : 'Descarregue uma fonte real para o formato id,text,label, tal como o comando do notebook. Indique a quantidade de linhas ou deixe vazio para todas.'
      }
      icon={<Download />}
    >
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {domains.map((item) => (
          <button
            key={item}
            type="button"
            className={`chip${domain === item ? ' active' : ''}`}
            onClick={() => setDomain(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="download-source">Fonte</label>
        <select id="download-source" className="select" value={current.id} onChange={(event) => chooseSource(event.target.value)}>
          {visible.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
      </div>

      <div className="lab-grid" style={{ marginTop: 10 }}>
        <div className="field">
          <label className="field-label" htmlFor="download-limit">Linhas</label>
          <input
            id="download-limit"
            className="input"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="Todas"
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
            disabled={busy}
            title="Deixe vazio para descarregar todas as linhas"
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="download-output">Nome do ficheiro</label>
          <input
            id="download-output"
            className="input"
            value={filename}
            onChange={(event) => setFilename(event.target.value)}
            disabled={busy}
            spellCheck={false}
          />
        </div>
      </div>

      <div className="panel" style={{ marginTop: 12, padding: '10px 12px' }}>
        <div className="spread" style={{ gap: 8, flexWrap: 'wrap' }}>
          <b style={{ fontSize: 12 }}>{current.repo}</b>
          <Badge variant="tone" tone="cyan">{current.domain}</Badge>
        </div>
        <p className="text-xs muted" style={{ margin: '6px 0 0', lineHeight: 1.55 }}>{current.note}</p>
        <div className="row text-xs muted" style={{ gap: 10, flexWrap: 'wrap', marginTop: 5 }}>
          <span className="mono">config: {current.config || '—'}</span>
          <span className="mono">split: {current.split}</span>
          <span className="mono">adaptador: {current.adapter}</span>
        </div>
        <a className="link" href={current.url} target="_blank" rel="noreferrer" style={{ marginTop: 7 }}>
          Abrir página da fonte <ExternalLink style={{ width: 13, height: 13 }} />
        </a>
      </div>

      {local?.stats ? (
        <div className="lab-grid" style={{ marginTop: 10 }}>
          <div className="lab-stat"><b>{formatNumber(local.stats.total)}</b><span>Amostra local</span></div>
          <div className="lab-stat"><b>{formatNumber(local.stats.counts.human)}</b><span>Humanos</span></div>
          <div className="lab-stat"><b>{formatNumber(local.stats.counts.ai)}</b><span>IA</span></div>
        </div>
      ) : (
        <div className="text-xs muted" style={{ marginTop: 8 }}>
          Esta fonte ainda não tem uma amostra local equivalente em <code className="mono">trabalho/data/</code>; o CSV será criado a partir da fonte remota.
        </div>
      )}

      <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
        <button type="button" className="btn btn-primary" onClick={runDownload} disabled={busy || !filename.trim()}>
          {busy ? <RefreshCw className="spin" /> : <Download />}
          {busy ? `A descarregar… ${elapsed}s` : 'Descarregar CSV'}
        </button>
        <label className="check-row">
          <input type="checkbox" checked={overwrite} onChange={(event) => setOverwrite(event.target.checked)} disabled={busy} />
          Substituir se o ficheiro já existir
        </label>
      </div>

      {busy ? (
        <div className="text-xs muted" style={{ marginTop: 8 }}>
          A obter linhas de <b>{current.repo}</b> e a aplicar o adaptador <code className="mono">{current.adapter}</code>. O tempo depende do tamanho da fonte.
        </div>
      ) : null}

      {error ? (
        <div className="alert alert-amber" style={{ marginTop: 10 }}>
          <AlertTriangle />
          <div>
            {error}
            {suggested ? (
              <div style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setFilename(suggested)
                    setError(null)
                    setSuggested(null)
                  }}
                >
                  Usar “{suggested}”
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {result ? (
        <div className="panel" style={{ marginTop: 12, padding: '12px 14px', borderColor: 'var(--accent)' }}>
          <div className="spread" style={{ gap: 8, flexWrap: 'wrap' }}>
            <div className="row" style={{ gap: 8 }}>
              <Check style={{ width: 16, height: 16, color: 'var(--accent)' }} />
              <b style={{ fontSize: 13 }}>{result.filename}</b>
            </div>
            <Badge variant="accent">CSV pronto</Badge>
          </div>
          <div className="lab-grid" style={{ marginTop: 10 }}>
            <div className="lab-stat"><b>{formatNumber(result.rows)}</b><span>Linhas</span></div>
            <div className="lab-stat"><b>{formatNumber(result.counts.human)}</b><span>Humanos</span></div>
            <div className="lab-stat"><b>{formatNumber(result.counts.ai)}</b><span>IA</span></div>
            <div className="lab-stat"><b>{formatBytes(result.bytes)}</b><span>Tamanho</span></div>
          </div>
          {result.warning ? (
            <div className="alert alert-amber" style={{ marginTop: 10 }}>
              <AlertTriangle />
              <div>{result.warning} Confirme a fonte antes de usar o CSV no treino.</div>
            </div>
          ) : null}
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
            <a
              className="btn btn-primary btn-sm"
              href={api.downloadFileUrl(result.id)}
              download={result.filename}
            >
              <Download /> Descarregar ficheiro
            </a>
            <span className="text-xs muted">
              Guardado em <code className="mono">{result.directory || sourcesState.data?.directory}</code>
            </span>
          </div>
          {result.preview?.length ? (
            <div className="stack stack-2" style={{ marginTop: 10 }}>
              {result.preview.map((row) => (
                <div key={row.id} className="panel" style={{ padding: '8px 10px' }}>
                  <div className="spread" style={{ marginBottom: 3 }}>
                    <span className="mono text-xs muted">#{row.id}</span>
                    {row.label === 'ai' ? <Badge variant="ai">IA</Badge> : <Badge variant="human">Humano</Badge>}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--ink-soft)', lineHeight: 1.5 }}>{truncate(row.text, 180)}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {recent.length ? (
        <div style={{ marginTop: 14 }}>
          <div className="spread" style={{ marginBottom: 6 }}>
            <span className="eyebrow">Descarregamentos recentes</span>
            <span className="text-xs muted">web/downloads/</span>
          </div>
          <div className="stack stack-2">
            {recent.map((item) => (
              <div key={item.id} className="panel" style={{ padding: '9px 11px' }}>
                <div className="spread" style={{ gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <b className="text-xs" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.filename}</b>
                    <span className="text-xs muted">
                      {item.sourceName} · {formatNumber(item.rows)} linhas · {formatNumber(item.counts.human)} H / {formatNumber(item.counts.ai)} IA · {formatBytes(item.bytes)}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <a className="btn btn-outline btn-sm" href={api.downloadFileUrl(item.id)} download={item.filename}>
                      <Download /> CSV
                    </a>
                    <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => deleteRecent(item)} aria-label={`Remover ${item.filename}`}>
                      <Trash2 />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="panel" style={{ marginTop: 12, padding: '9px 11px' }}>
        <div className="spread" style={{ gap: 8, marginBottom: 6 }}>
          <span className="eyebrow">{interactive ? 'Snippet do notebook' : 'Comando equivalente'}</span>
          <CopyButton text={command} label="Copiar" />
        </div>
        <pre className="mono text-xs" style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.6, color: 'var(--ink-soft)' }}>{command}</pre>
      </div>

      <div className="alert alert-amber" style={{ marginTop: 10 }}>
        <AlertTriangle />
        <div>{DOWNLOAD_WORKER_NOTE}</div>
      </div>
    </LabShell>
  )
}

const PREPARE_STAGES = [
  {
    id: 'preparar',
    title: '1 · Preparar o professor',
    command: 'python -m codigo.preparar',
    detail: 'Converte dataset1/ para data/dataset1_professor.csv e reserva data/dataset2_validacao.csv.',
    datasets: ['dataset1_professor', 'dataset2_validacao'],
  },
  {
    id: 'externo',
    title: '2 · Descarregar o externo',
    command: 'python -m codigo.descarregar_dataset',
    detail: 'Normaliza uma fonte do Hugging Face para id,text,label e grava data/dataset_externo.csv.',
    datasets: ['dataset_externo'],
  },
  {
    id: 'unificar',
    title: '3 · Unificar tudo',
    command: 'python -m codigo.unificar --equilibrar',
    detail: 'Combina as fontes, remove duplicados e equilibra as classes em data/dataset_unificado.csv.',
    datasets: ['dataset_unificado'],
  },
]

function PrepareDataLab({ datasets }: LabProps) {
  const [stageId, setStageId] = useState('preparar')
  const stage = PREPARE_STAGES.find((item) => item.id === stageId) || PREPARE_STAGES[0]
  const primary = datasets.find((item) => item.id === stage.datasets[0])
  const rows = useAsync(() => api.rows(stage.datasets[0], { pageSize: 3, sort: 'index' }), [stage.datasets[0]])

  return (
    <LabShell
      title="Seguir o pipeline dos dados"
      description="Percorra as três etapas que transformam os ficheiros originais no conjunto de treino equilibrado."
      icon={<GitBranch />}
    >
      <div className="pipeline">
        {PREPARE_STAGES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={`pipeline-step${item.id === stage.id ? ' active' : ''}`}
            onClick={() => setStageId(item.id)}
            style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
          >
            <span className="pipeline-dot">{index + 1}</span>
            <div style={{ flex: 1 }}>
              <div className="spread">
                <b>{item.title}</b>
                <span className="mono text-xs muted">{item.command}</span>
              </div>
              <span>{item.detail}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="lab-grid" style={{ marginTop: 14 }}>
        {stage.datasets.map((id) => {
          const dataset = datasets.find((item) => item.id === id)
          return (
            <div key={id} className="lab-stat">
              <b>{formatNumber(dataset?.stats?.total || 0)}</b>
              <span>{dataset?.short || id}</span>
            </div>
          )
        })}
      </div>

      {primary?.stats ? (
        <div className="stack stack-2" style={{ marginTop: 10 }}>
          <div className="row text-xs muted" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span>{formatNumber(primary.stats.counts.human)} humanos</span>
            <span>{formatNumber(primary.stats.counts.ai)} IA</span>
            <span>{formatNumber(primary.stats.counts.unlabeled)} sem rótulo</span>
          </div>
          <div className={`alert ${primary.stats.hasLabels ? 'alert-success' : 'alert-amber'}`}>
            {primary.stats.hasLabels ? <BadgeCheck /> : <AlertTriangle />}
            <div>
              {primary.stats.hasLabels
                ? `Equilíbrio de ${formatPercent(primary.stats.balanced, 0)} · média de ${formatNumber(primary.stats.avgLength)} caracteres.`
                : 'Este ficheiro não tem rótulos: serve para submeter, não para treinar.'}
            </div>
          </div>
        </div>
      ) : null}

      <div className="stack stack-2" style={{ marginTop: 10 }}>
        {(rows.data?.rows || []).map((row) => (
          <div key={row.index} className="panel" style={{ padding: '8px 10px' }}>
            <div className="spread" style={{ marginBottom: 3 }}>
              <span className="mono text-xs muted">#{row.id}</span>
              {row.label === 'ai' ? <Badge variant="ai">IA</Badge> : row.label === 'human' ? <Badge variant="human">Humano</Badge> : <Badge variant="neutral">Sem rótulo</Badge>}
            </div>
            <div className="text-xs" style={{ color: 'var(--ink-soft)', lineHeight: 1.5 }}>{truncate(row.text, 130)}</div>
          </div>
        ))}
      </div>

      <div className="alert alert-amber" style={{ marginTop: 10 }}>
        <AlertTriangle />
        <div>
          A simulação não escreve ficheiros. Para executar a sério, abra o notebook ou corra os comandos em
          <code className="mono"> trabalho/</code>.
        </div>
      </div>
    </LabShell>
  )
}

const UNIFY_DEFAULTS = ['dataset1_professor', 'dataset_externo', 'dataset_cientifico']

function UnifyLab({ datasets }: LabProps) {
  const labeled = datasets.filter((item) => item.stats?.hasLabels)
  const initial = UNIFY_DEFAULTS.filter((id) => labeled.some((item) => item.id === id))
  for (const item of labeled) {
    if (initial.length >= 3) break
    if (!initial.includes(item.id)) initial.push(item.id)
  }
  const [slots, setSlots] = useState(3)
  const [selected, setSelected] = useState<string[]>(() => [initial[0] || '', initial[1] || '', initial[2] || '', '', ''])
  const [balance, setBalance] = useState(true)
  const [output, setOutput] = useState('dataset_unificado_novo.csv')
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof api.unifyPreview>> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const active = selected.slice(0, slots).filter(Boolean)
  const unique = new Set(active)
  const valid = active.length >= 3 && unique.size === active.length
  const includesValidation = active.includes('dataset2_validacao')

  function changeSlot(index: number, value: string) {
    setSelected((current) => current.map((item, position) => (position === index ? value : item)))
    setPreview(null)
    setError(null)
  }

  function changeSlots(next: number) {
    setSlots(next)
    setPreview(null)
    setError(null)
  }

  async function run() {
    if (!valid) return
    setLoading(true)
    setError(null)
    try {
      setPreview(await api.unifyPreview({ datasets: active, balance }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha na pré-visualização.')
      setPreview(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <LabShell
      title="Pré-visualizar a unificação"
      description="Escolha três a cinco CSV rotulados, remova duplicados e veja o efeito do equilíbrio. Não são escritos ficheiros."
      icon={<GitMerge />}
    >
      <div className="spread" style={{ marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
        <span className="text-xs muted">{slots} fontes seleccionadas</span>
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => changeSlots(Math.max(3, slots - 1))} disabled={slots <= 3}>− fonte</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => changeSlots(Math.min(5, slots + 1))} disabled={slots >= 5}>+ fonte</button>
        </div>
      </div>

      <div className="stack stack-2">
        {Array.from({ length: slots }, (_, index) => {
          const usedElsewhere = new Set(selected.filter((id, position) => position !== index && id))
          return (
            <div className="field" key={index}>
              <label className="field-label" htmlFor={`unify-${index}`}>Dataset {index + 1}</label>
              <select
                id={`unify-${index}`}
                className="select"
                value={selected[index] || ''}
                onChange={(event) => changeSlot(index, event.target.value)}
              >
                <option value="">-- Não incluir --</option>
                {labeled.map((item) => (
                  <option key={item.id} value={item.id} disabled={usedElsewhere.has(item.id)}>
                    {item.short} · {formatNumber(item.stats?.total)} linhas
                  </option>
                ))}
              </select>
            </div>
          )
        })}
      </div>

      <div className="field" style={{ marginTop: 10 }}>
        <label className="field-label" htmlFor="unify-output">Nome do ficheiro de saída</label>
        <input id="unify-output" className="input" value={output} onChange={(event) => setOutput(event.target.value)} />
      </div>

      <label className="check-row" style={{ marginTop: 10 }}>
        <input type="checkbox" checked={balance} onChange={(event) => { setBalance(event.target.checked); setPreview(null) }} />
        Equilibrar as classes (como no notebook D4)
      </label>

      {includesValidation ? (
        <div className="alert alert-amber" style={{ marginTop: 10 }}>
          <AlertTriangle />
          <div>O dataset2 é reservado para avaliação externa. Evite incluí-lo no conjunto de treino.</div>
        </div>
      ) : null}

      <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={loading || !valid} style={{ width: '100%', marginTop: 10 }}>
        {loading ? <Spinner /> : <GitMerge />} {loading ? 'A calcular…' : 'Pré-visualizar unificação'}
      </button>
      {!valid ? <div className="text-xs muted" style={{ marginTop: 6 }}>Seleccione pelo menos três datasets diferentes.</div> : null}
      {error ? <div className="alert alert-danger" style={{ marginTop: 10 }}><AlertTriangle /><div>{error}</div></div> : null}

      {preview ? (
        <div className="stack stack-3" style={{ marginTop: 12 }}>
          <div className="lab-grid">
            <div className="lab-stat"><b>{formatNumber(preview.afterBalance.total)}</b><span>Linhas finais</span></div>
            <div className="lab-stat"><b>{formatNumber(preview.duplicates)}</b><span>Duplicados</span></div>
            <div className="lab-stat"><b>{formatNumber(preview.afterBalance.human)}</b><span>Humanos</span></div>
            <div className="lab-stat"><b>{formatNumber(preview.afterBalance.ai)}</b><span>IA</span></div>
          </div>

          <div className="text-xs muted" style={{ lineHeight: 1.6 }}>
            Antes do equilíbrio: {formatNumber(preview.beforeBalance.total)} linhas
            ({formatNumber(preview.beforeBalance.human)} humanos, {formatNumber(preview.beforeBalance.ai)} IA).
            {' '}{preview.balanced ? 'O resultado fica equilibrado.' : 'Sem equilíbrio, mantém a proporção original.'}
            {' '}{formatNumber(preview.elapsedMs)} ms.
          </div>

          <div className="stack stack-2">
            {preview.datasets.map((item) => (
              <div key={item.id} className="panel" style={{ padding: '8px 10px' }}>
                <div className="spread" style={{ gap: 8 }}>
                  <b style={{ fontSize: 12 }}>{item.short}</b>
                  <span className="text-xs muted">{formatNumber(item.contributed)} de {formatNumber(item.available)}</span>
                </div>
                <div className="text-xs muted" style={{ marginTop: 3 }}>{formatNumber(item.duplicates)} duplicados removidos</div>
              </div>
            ))}
          </div>

          <div className="table-wrap" style={{ marginTop: 2 }}>
            <table className="data">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Classe</th>
                  <th>Origem</th>
                  <th>Texto</th>
                </tr>
              </thead>
              <tbody>
                {preview.sample.map((row) => (
                  <tr key={row.id}>
                    <td className="mono" style={{ fontSize: 10.5 }}>{row.id}</td>
                    <td>{row.label === 'ai' ? <Badge variant="ai">IA</Badge> : <Badge variant="human">Humano</Badge>}</td>
                    <td className="text-xs">{row.source}</td>
                    <td><div className="row-text">{truncate(row.text, 120)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="alert alert-success">
            <Check />
            <div>
              Pré-visualização em memória. O notebook D4 grava o resultado como <code className="mono">{output || 'dataset_unificado_novo.csv'}</code> em
              <code className="mono"> trabalho/data/</code>.
            </div>
          </div>
        </div>
      ) : null}

      <Link to="/dados" className="link" style={{ marginTop: 12 }}>Inspeccionar os datasets completos <ArrowRight /></Link>
    </LabShell>
  )
}


export function NotebookLab(props: LabProps) {
  const { notebook } = props
  if (notebook.id === 'data--descarregar_dataset') return <DownloadLab datasets={props.datasets} />
  if (notebook.id === 'data--descarregar_dataset_interactivo') return <DownloadLab datasets={props.datasets} interactive />
  if (notebook.id === 'data--preparar_dados') return <PrepareDataLab {...props} />
  if (notebook.id === 'data--unificar_datasets_interactivo') return <UnifyLab {...props} />
  if (notebook.id.startsWith('00')) return <DatasetPrepLab {...props} />
  if (notebook.id.startsWith('01')) {
    return <SubmissionLab {...props} allowed={['numpy_logistic', 'torch_bilstm']} title="1.ª submissão" />
  }
  if (notebook.id.startsWith('02')) {
    return <SubmissionLab {...props} allowed={['numpy_dnn', 'torch_bow']} title="2.ª submissão" />
  }
  if (notebook.id.startsWith('03')) return <EvaluationLab {...props} title="Validar qualquer modelo" />
  if (notebook.id.startsWith('04')) return <NumpyLab {...props} />
  if (notebook.id.startsWith('05')) return <TorchLab {...props} />
  if (notebook.id.startsWith('06')) return <ExternalLab {...props} />
  if (notebook.id.startsWith('07')) return <PipelineLab />
  if (notebook.id.startsWith('08')) return <StrategyLab />
  return (
    <LabShell title="Sem laboratório" description="Este notebook ainda não tem um widget associado." icon={<CircleDashed />}>
      <p className="text-sm muted">Consulte o conteúdo e as saídas reais nas células ao lado.</p>
    </LabShell>
  )
}

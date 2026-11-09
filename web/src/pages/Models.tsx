import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Blocks,
  BrainCircuit,
  Cpu,
  Layers,
  Network,
  Sparkles,
  Sigma,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatMetric, formatNumber } from '../lib/format'
import { Badge, ErrorState, LoadingBlock, Meter, PageHeader } from '../components/ui'
import type { ModelSummary } from '../lib/types'

const FRAMEWORKS = ['Todos', 'PyTorch', 'NumPy']

const SORTS = [
  { value: 'internal', label: 'F1 interno' },
  { value: 'external', label: 'F1 externo' },
  { value: 'name', label: 'Nome' },
  { value: 'params', label: 'Parâmetros' },
]

function ModelIcon({ model }: { model: ModelSummary }) {
  if (model.family === 'Recorrente') return <BrainCircuit />
  if (model.family === 'Atenção') return <Sparkles />
  if (model.family === 'Rede densa') return <Network />
  if (model.family === 'Embeddings') return <Blocks />
  return <Sigma />
}

export function Models() {
  const { data, error, loading, reload } = useAsync(() => api.models(), [])
  const [framework, setFramework] = useState('Todos')
  const [sort, setSort] = useState('internal')

  const models = useMemo(() => {
    const list = (data?.models || []).filter((model) => framework === 'Todos' || model.framework === framework)
    return [...list].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'params') return b.params - a.params
      if (sort === 'external') return (b.metrics.external?.f1 ?? 0) - (a.metrics.external?.f1 ?? 0)
      return (b.metrics.test?.f1 ?? 0) - (a.metrics.test?.f1 ?? 0)
    })
  }, [data, framework, sort])

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Arquitecturas" title="Modelos treinados" lead="A carregar as fichas dos modelos…" />
        <LoadingBlock rows={6} />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error || 'Não foi possível carregar os modelos.'} onRetry={reload} />
  }

  const allModels = data.models
  const bestInternal = [...allModels].sort((a, b) => (b.metrics.test?.f1 ?? 0) - (a.metrics.test?.f1 ?? 0))[0]
  const bestExternal = [...allModels].sort((a, b) => (b.metrics.external?.f1 ?? 0) - (a.metrics.external?.f1 ?? 0))[0]

  return (
    <div>
      <PageHeader
        eyebrow="Arquitecturas"
        title="Cinco formas de ler um texto"
        lead="Dois modelos implementados de raiz em NumPy e três redes neuronais em PyTorch. Cada ficha reúne métricas internas, avaliação externa, curvas de treino e os artefactos guardados no projecto."
        actions={
          <>
            <Link to="/comparar" className="btn btn-outline"><Cpu /> Comparar</Link>
            <Link to="/classificador" className="btn btn-primary"><Layers /> Testar com texto</Link>
          </>
        }
      />

      <div className="stat-strip">
        <div>
          <b>{allModels.length}</b>
          <span>Modelos</span>
        </div>
        <div>
          <b>{bestInternal.short}</b>
          <span>Melhor F1 interno · {formatMetric(bestInternal.metrics.test?.f1)}</span>
        </div>
        <div>
          <b>{bestExternal.short}</b>
          <span>Melhor F1 externo · {formatMetric(bestExternal.metrics.external?.f1)}</span>
        </div>
        <div>
          <b>{formatNumber(allModels.reduce((sum, model) => sum + model.params, 0))}</b>
          <span>Parâmetros no total</span>
        </div>
      </div>

      <div className="spread" style={{ margin: '22px 0 16px', flexWrap: 'wrap' }}>
        <div className="row row-wrap" style={{ gap: 7 }}>
          {FRAMEWORKS.map((item) => (
            <button
              key={item}
              type="button"
              className={`chip${framework === item ? ' active' : ''}`}
              onClick={() => setFramework(item)}
            >
              {item}
              <span className="text-xs" style={{ opacity: 0.6 }}>
                {item === 'Todos' ? allModels.length : allModels.filter((model) => model.framework === item).length}
              </span>
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="text-xs muted" style={{ fontWeight: 700 }}>Ordenar por</span>
          <select className="select input-sm" value={sort} onChange={(event) => setSort(event.target.value)} style={{ width: 160 }}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-3">
        {models.map((model, index) => {
          const internal = model.metrics.test?.f1
          const external = model.metrics.external?.f1
          return (
            <article key={model.id} className="model-card" data-tone={model.tone}>
              <div className="spread" style={{ alignItems: 'flex-start' }}>
                <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                  <span className="glyph"><ModelIcon model={model} /></span>
                  <div>
                    <h2 className="model-name">{model.name}</h2>
                    <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                      <Badge variant="tone" tone={model.tone}>{model.framework}</Badge>
                      <Badge variant="neutral">{model.family}</Badge>
                    </div>
                  </div>
                </div>
                <div className="model-rank">
                  #{String(index + 1).padStart(2, '0')}
                  <small>nesta vista</small>
                </div>
              </div>

              <p className="model-tagline">{model.tagline}</p>

              <div className="model-facts">
                <div className="model-fact">
                  <b>{formatMetric(internal)}</b>
                  <span>F1 interno</span>
                </div>
                <div className="model-fact">
                  <b>{formatMetric(external)}</b>
                  <span>F1 externo</span>
                </div>
                <div className="model-fact">
                  <b>{formatNumber(model.params)}</b>
                  <span>Parâmetros</span>
                </div>
                <div className="model-fact">
                  <b>{model.bestEpoch ? `Ép. ${model.bestEpoch}` : '—'}</b>
                  <span>Melhor época</span>
                </div>
              </div>

              <div className="stack stack-3">
                <div className="metric-row" data-tone={model.tone}>
                  <span className="metric-name">Interno</span>
                  <Meter value={internal} tone={model.tone} />
                  <span className="metric-value">{formatMetric(internal)}</span>
                </div>
                <div className="metric-row" data-tone={model.tone}>
                  <span className="metric-name">Externo</span>
                  <Meter value={external} tone={model.tone} />
                  <span className="metric-value">{formatMetric(external)}</span>
                </div>
              </div>

              <div className="spread" style={{ marginTop: 'auto', paddingTop: 4 }}>
                <span className="text-xs muted">{model.inputs}</span>
                <Link to={`/modelos/${model.id}`} className="link">
                  Abrir ficha <ArrowUpRight />
                </Link>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

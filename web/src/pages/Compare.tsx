import { Fragment, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, Info, Minus } from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatMetric, formatNumber, formatPercent } from '../lib/format'
import { Badge, EmptyState, ErrorState, LoadingBlock, Meter, PageHeader } from '../components/ui'
import { ComparisonRadar, ConfusionMatrix, ExternalBars } from '../components/charts'
import type { ModelSummary } from '../lib/types'

type Source = 'test' | 'external'

const METRIC_COLUMNS = [
  { key: 'f1', label: 'F1' },
  { key: 'accuracy', label: 'Exactidão' },
  { key: 'precision', label: 'Precisão' },
  { key: 'recall', label: 'Recall' },
] as const

export function Compare() {
  const { data, error, loading, reload } = useAsync(() => api.models(), [])
  const [params, setParams] = useSearchParams()
  const [source, setSource] = useState<Source>('test')

  const selectedIds = (params.get('modelos') || '').split(',').filter(Boolean)
  const selected = useMemo(() => {
    const all = data?.models || []
    if (!selectedIds.length) return all
    return all.filter((model) => selectedIds.includes(model.id))
  }, [data, selectedIds.join(',')])

  function toggle(model: ModelSummary) {
    const ids = selected.map((item) => item.id)
    const next = ids.includes(model.id) ? ids.filter((id) => id !== model.id) : [...ids, model.id]
    const nextParams = new URLSearchParams(params)
    if (!next.length) nextParams.delete('modelos')
    else nextParams.set('modelos', next.join(','))
    setParams(nextParams, { replace: true })
  }

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Comparação" title="Modelos lado a lado" lead="A carregar métricas…" />
        <LoadingBlock rows={7} />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error || 'Não foi possível carregar os modelos.'} onRetry={reload} />
  }

  const models = data.models
  const sorted = [...models].sort((a, b) => (b.metrics.external?.f1 ?? 0) - (a.metrics.external?.f1 ?? 0))

  return (
    <div>
      <PageHeader
        eyebrow="Comparação"
        title="Cinco modelos, duas provas"
        lead="Compare o desempenho na divisão interna e nos 93 textos reservados do docente. A diferença entre os dois conjuntos mostra a capacidade de generalização de cada arquitectura."
        actions={<Link to="/classificador" className="btn btn-primary">Testar com texto <ArrowRight /></Link>}
      />

      <div className="card card-body" style={{ marginBottom: 16 }}>
        <div className="spread" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div>
            <div className="eyebrow">Modelos em comparação</div>
            <p className="text-xs muted" style={{ marginTop: 3 }}>
              Seleccione até cinco modelos. A selecção fica guardada no endereço.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const next = new URLSearchParams(params)
              next.delete('modelos')
              setParams(next, { replace: true })
            }}
          >
            <Check /> Seleccionar todos
          </button>
        </div>
        <div className="model-picker" style={{ marginTop: 13 }}>
          {models.map((model) => {
            const on = selected.some((item) => item.id === model.id)
            return (
              <button
                key={model.id}
                type="button"
                className={`model-pick${on ? ' on' : ''}`}
                data-tone={model.tone}
                onClick={() => toggle(model)}
                aria-pressed={on}
              >
                <i />
                {model.short}
              </button>
            )
          })}
        </div>
      </div>

      {selected.length === 0 ? (
        <EmptyState
          title="Seleccione pelo menos um modelo"
          description="Use os chips acima para escolher que modelos comparar."
          action={
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const next = new URLSearchParams(params)
                next.delete('modelos')
                setParams(next, { replace: true })
              }}
            >
              Mostrar todos
            </button>
          }
          icon={<Info />}
        />
      ) : (
        <>
          <div className="split-2-1">
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Perfil de métricas</div>
                  <div className="card-sub">
                    {source === 'test' ? 'Divisão de teste interno' : 'Avaliação externa · dataset2'} · {selected.length} modelos
                  </div>
                </div>
                <div className="segmented">
                  <button type="button" className={source === 'test' ? 'active' : ''} onClick={() => setSource('test')}>
                    Interno
                  </button>
                  <button type="button" className={source === 'external' ? 'active' : ''} onClick={() => setSource('external')}>
                    Externo
                  </button>
                </div>
              </div>
              <div className="chart-box tall" style={{ padding: '14px 16px 18px' }}>
                <ComparisonRadar models={selected} source={source} />
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Ranking externo</div>
                  <div className="card-sub">F1 nos 93 textos reservados</div>
                </div>
                <Badge variant="amber">Tarefa 4</Badge>
              </div>
              <div className="chart-box" style={{ padding: '14px 8px 18px' }}>
                <ExternalBars models={sorted} />
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-head">
              <div>
                <div className="card-title">Tabela comparativa</div>
                <div className="card-sub">Valores arredondados a três casas decimais · a barra representa o F1</div>
              </div>
              <Badge variant="neutral">Interno / externo</Badge>
            </div>
            <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
              <table className="data">
                <thead>
                  <tr>
                    <th>Modelo</th>
                    <th>Framework</th>
                    {METRIC_COLUMNS.map((column) => (
                      <th key={column.key} colSpan={2} style={{ textAlign: 'center' }}>
                        {column.label}
                        <div style={{ fontSize: 8.5, fontWeight: 600, letterSpacing: '0.06em', marginTop: 2, color: 'var(--faint)' }}>
                          int · ext
                        </div>
                      </th>
                    ))}
                    <th style={{ textAlign: 'right' }}>Gap F1</th>
                    <th style={{ textAlign: 'right' }}>Parâmetros</th>
                  </tr>
                </thead>
                <tbody>
                  {models.map((model) => {
                    const isOn = selected.some((item) => item.id === model.id)
                    const test = model.metrics.test
                    const external = model.metrics.external
                    const gap = (test?.f1 ?? 0) - (external?.f1 ?? 0)
                    return (
                      <tr key={model.id} style={{ opacity: isOn ? 1 : 0.42 }}>
                        <td>
                          <div className="row" style={{ gap: 8 }}>
                            <i style={{ width: 7, height: 7, borderRadius: 999, background: `var(--c-${model.tone})`, flex: 'none' }} />
                            <div>
                              <div className="strong">{model.name}</div>
                              <div className="text-xs muted">{model.family}</div>
                            </div>
                          </div>
                        </td>
                        <td><Badge variant="tone" tone={model.tone}>{model.framework}</Badge></td>
                        {METRIC_COLUMNS.map((column) => (
                          <Fragment key={`${model.id}-${column.key}`}>
                            <td className="num">
                              <span style={{ color: 'var(--ink)' }}>{formatMetric(test?.[column.key])}</span>
                            </td>
                            <td className="num">
                              <span style={{ color: 'var(--muted)' }}>{formatMetric(external?.[column.key])}</span>
                            </td>
                          </Fragment>
                        ))}
                        <td className="num">
                          <span
                            className="row"
                            style={{
                              gap: 3,
                              justifyContent: 'flex-end',
                              color: gap > 0.25 ? 'var(--danger)' : gap > 0.12 ? 'var(--amber)' : 'var(--success)',
                              fontWeight: 700,
                            }}
                          >
                            {gap > 0.005 ? <ArrowDownRight style={{ width: 12 }} /> : gap < -0.005 ? <ArrowUpRight style={{ width: 12 }} /> : <Minus style={{ width: 12 }} />}
                            {Math.abs(gap * 100).toFixed(1)} pp
                          </span>
                        </td>
                        <td className="num">{formatNumber(model.params)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="section-head">
            <div>
              <h2 className="section-title">Matrizes externas</h2>
              <p className="section-sub">Onde cada modelo erra nos textos reservados do docente.</p>
            </div>
          </div>
          <div className="grid grid-3">
            {selected.map((model) => (
              <div key={model.id} className="card card-body" data-tone={model.tone}>
                <div className="spread" style={{ marginBottom: 12 }}>
                  <div>
                    <div className="strong" style={{ fontSize: 13 }}>{model.name}</div>
                    <div className="text-xs muted">F1 {formatMetric(model.metrics.external?.f1)}</div>
                  </div>
                  <Badge variant="tone" tone={model.tone}>{formatPercent(model.metrics.external?.accuracy, 1)}</Badge>
                </div>
                <ConfusionMatrix metrics={model.metrics.external} />
              </div>
            ))}
          </div>

          <div className="card card-body" style={{ marginTop: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>F1 externo · leitura rápida</div>
            <div className="grid grid-2" style={{ gap: 16 }}>
              {sorted.map((model) => (
                <div key={model.id} className="metric-row" data-tone={model.tone} style={{ gridTemplateColumns: '110px minmax(0, 1fr) 52px' }}>
                  <span className="metric-name" style={{ color: 'var(--ink)' }}>{model.short}</span>
                  <Meter value={model.metrics.external?.f1} tone={model.tone} />
                  <span className="metric-value">{formatMetric(model.metrics.external?.f1)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

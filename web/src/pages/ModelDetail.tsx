import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  BrainCircuit,
  Check,
  CircleSlash,
  Cpu,
  FileArchive,
  FlaskConical,
  Gauge,
  Network,
  Sparkles,
  Sigma,
  Target,
  Timer,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatBytes, formatMetric, formatNumber, formatPercent } from '../lib/format'
import { Badge, CopyButton, ErrorState, LoadingBlock, Meter } from '../components/ui'
import { ConfusionMatrix, LearningCurve, ModelMetricsChart } from '../components/charts'
import type { ModelSummary } from '../lib/types'

function Glyph({ model }: { model: ModelSummary }) {
  if (model.family === 'Recorrente') return <BrainCircuit />
  if (model.family === 'Atenção') return <Sparkles />
  if (model.family === 'Rede densa') return <Network />
  if (model.family === 'Embeddings') return <Blocks />
  return <Sigma />
}

export function ModelDetail() {
  const { id = '' } = useParams()
  const { data, error, loading, reload } = useAsync(() => api.model(id), [id])
  const [curve, setCurve] = useState<'loss' | 'accuracy'>('loss')

  if (loading) {
    return (
      <div className="stack stack-4">
        <div className="skeleton" style={{ height: 220, borderRadius: 22 }} />
        <LoadingBlock rows={6} />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="stack stack-4">
        <Link to="/modelos" className="link"><ArrowLeft /> Voltar aos modelos</Link>
        <ErrorState message={error || 'Modelo não encontrado.'} onRetry={reload} />
      </div>
    )
  }

  const model = data.model
  const test = model.metrics.test
  const external = model.metrics.external
  const best = Math.max(test?.f1 ?? 0, external?.f1 ?? 0)

  return (
    <div>
      <Link to="/modelos" className="link" style={{ marginBottom: 18 }}>
        <ArrowLeft /> Todos os modelos
      </Link>

      <section className="card fade-up" style={{ overflow: 'hidden' }}>
        <div
          style={{
            height: 4,
            background: `linear-gradient(90deg, var(--tone), color-mix(in srgb, var(--tone) 15%, transparent))`,
          }}
        />
        <div className="card-body" data-tone={model.tone}>
          <div className="spread" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div className="row" style={{ alignItems: 'flex-start', gap: 16, maxWidth: 780 }}>
              <span
                className="glyph"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 54,
                  height: 54,
                  borderRadius: 16,
                  background: 'var(--tone-soft)',
                  color: 'var(--tone-ink)',
                  flex: 'none',
                }}
              >
                <Glyph model={model} />
              </span>
              <div>
                <div className="row" style={{ gap: 7, flexWrap: 'wrap', marginBottom: 7 }}>
                  <Badge variant="tone" tone={model.tone}>{model.framework}</Badge>
                  <Badge variant="neutral">{model.family}</Badge>
                  <Badge variant="neutral">{model.inputs}</Badge>
                </div>
                <h1 className="page-title" style={{ fontSize: 'clamp(32px, 4vw, 48px)' }}>{model.name}</h1>
                <p className="page-lead" style={{ marginTop: 10 }}>{model.description}</p>
              </div>
            </div>
            <div className="row" style={{ gap: 9, flexWrap: 'wrap' }}>
              <Link to={`/classificador?modelo=${model.id}`} className="btn btn-primary">
                <FlaskConical /> Experimentar
              </Link>
              <Link to={`/comparar?modelos=${model.id}`} className="btn btn-outline">
                <Cpu /> Comparar
              </Link>
            </div>
          </div>
        </div>

        <div className="stat-strip" style={{ borderLeft: 0, borderRight: 0, borderBottom: 0, borderRadius: 0 }}>
          <div>
            <b>{formatMetric(test?.f1)}</b>
            <span>F1 interno</span>
          </div>
          <div>
            <b>{formatMetric(external?.f1)}</b>
            <span>F1 externo</span>
          </div>
          <div>
            <b>{formatMetric(test?.accuracy)}</b>
            <span>Exactidão interna</span>
          </div>
          <div>
            <b>{formatNumber(model.params)}</b>
            <span>Parâmetros</span>
          </div>
          <div>
            <b>{model.bestEpoch ? `Ép. ${model.bestEpoch}` : '—'}</b>
            <span>Melhor época</span>
          </div>
        </div>
      </section>

      <div className="split-2-1" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Métricas lado a lado</div>
              <div className="card-sub">Teste interno e avaliação externa no dataset2 reservado</div>
            </div>
            <Badge variant="accent">F1 máx. {formatMetric(best)}</Badge>
          </div>
          <div className="chart-box" style={{ padding: '14px 12px 18px' }}>
            <ModelMetricsChart model={model} />
          </div>
        </div>

        <div className="stack stack-4">
          <div className="card card-body">
            <div className="eyebrow">Ficha técnica</div>
            <div className="stack stack-4" style={{ marginTop: 12 }}>
              <div>
                <div className="text-xs muted" style={{ fontWeight: 700 }}>Arquitectura</div>
                <div className="text-sm" style={{ marginTop: 2 }}>{model.architecture}</div>
              </div>
              <div>
                <div className="text-xs muted" style={{ fontWeight: 700 }}>Treino</div>
                <div className="text-sm" style={{ marginTop: 2 }}>{model.training}</div>
              </div>
              <div>
                <div className="text-xs muted" style={{ fontWeight: 700 }}>Entrada</div>
                <div className="text-sm" style={{ marginTop: 2 }}>{model.inputs}</div>
              </div>
              <div>
                <div className="text-xs muted" style={{ fontWeight: 700 }}>Treinado em</div>
                <div className="mono text-xs" style={{ marginTop: 2 }}>{model.trainedOn}</div>
              </div>
              <div>
                <div className="text-xs muted" style={{ fontWeight: 700 }}>Pasta dos artefactos</div>
                <div className="row" style={{ marginTop: 4 }}>
                  <code className="mono text-xs truncate" style={{ flex: 1 }}>{model.path}</code>
                  <CopyButton text={model.path} label="" />
                </div>
              </div>
            </div>
          </div>

          <div className="card card-body" data-tone={model.tone}>
            <div className="eyebrow">Desempenho</div>
            <div className="stack stack-3" style={{ marginTop: 12 }}>
              {[
                { label: 'F1', value: test?.f1 },
                { label: 'Exactidão', value: test?.accuracy },
                { label: 'Precisão', value: test?.precision },
                { label: 'Recall', value: test?.recall },
              ].map((row) => (
                <div key={row.label} className="metric-row" data-tone={model.tone}>
                  <span className="metric-name">{row.label}</span>
                  <Meter value={row.value} tone={model.tone} />
                  <span className="metric-value">{formatMetric(row.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card card-body">
          <div className="spread" style={{ marginBottom: 14 }}>
            <div>
              <div className="card-title">Matriz de confusão · interno</div>
              <div className="card-sub">Limiar de decisão 0,5</div>
            </div>
            <Badge variant="neutral"><Target style={{ width: 12 }} /> {test ? formatNumber(test.tp + test.tn + test.fp + test.fn) : '—'} textos</Badge>
          </div>
          <ConfusionMatrix metrics={test} />
          {test ? (
            <div className="row" style={{ gap: 14, marginTop: 14, flexWrap: 'wrap' }}>
              <span className="text-xs muted">Precisão <b style={{ color: 'var(--ink)' }}>{formatPercent(test.precision)}</b></span>
              <span className="text-xs muted">Recall <b style={{ color: 'var(--ink)' }}>{formatPercent(test.recall)}</b></span>
              <span className="text-xs muted">Falsos positivos <b style={{ color: 'var(--danger)' }}>{test.fp}</b></span>
            </div>
          ) : null}
        </div>

        <div className="card card-body">
          <div className="spread" style={{ marginBottom: 14 }}>
            <div>
              <div className="card-title">Matriz de confusão · externo</div>
              <div className="card-sub">93 textos do docente, nunca vistos</div>
            </div>
            <Badge variant="neutral"><Target style={{ width: 12 }} /> {external ? formatNumber(external.tp + external.tn + external.fp + external.fn) : '—'} textos</Badge>
          </div>
          <ConfusionMatrix metrics={external} />
          {external ? (
            <div className="row" style={{ gap: 14, marginTop: 14, flexWrap: 'wrap' }}>
              <span className="text-xs muted">Precisão <b style={{ color: 'var(--ink)' }}>{formatPercent(external.precision)}</b></span>
              <span className="text-xs muted">Recall <b style={{ color: 'var(--ink)' }}>{formatPercent(external.recall)}</b></span>
              <span className="text-xs muted">Falsos positivos <b style={{ color: 'var(--danger)' }}>{external.fp}</b></span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 16, display: 'grid' }}>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Forças</div>
              <div className="card-sub">O que este modelo faz bem</div>
            </div>
            <Check style={{ color: 'var(--success)', width: 18 }} />
          </div>
          <div className="card-body stack stack-3">
            {model.strengths.map((item) => (
              <div key={item} className="row" style={{ alignItems: 'flex-start', gap: 9 }}>
                <Check style={{ width: 15, height: 15, color: 'var(--success)', marginTop: 3, flex: 'none' }} />
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Limitações</div>
              <div className="card-sub">Onde o modelo ainda falha</div>
            </div>
            <CircleSlash style={{ color: 'var(--amber)', width: 18 }} />
          </div>
          <div className="card-body stack stack-3">
            {model.limitations.map((item) => (
              <div key={item} className="row" style={{ alignItems: 'flex-start', gap: 9 }}>
                <CircleSlash style={{ width: 15, height: 15, color: 'var(--amber)', marginTop: 3, flex: 'none' }} />
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {model.history ? (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-head">
            <div>
              <div className="card-title">Curvas de aprendizagem</div>
              <div className="card-sub">Época a época, com a melhor época assinalada</div>
            </div>
            <div className="segmented">
              <button type="button" className={curve === 'loss' ? 'active' : ''} onClick={() => setCurve('loss')}>
                Perda
              </button>
              <button type="button" className={curve === 'accuracy' ? 'active' : ''} onClick={() => setCurve('accuracy')}>
                Exactidão
              </button>
            </div>
          </div>
          <div className="chart-box tall" style={{ padding: '14px 12px 18px' }}>
            <LearningCurve history={model.history} metric={curve} />
          </div>
        </div>
      ) : null}

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <div className="card-title">Artefactos guardados</div>
            <div className="card-sub">Ficheiros lidos directamente de <code className="mono" style={{ fontSize: 11 }}>{model.path}</code></div>
          </div>
          <Badge variant="neutral"><FileArchive style={{ width: 12 }} /> {(model.artifacts || []).length} ficheiros</Badge>
        </div>
        <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="data">
            <thead>
              <tr>
                <th>Ficheiro</th>
                <th style={{ textAlign: 'right' }}>Tamanho</th>
              </tr>
            </thead>
            <tbody>
              {(model.artifacts || []).map((artifact) => (
                <tr key={artifact.name}>
                  <td className="mono" style={{ fontSize: 11.5 }}>{artifact.name}</td>
                  <td className="num">{formatBytes(artifact.size)}</td>
                </tr>
              ))}
              {!(model.artifacts || []).length ? (
                <tr><td colSpan={2} className="muted">Sem artefactos listados.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <span className="kpi-icon" data-tone={model.tone} style={{ '--tone-soft': 'var(--surface)', flex: 'none' } as React.CSSProperties}>
          <Gauge />
        </span>
        <div style={{ flex: 1, minWidth: 220 }}>
          <b style={{ fontSize: 13.5 }}>Quer ver este modelo em acção?</b>
          <div className="text-xs muted">Cole um texto ou use um exemplo do dataset e compare a probabilidade com os outros modelos.</div>
        </div>
        <Link to={`/classificador?modelo=${model.id}`} className="btn btn-primary">
          Abrir classificador <ArrowRight />
        </Link>
      </div>

      <div className="row text-xs muted" style={{ marginTop: 18, gap: 14, flexWrap: 'wrap' }}>
        <span className="row" style={{ gap: 5 }}><Timer style={{ width: 13 }} /> {model.training}</span>
        <span className="row" style={{ gap: 5 }}><Target style={{ width: 13 }} /> Melhor época: {model.bestEpoch ?? '—'}</span>
      </div>
    </div>
  )
}

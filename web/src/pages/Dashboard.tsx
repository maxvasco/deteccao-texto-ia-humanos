import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Database,
  FlaskConical,
  GitCompareArrows,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatMetric, formatNumber, formatPercent } from '../lib/format'
import { Badge, ErrorState, LoadingBlock, Meter, SectionHead } from '../components/ui'
import { DatasetDonut, LeaderboardChart } from '../components/charts'
import type { Overview } from '../lib/types'

const PIPELINE = [
  { title: 'Recolha e limpeza', detail: 'Professor + 52k textos externos, sem duplicados, 26 576 por classe.' },
  { title: 'Representação', detail: 'TF-IDF de 1–2 gramas para NumPy; vocabulário de 5 000 tokens para PyTorch.' },
  { title: 'Cinco modelos', detail: 'Regressão logística, DNN, BoW + MLP, BiLSTM e Transformer.' },
  { title: 'Avaliação dupla', detail: 'Divisão interna estratificada e 93 textos reservados do docente.' },
]

export function Dashboard() {
  const { data, error, loading, reload } = useAsync<Overview>(() => api.overview(), [])

  if (loading) {
    return (
      <div className="stack stack-5">
        <div className="skeleton" style={{ height: 390, borderRadius: 30 }} />
        <div className="kpi-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton" style={{ height: 120, borderRadius: 16 }} />
          ))}
        </div>
        <LoadingBlock rows={5} />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error || 'Não foi possível carregar a visão geral.'} onRetry={reload} />
  }

  const bestInternal = data.models.find((model) => model.id === data.bestInternal.id)
  const bestExternal = data.models.find((model) => model.id === data.bestExternal.id)
  const totalParams = data.models.reduce((sum, model) => sum + (model.params || 0), 0)
  const sortedByExternal = [...data.models].sort(
    (a, b) => (b.metrics.external?.f1 ?? 0) - (a.metrics.external?.f1 ?? 0),
  )
  const topThree = sortedByExternal.slice(0, 3)

  return (
    <div>
      <section className="hero fade-up">
        <div className="hero-inner">
          <div>
            <div className="hero-kicker">
              <span className="tag">Grupo 4</span>
              Aprendizagem Profunda · {data.project.university}
            </div>
            <h1 className="hero-title">
              Texto humano ou <em>gerado por IA?</em>
            </h1>
            <p className="hero-lead">
              Um laboratório interactivo construído a partir do projecto final: cinco modelos reais, os seus
              números, os dados que os treinaram e a possibilidade de os desafiar com texto livre — sem alterar
              uma única linha do projecto original.
            </p>
            <div className="hero-actions">
              <Link to="/classificador" className="btn btn-primary btn-lg">
                <FlaskConical /> Experimentar classificador
              </Link>
              <Link to="/modelos" className="btn btn-outline btn-lg">
                Explorar os modelos <ArrowRight />
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <b>{formatMetric(data.bestInternal.f1)}</b>
                <span>F1 interno</span>
              </div>
              <div className="hero-stat">
                <b>{formatMetric(data.bestExternal.f1)}</b>
                <span>F1 externo</span>
              </div>
              <div className="hero-stat">
                <b>{formatNumber(data.data.trainingExamples)}</b>
                <span>Textos de treino</span>
              </div>
              <div className="hero-stat">
                <b>{formatNumber(totalParams)}</b>
                <span>Parâmetros</span>
              </div>
            </div>
          </div>

          <aside className="signal" aria-label="Melhor modelo no conjunto externo">
            <div className="signal-head">
              <span>Melhor generalização</span>
              <Badge variant="tone" tone={bestExternal?.tone}>
                {bestExternal?.framework}
              </Badge>
            </div>
            <div
              className="signal-ring"
              style={{ '--p': Math.round((data.bestExternal.f1 ?? 0) * 100) } as React.CSSProperties}
            >
              <div>
                <b>{formatMetric(data.bestExternal.f1)}</b>
                <span>F1 externo</span>
              </div>
            </div>
            <div className="signal-legend">
              <span>
                <i style={{ background: 'var(--accent)' }} /> {data.bestExternal.name}
              </span>
              <span>
                <i style={{ background: 'var(--surface-3)' }} /> {data.data.externalExamples} textos
              </span>
            </div>
            <div className="divider" style={{ margin: '16px 0 12px' }} />
            <div className="stack stack-3">
              {topThree.map((model) => (
                <div key={model.id}>
                  <div className="spread" style={{ marginBottom: 5 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700 }}>{model.short}</span>
                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                      {formatMetric(model.metrics.external?.f1)}
                    </span>
                  </div>
                  <Meter value={model.metrics.external?.f1} tone={model.tone} />
                </div>
              ))}
            </div>
            <Link to="/comparar" className="link" style={{ marginTop: 14 }}>
              Comparar todos <ArrowRight />
            </Link>
          </aside>
        </div>
      </section>

      <div className="kpi-grid" style={{ marginTop: 18 }}>
        <div className="kpi" data-tone="teal">
          <div className="kpi-top">
            <span className="kpi-icon"><Layers /></span>
            <Badge variant="neutral">NumPy + PyTorch</Badge>
          </div>
          <div className="kpi-value">{data.models.length}</div>
          <div className="kpi-label">Modelos treinados</div>
          <div className="kpi-foot">Duas implementações de raiz e três redes neuronais</div>
        </div>
        <div className="kpi" data-tone="amber">
          <div className="kpi-top">
            <span className="kpi-icon"><Database /></span>
            <Badge variant="neutral">Equilibrado</Badge>
          </div>
          <div className="kpi-value">{formatNumber(data.data.trainingExamples)}</div>
          <div className="kpi-label">Exemplos de treino</div>
          <div className="kpi-foot">
            {formatNumber(data.data.trainingHuman)} humanos · {formatNumber(data.data.trainingAi)} IA
          </div>
        </div>
        <div className="kpi" data-tone="indigo">
          <div className="kpi-top">
            <span className="kpi-icon"><Target /></span>
            <Badge variant="neutral">Tarefa 4</Badge>
          </div>
          <div className="kpi-value">{formatNumber(data.data.externalExamples)}</div>
          <div className="kpi-label">Textos de avaliação externa</div>
          <div className="kpi-foot">Nunca vistos durante o treino · {data.data.externalHuman} H / {data.data.externalAi} IA</div>
        </div>
        <div className="kpi" data-tone="rose">
          <div className="kpi-top">
            <span className="kpi-icon"><TrendingUp /></span>
            <Badge variant="neutral">Interno</Badge>
          </div>
          <div className="kpi-value">{formatMetric(data.bestInternal.f1)}</div>
          <div className="kpi-label">Melhor F1 no teste</div>
          <div className="kpi-foot">{data.bestInternal.name} · divisão estratificada 80/20</div>
        </div>
      </div>

      <SectionHead
        title="Quem acerta mais?"
        subtitle="F1 no conjunto de teste interno e nos 93 textos reservados do docente."
        action={
          <Link to="/comparar" className="link">
            Comparação detalhada <ArrowRight />
          </Link>
        }
      />
      <div className="grid-dash">
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">F1 por modelo</div>
              <div className="card-sub">Interno vs. externo</div>
            </div>
            <Badge variant="neutral">F1-score</Badge>
          </div>
          <div className="chart-box" style={{ padding: '14px 12px 18px', height: 330 }}>
            <LeaderboardChart models={data.models} />
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Destaque externo</div>
              <div className="card-sub">{bestExternal?.tagline}</div>
            </div>
            <Badge variant="tone" tone={bestExternal?.tone}>
              Top 1
            </Badge>
          </div>
          <div className="card-body stack stack-4">
            <div>
              <div className="eyebrow">Modelo</div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 600, marginTop: 4 }}>
                {bestExternal?.name}
              </h3>
              <p className="text-sm muted" style={{ marginTop: 4 }}>
                {bestExternal?.architecture}
              </p>
            </div>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <div className="panel">
                <div className="eyebrow">F1 externo</div>
                <div className="kpi-value" style={{ fontSize: 28, marginTop: 6 }}>
                  {formatMetric(data.bestExternal.f1)}
                </div>
              </div>
              <div className="panel">
                <div className="eyebrow">F1 interno</div>
                <div className="kpi-value" style={{ fontSize: 28, marginTop: 6 }}>
                  {formatMetric(bestExternal?.metrics.test?.f1)}
                </div>
              </div>
            </div>
            <div className="stack stack-3">
              <div className="metric-row" data-tone={bestExternal?.tone}>
                <span className="metric-name">Precisão</span>
                <Meter value={bestExternal?.metrics.external?.precision} tone={bestExternal?.tone} />
                <span className="metric-value">{formatMetric(bestExternal?.metrics.external?.precision)}</span>
              </div>
              <div className="metric-row" data-tone={bestExternal?.tone}>
                <span className="metric-name">Recall</span>
                <Meter value={bestExternal?.metrics.external?.recall} tone={bestExternal?.tone} />
                <span className="metric-value">{formatMetric(bestExternal?.metrics.external?.recall)}</span>
              </div>
              <div className="metric-row" data-tone={bestExternal?.tone}>
                <span className="metric-name">Exactidão</span>
                <Meter value={bestExternal?.metrics.external?.accuracy} tone={bestExternal?.tone} />
                <span className="metric-value">{formatMetric(bestExternal?.metrics.external?.accuracy)}</span>
              </div>
            </div>
            <Link to={`/modelos/${data.bestExternal.id}`} className="btn btn-outline" style={{ width: '100%' }}>
              Abrir ficha do modelo <ArrowRight />
            </Link>
          </div>
        </div>
      </div>

      <div className="split-2-1" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">O caminho dos dados</div>
              <div className="card-sub">Da recolha à avaliação externa, em quatro passos.</div>
            </div>
            <Badge variant="neutral"><Boxes style={{ width: 12 }} /> Pipeline</Badge>
          </div>
          <div className="card-body">
            <div className="grid grid-4" style={{ gap: 12 }}>
              {PIPELINE.map((step, index) => (
                <div key={step.title} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span className="mono text-xs" style={{ color: 'var(--accent)', fontWeight: 700 }}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <b style={{ fontSize: 12.5 }}>{step.title}</b>
                  <span className="text-xs muted" style={{ lineHeight: 1.5 }}>{step.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Composição do treino</div>
              <div className="card-sub">{data.data.trainingExamples.toLocaleString('pt-PT')} textos equilibrados</div>
            </div>
          </div>
          <div className="card-body">
            <DatasetDonut human={data.data.trainingHuman} ai={data.data.trainingAi} />
            <div className="divider" />
            <div className="spread text-sm">
              <span className="muted">Equilíbrio entre classes</span>
              <strong>{formatPercent(Math.min(data.data.trainingHuman, data.data.trainingAi) / Math.max(data.data.trainingHuman, data.data.trainingAi), 0)}</strong>
            </div>
            <div className="spread text-sm" style={{ marginTop: 8 }}>
              <span className="muted">Total de palavras</span>
              <strong className="mono" style={{ fontSize: 11 }}>≈ 5,4 M</strong>
            </div>
            <Link to="/dados" className="btn btn-soft btn-sm" style={{ width: '100%', marginTop: 16 }}>
              <Database /> Explorar datasets
            </Link>
          </div>
        </div>
      </div>

      <SectionHead
        title="Bases de dados"
        subtitle="Cada conjunto tem um papel distinto no projecto. Abra a grelha para filtrar e ler os textos."
        action={<Link to="/dados" className="link">Ver todos <ArrowRight /></Link>}
      />
      <div className="grid grid-3">
        {data.datasets.slice(0, 6).map((dataset) => (
          <Link
            key={dataset.id}
            to={`/dados?dataset=${dataset.id}`}
            className="panel"
            data-tone={dataset.tone}
            style={{ display: 'block', transition: 'border-color 180ms, transform 180ms' }}
          >
            <div className="spread" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="row" style={{ gap: 8 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 3,
                      background: 'var(--tone)',
                    }}
                  />
                  <b style={{ fontSize: 14 }}>{dataset.short}</b>
                </div>
                <div className="text-xs muted" style={{ marginTop: 3 }}>{dataset.role}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="serif" style={{ fontSize: 24, lineHeight: 1 }}>
                  {dataset.total > 999 ? `${(dataset.total / 1000).toFixed(1)}k` : dataset.total}
                </div>
                <div className="text-xs muted">textos</div>
              </div>
            </div>
            <div className="row" style={{ gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
              <span className="tag">H {dataset.counts.human}</span>
              <span className="tag">IA {dataset.counts.ai}</span>
              {dataset.counts.unlabeled ? <span className="tag">Sem rótulo {dataset.counts.unlabeled}</span> : null}
            </div>
          </Link>
        ))}
      </div>

      <SectionHead
        title="Percursos guiados"
        subtitle="Os notebooks do projecto transformados em páginas com laboratórios interactivos."
        action={<Link to="/notebooks" className="link">Abrir todos <ArrowRight /></Link>}
      />
      <div className="grid grid-3">
        {[
          { to: '/notebooks/04_analise_e_treino_numpy', icon: Sparkles, tone: 'cyan', label: '04', title: 'Análise e treino NumPy', text: 'TF-IDF, descida de gradiente e modelos escritos à mão.' },
          { to: '/notebooks/05_treino_pytorch_e_submissao', icon: Layers, tone: 'rose', label: '05', title: 'Treino PyTorch', text: 'BoW, BiLSTM e Transformer com curvas de aprendizagem reais.' },
          { to: '/notebooks/06_tarefa4_avaliacao', icon: Target, tone: 'amber', label: '06', title: 'Tarefa 4 · avaliação', text: 'Métricas externas, matrizes de confusão e submissões.' },
        ].map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.to} to={item.to} className="notebook-card" data-tone={item.tone}>
              <div className="spread">
                <span className="nb-number">{item.label}</span>
                <Icon style={{ width: 18, height: 18, color: 'var(--tone)' }} />
              </div>
              <h3>{item.title}</h3>
              <p className="text-sm muted">{item.text}</p>
              <span className="link" style={{ marginTop: 'auto' }}>
                <BookOpen /> Abrir percurso
              </span>
            </Link>
          )
        })}
      </div>

      <div className="card" style={{ marginTop: 28 }}>
        <div className="card-body split-2-1" style={{ alignItems: 'center', gap: 28 }}>
          <div>
            <div className="eyebrow accent">Tudo ligado ao projecto</div>
            <h2 className="section-title" style={{ marginTop: 6 }}>Uma interface, cinco modelos reais</h2>
            <p className="text-sm muted" style={{ marginTop: 8, maxWidth: '62ch' }}>
              As previsões e métricas desta aplicação são calculadas pelo código e pelos artefactos que vivem em{' '}
              <code className="mono" style={{ fontSize: 11.5 }}>trabalho/</code>. A aplicação lê os ficheiros em tempo
              real e mantém um processo Python isolado para a inferência — o projecto permanece intocado.
            </p>
          </div>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Link to="/classificador" className="btn btn-primary"><Upload /> Classificar texto</Link>
            <Link to="/comparar" className="btn btn-outline"><GitCompareArrows /> Comparar</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

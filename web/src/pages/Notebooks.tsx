import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Clock, Code2, Database, Layers3, Sparkles, Text } from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatNumber } from '../lib/format'
import { Badge, ErrorState, LoadingBlock, PageHeader } from '../components/ui'
import type { NotebookSummary } from '../lib/types'

const LEVELS = ['Todos', 'Iniciante', 'Intermédio', 'Avançado']

const SECTIONS = [
  {
    id: 'Dados',
    title: 'Preparação de dados',
    lead: 'Descarregar, normalizar e unificar os CSV que alimentam o treino.',
  },
  {
    id: 'Modelação',
    title: 'Modelação e avaliação',
    lead: 'Treinar, validar e comparar os cinco modelos do projecto.',
  },
] as const

function NotebookCard({ notebook }: { notebook: NotebookSummary }) {
  return (
    <Link to={`/notebooks/${notebook.id}`} className="notebook-card" data-tone={notebook.tone}>
      <div className="spread">
        <span className="nb-number">{notebook.number}</span>
        <Badge variant="tone" tone={notebook.tone}>{notebook.level}</Badge>
      </div>
      <h3>{notebook.title}</h3>
      <p className="text-sm muted" style={{ lineHeight: 1.55 }}>{notebook.description}</p>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        {notebook.tags.map((tag) => (
          <span key={tag} className="tag">{tag}</span>
        ))}
      </div>
      <div className="notebook-meta">
        <span><Clock />{notebook.duration}</span>
        <span><Code2 />{notebook.codeCells} células</span>
        <span><Text />{notebook.steps} secções</span>
      </div>
      <span className="link" style={{ marginTop: 'auto' }}>
        Abrir percurso <ArrowRight />
      </span>
    </Link>
  )
}

export function Notebooks() {
  const { data, error, loading, reload } = useAsync(() => api.notebooks(), [])
  const [level, setLevel] = useState('Todos')

  const notebooks = useMemo(
    () => (data?.notebooks || []).filter((item) => level === 'Todos' || item.level === level),
    [data, level],
  )

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Aprender" title="Notebooks interactivos" lead="A carregar os percursos…" />
        <LoadingBlock rows={7} />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error || 'Não foi possível carregar os notebooks.'} onRetry={reload} />
  }

  const all = data.notebooks
  const dataNotebooks = all.filter((item) => item.category === 'Dados')
  const codeCells = all.reduce((sum, item) => sum + item.codeCells, 0)

  return (
    <div>
      <PageHeader
        eyebrow="Aprender"
        title="Do notebook à página"
        lead="Todos os notebooks do projecto, incluindo os de preparação de dados em data/, foram convertidos em páginas navegáveis. Cada página mostra o código, as saídas reais e um laboratório que usa os modelos e os dados do trabalho."
        actions={<Link to="/documentacao" className="btn btn-outline"><BookOpen /> Ler o relatório</Link>}
      />

      <div className="stat-strip">
        <div><b>{all.length}</b><span>Percursos</span></div>
        <div><b>{dataNotebooks.length}</b><span>Notebooks de dados</span></div>
        <div><b>{formatNumber(codeCells)}</b><span>Células de código</span></div>
        <div><b>{all.length}</b><span>Laboratórios activos</span></div>
      </div>

      <div className="spread" style={{ margin: '22px 0 16px', flexWrap: 'wrap' }}>
        <div className="row row-wrap" style={{ gap: 7 }}>
          {LEVELS.map((item) => (
            <button key={item} type="button" className={`chip${level === item ? ' active' : ''}`} onClick={() => setLevel(item)}>
              {item}
            </button>
          ))}
        </div>
        <span className="text-xs muted">
          <Sparkles style={{ width: 13, verticalAlign: -2, marginRight: 4 }} />
          Cada percurso inclui um widget para experimentar
        </span>
      </div>

      {SECTIONS.map((section) => {
        const items = notebooks.filter((notebook) => notebook.category === section.id)
        if (!items.length) return null
        return (
          <section key={section.id} style={{ marginTop: 26 }}>
            <div className="spread" style={{ alignItems: 'flex-end', gap: 14, marginBottom: 14, flexWrap: 'wrap' }}>
              <div>
                <div className="eyebrow row" style={{ gap: 6 }}>
                  {section.id === 'Dados' ? <Database style={{ width: 13 }} /> : <Layers3 style={{ width: 13 }} />}
                  {section.id}
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, margin: '4px 0 2px' }}>{section.title}</h2>
                <p className="text-sm muted" style={{ margin: 0 }}>{section.lead}</p>
              </div>
              <Badge variant="neutral">{items.length} percursos</Badge>
            </div>
            <div className="notebook-grid">
              {items.map((notebook) => <NotebookCard key={notebook.id} notebook={notebook} />)}
            </div>
          </section>
        )
      })}

      {notebooks.length === 0 ? (
        <div className="empty">
          <div className="empty-icon"><Layers3 /></div>
          <strong>Sem percursos neste nível</strong>
          <p className="text-sm">Experimente escolher “Todos”.</p>
        </div>
      ) : null}
    </div>
  )
}

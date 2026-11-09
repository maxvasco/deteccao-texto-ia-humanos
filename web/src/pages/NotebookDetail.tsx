import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  FileCode2,
  FlaskConical,
  ListTree,
  Route,
  Sparkles,
  TerminalSquare,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatBytes, formatNumber } from '../lib/format'
import { Badge, CopyButton, ErrorState, LoadingBlock } from '../components/ui'
import { Markdown, extractHeadings } from '../components/Markdown'
import { NotebookLab } from '../components/NotebookLab'
import type { Notebook, NotebookCell as Cell } from '../lib/types'

function CodeCell({ cell }: { cell: Cell }) {
  const [open, setOpen] = useState(true)
  const lines = cell.source.replace(/\n$/, '').split('\n')

  return (
    <div className="nb-cell">
      <div className="nb-cell-head">
        <span className="row" style={{ gap: 7 }}>
          <TerminalSquare style={{ width: 13, height: 13 }} />
          {cell.executionCount != null ? `In [${cell.executionCount}]` : 'código'}
        </span>
        <div className="row" style={{ gap: 6 }}>
          {cell.outputs.length ? (
            <button type="button" className="copy-btn" onClick={() => setOpen((value) => !value)}>
              {open ? <ChevronUp /> : <ChevronDown />}
              {open ? 'Ocultar saída' : `Saída (${cell.outputs.length})`}
            </button>
          ) : null}
          <CopyButton text={cell.source} label="Copiar" />
        </div>
      </div>
      <pre className="nb-code">
        {lines.map((line, index) => (
          <div key={index}>
            <span className="ln">{index + 1}</span>
            {line || ' '}
          </div>
        ))}
      </pre>
      {open && cell.outputs.length ? (
        <div className="nb-outputs">
          {cell.outputs.map((output, index) => {
            if (output.type === 'image') return <img key={index} src={output.content} alt="Saída do notebook" loading="lazy" />
            return (
              <pre key={index} className={output.type === 'error' ? 'nb-output-err' : undefined}>
                {output.content}
              </pre>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function stripTitle(source: string): string {
  return source.replace(/^#\s+.*(\r?\n)?/, '').trimStart()
}

export function NotebookDetail() {
  const { id = '' } = useParams()
  const notebook = useAsync(() => api.notebook(id), [id])
  const models = useAsync(() => api.models(), [])
  const datasets = useAsync(() => api.datasets(), [])
  const [showAll, setShowAll] = useState(true)

  const data = notebook.data?.notebook

  const markdown = useMemo(() => {
    if (!data) return ''
    return data.cells
      .filter((cell) => cell.type === 'markdown')
      .map((cell, index) => (index === 0 ? stripTitle(cell.source) : cell.source))
      .join('\n\n')
  }, [data])

  const headings = useMemo(() => extractHeadings(markdown, 3), [markdown])

  if (notebook.loading) {
    return (
      <div className="stack stack-4">
        <div className="skeleton" style={{ height: 140, borderRadius: 22 }} />
        <LoadingBlock rows={8} />
      </div>
    )
  }

  if (notebook.error || !data) {
    return (
      <div className="stack stack-4">
        <Link to="/notebooks" className="link"><ArrowLeft /> Voltar aos notebooks</Link>
        <ErrorState message={notebook.error || 'Notebook não encontrado.'} onRetry={notebook.reload} />
      </div>
    )
  }

  function scrollTo(anchor: string) {
    const element = document.getElementById(anchor)
    if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const number = data.number || data.id.slice(0, 2)

  return (
    <div>
      <Link to="/notebooks" className="link" style={{ marginBottom: 18 }}>
        <ArrowLeft /> Todos os percursos
      </Link>

      <header className="card card-body fade-up" data-tone={data.tone} style={{ marginBottom: 20, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: '0 0 auto 0', height: 3, background: 'var(--tone)' }} />
        <div className="spread" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
          <div style={{ maxWidth: 820 }}>
            <div className="row" style={{ gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <span className="nb-number">{number}</span>
              <Badge variant="tone" tone={data.tone}>{data.level}</Badge>
              <Badge variant="neutral">{data.category}</Badge>
              <Badge variant="neutral">{data.duration}</Badge>
            </div>
            <h1 className="page-title" style={{ fontSize: 'clamp(30px, 3.6vw, 44px)' }}>{data.title}</h1>
            <p className="page-lead" style={{ marginTop: 9 }}>{data.description}</p>
            <div className="row" style={{ gap: 6, marginTop: 14, flexWrap: 'wrap' }}>
              {data.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}
            </div>
          </div>
          <div className="stack stack-2" style={{ alignItems: 'flex-end' }}>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAll((value) => !value)}>
                {showAll ? <ChevronUp /> : <ChevronDown />} {showAll ? 'Ocultar destaques' : 'Mostrar destaques'}
              </button>
              <Link to="/classificador" className="btn btn-primary btn-sm"><FlaskConical /> Classificador</Link>
            </div>
            <div className="text-xs muted mono">{data.file}</div>
            <div className="text-xs muted">{formatBytes(data.sizeBytes)} · {data.codeCells} células de código</div>
          </div>
        </div>
      </header>

      <div className="notebook-shell">
        <div>
          {showAll ? (
            <div className="alert alert-success" style={{ marginBottom: 18 }}>
              <Sparkles />
              <div>
                <b>Laboratório interactivo disponível.</b> O painel lateral executa os modelos e lê os datasets do
                projecto. As células abaixo preservam o código e as saídas originais do notebook.
              </div>
            </div>
          ) : null}

          <div className="nb-stream">
            {data.cells.map((cell, index) => {
              if (cell.type === 'markdown') {
                const source = index === 0 ? stripTitle(cell.source) : cell.source
                if (!source.trim()) return null
                return (
                  <div key={cell.id} className="nb-step">
                    <div className="nb-step-label">
                      <BookOpen style={{ width: 12, height: 12 }} /> Texto · célula {cell.index + 1}
                    </div>
                    <div className="nb-markdown">
                      <Markdown content={source} />
                    </div>
                  </div>
                )
              }
              if (cell.type === 'code') {
                return (
                  <div key={cell.id} className="nb-step">
                    <div className="nb-step-label">
                      <Code2 style={{ width: 12, height: 12 }} /> Código · célula {cell.index + 1}
                    </div>
                    <CodeCell cell={cell} />
                  </div>
                )
              }
              return null
            })}
          </div>

          <div className="row" style={{ marginTop: 8, gap: 10, flexWrap: 'wrap' }}>
            <Link to="/notebooks" className="btn btn-outline"><ArrowLeft /> Percursos</Link>
            <Link to="/documentacao" className="btn btn-ghost"><FileCode2 /> Documentação</Link>
          </div>
        </div>

        <aside className="notebook-aside">
          {models.data && datasets.data ? (
            <NotebookLab notebook={data} models={models.data.models} datasets={datasets.data.datasets} />
          ) : (
            <div className="card"><LoadingBlock rows={4} /></div>
          )}

          {headings.length ? (
            <div className="card">
              <div className="card-head" style={{ padding: '14px 16px' }}>
                <div>
                  <div className="card-title" style={{ fontSize: 13 }}>Neste percurso</div>
                  <div className="card-sub">{headings.length} secções</div>
                </div>
                <ListTree style={{ width: 16, color: 'var(--muted)' }} />
              </div>
              <div className="nb-toc" style={{ padding: 8 }}>
                {headings.map((heading, index) => (
                  <button
                    key={`${heading.id}-${index}`}
                    type="button"
                    className={heading.level === 2 ? 'lvl-2' : heading.level === 3 ? 'lvl-3' : ''}
                    onClick={() => scrollTo(heading.id)}
                  >
                    {heading.text}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="card card-body">
            <div className="eyebrow">Ficha do notebook</div>
            <div className="stack stack-2" style={{ marginTop: 10 }}>
              <div className="spread text-sm"><span className="muted">Identificador</span><span className="mono text-xs">{data.id}</span></div>
              <div className="spread text-sm"><span className="muted">Código</span><span>{data.codeCells} células</span></div>
              <div className="spread text-sm"><span className="muted">Texto</span><span>{data.markdownCells} células</span></div>
              <div className="spread text-sm"><span className="muted">Nível</span><span>{data.level}</span></div>
              <div className="spread text-sm"><span className="muted">Duração</span><span>{data.duration}</span></div>
              <div className="spread text-sm"><span className="muted">Tamanho</span><span>{formatBytes(data.sizeBytes)}</span></div>
            </div>
            <div className="divider" />
            <button type="button" className="link" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <Route /> Voltar ao topo <ArrowRight />
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

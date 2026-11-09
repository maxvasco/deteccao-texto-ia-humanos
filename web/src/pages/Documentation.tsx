import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowUp,
  BookOpen,
  ChevronDown,
  Copy,
  FileText,
  Gauge,
  Lightbulb,
  ListTree,
  Presentation,
  ScrollText,
  Search,
  Sparkles,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatBytes } from '../lib/format'
import { Badge, CopyButton, ErrorState, LoadingBlock, PageHeader } from '../components/ui'
import { Markdown, extractHeadings } from '../components/Markdown'
import type { DocSummary } from '../lib/types'

const DOC_ICONS: Record<string, typeof FileText> = {
  relatorio: ScrollText,
  arquitectura: Gauge,
  guia_passo_a_passo: ListTree,
  guia_pratico_detalhado: BookOpen,
  guia_de_conceitos: Lightbulb,
  guia_apresentacao: Presentation,
}

export function Documentation() {
  const [params, setParams] = useSearchParams()
  const docs = useAsync(() => api.docs(), [])
  const docId = params.get('doc') || docs.data?.docs[0]?.id || 'relatorio'
  const doc = useAsync(() => api.doc(docId), [docId])
  const [filter, setFilter] = useState('')

  useEffect(() => {
    if (!docs.data) return
    const exists = docs.data.docs.some((item) => item.id === docId)
    if (!exists && docs.data.docs[0]) {
      const next = new URLSearchParams(params)
      next.set('doc', docs.data.docs[0].id)
      setParams(next, { replace: true })
    }
  }, [docs.data, docId, params, setParams])

  const headings = useMemo(() => (doc.data ? extractHeadings(doc.data.doc.content, 2) : []), [doc.data])
  const filteredDocs = (docs.data?.docs || []).filter((item) =>
    `${item.name} ${item.description}`.toLowerCase().includes(filter.trim().toLowerCase()),
  )

  function selectDoc(item: DocSummary) {
    const next = new URLSearchParams(params)
    next.set('doc', item.id)
    setParams(next)
  }

  function scrollTo(anchor: string) {
    document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (docs.loading) {
    return (
      <div>
        <PageHeader eyebrow="Documentação" title="Documentos do projecto" lead="A carregar o índice…" />
        <LoadingBlock rows={7} />
      </div>
    )
  }

  if (docs.error || !docs.data) {
    return <ErrorState message={docs.error || 'Não foi possível carregar a documentação.'} onRetry={docs.reload} />
  }

  const current = docs.data.docs.find((item) => item.id === docId)

  return (
    <div>
      <PageHeader
        eyebrow="Documentação"
        title="O trabalho, por dentro"
        lead="O relatório científico, a arquitectura, os guias e o glossário do projecto — renderizados directamente a partir dos ficheiros Markdown."
        actions={
          <div className="row" style={{ gap: 8 }}>
            <Badge variant="neutral">{docs.data.docs.length} documentos</Badge>
            <Badge variant="accent"><Sparkles style={{ width: 11 }} /> Markdown</Badge>
          </div>
        }
      />

      <div className="docs-layout">
        <aside className="docs-nav">
          <div className="searchable" style={{ marginBottom: 8 }}>
            <Search />
            <input
              className="input input-sm"
              placeholder="Filtrar documentos…"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              aria-label="Filtrar documentos"
            />
          </div>
          {filteredDocs.map((item) => {
            const Icon = DOC_ICONS[item.id] || FileText
            return (
              <button
                key={item.id}
                type="button"
                className={`docs-nav-item${item.id === docId ? ' active' : ''}`}
                data-tone={item.tone}
                onClick={() => selectDoc(item)}
              >
                <span className="dn-icon"><Icon /></span>
                <span style={{ minWidth: 0 }}>
                  <b>{item.name}</b>
                  <span>{item.description}</span>
                </span>
              </button>
            )
          })}
          {filteredDocs.length === 0 ? <div className="text-xs muted" style={{ padding: 12 }}>Sem documentos.</div> : null}
        </aside>

        <article className="docs-reader">
          {doc.loading ? (
            <LoadingBlock rows={10} />
          ) : doc.error || !doc.data ? (
            <ErrorState message={doc.error || 'Documento não encontrado.'} onRetry={doc.reload} />
          ) : (
            <>
              <div className="doc-toolbar">
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div className="eyebrow accent" data-tone={doc.data.doc.tone}>{current?.name || 'Documento'}</div>
                  <p className="text-xs muted" style={{ marginTop: 3 }}>{current?.description}</p>
                </div>
                <span className="text-xs muted mono">{current?.file}{current ? ` · ${formatBytes(current.size)}` : ''}</span>
                <CopyButton text={doc.data.doc.content} label="Copiar Markdown" />
                <button
                  type="button"
                  className="icon-btn"
                  title="Voltar ao topo"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  aria-label="Voltar ao topo"
                >
                  <ArrowUp style={{ width: 16 }} />
                </button>
              </div>

              {headings.length > 3 ? (
                <details className="panel" style={{ marginBottom: 24, padding: '10px 14px' }}>
                  <summary style={{ cursor: 'pointer', fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>
                    Índice do documento · {headings.length} secções
                  </summary>
                  <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    {headings.map((heading, index) => (
                      <button
                        key={`${heading.id}-${index}`}
                        type="button"
                        className="tag"
                        style={{ cursor: 'pointer', background: 'var(--surface)', color: 'var(--ink-soft)' }}
                        onClick={() => scrollTo(heading.id)}
                      >
                        {heading.text}
                      </button>
                    ))}
                  </div>
                </details>
              ) : null}

              <Markdown content={doc.data.doc.content} />
            </>
          )}
        </article>
      </div>
    </div>
  )
}

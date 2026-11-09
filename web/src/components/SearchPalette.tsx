import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Database,
  FileText,
  FlaskConical,
  Layers,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { api } from '../lib/api'
import { useDebounced } from '../lib/hooks'
import type { SearchResult } from '../lib/types'

const TYPE_META: Record<SearchResult['type'], { icon: typeof Layers; label: string }> = {
  model: { icon: Layers, label: 'Modelos' },
  dataset: { icon: Database, label: 'Datasets' },
  notebook: { icon: BookOpen, label: 'Notebooks' },
  doc: { icon: FileText, label: 'Documentação' },
}

const QUICK_LINKS: SearchResult[] = [
  { type: 'model', id: 'models', title: 'Todos os modelos', subtitle: 'Métricas e artefactos', href: '/modelos' },
  { type: 'model', id: 'compare', title: 'Comparar modelos', subtitle: 'Lado a lado', href: '/comparar' },
  { type: 'dataset', id: 'data', title: 'Explorar datasets', subtitle: 'Grelha interactiva', href: '/dados' },
  { type: 'dataset', id: 'download', title: 'Descarregar datasets', subtitle: 'Novas amostras do Hugging Face', href: '/descarregar' },
  { type: 'model', id: 'classifier', title: 'Classificador', subtitle: 'Experimentar os cinco modelos', href: '/classificador' },
  { type: 'notebook', id: 'notebooks', title: 'Notebooks', subtitle: 'Treze percursos guiados', href: '/notebooks' },
  { type: 'doc', id: 'presentation', title: 'Apresentação', subtitle: '15 minutos, interactiva', href: '/apresentacao' },
  { type: 'doc', id: 'docs', title: 'Documentação', subtitle: 'Relatório, guias e conceitos', href: '/documentacao' },
]

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)
  const debounced = useDebounced(term, 200)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    setTerm('')
    setResults([])
    setActive(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const text = debounced.trim()
    if (!text) {
      setResults([])
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    api
      .search(text)
      .then((payload) => {
        if (cancelled) return
        setResults(payload.results)
        setActive(0)
      })
      .catch(() => {
        if (!cancelled) setResults([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [debounced, open])

  const items = term.trim() ? results : QUICK_LINKS
  const grouped = useMemo(() => {
    const groups = new Map<SearchResult['type'], SearchResult[]>()
    for (const item of items) {
      if (!groups.has(item.type)) groups.set(item.type, [])
      groups.get(item.type)!.push(item)
    }
    return [...groups.entries()]
  }, [items])

  if (!open) return null

  function go(item: SearchResult) {
    navigate(item.href)
    onClose()
  }

  function handleKey(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      onClose()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((value) => Math.min(value + 1, items.length - 1))
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((value) => Math.max(value - 1, 0))
    }
    if (event.key === 'Enter' && items[active]) {
      event.preventDefault()
      go(items[active])
    }
  }

  let flatIndex = -1

  return createPortal(
    <div className="palette-layer" onMouseDown={onClose}>
      <div className="palette" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Pesquisar">
        <div className="palette-input">
          {loading ? <Loader2 className="spin" /> : <Search />}
          <input
            ref={inputRef}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={handleKey}
            placeholder="Pesquisar modelos, datasets, notebooks e documentação…"
            aria-label="Termo de pesquisa"
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar pesquisa" style={{ width: 30, height: 30 }}>
            <X style={{ width: 15, height: 15 }} />
          </button>
        </div>
        <div className="palette-results">
          {items.length === 0 && term.trim() && !loading ? (
            <div className="empty" style={{ padding: '34px 16px' }}>
              <div className="empty-icon"><Search /></div>
              <strong>Sem resultados</strong>
              <p className="text-sm">Tente “transformer”, “validação” ou “notebook”.</p>
            </div>
          ) : null}
          {grouped.map(([type, group]) => {
            const meta = TYPE_META[type]
            const Icon = meta.icon
            return (
              <div key={type}>
                <div className="palette-group">{meta.label}</div>
                {group.map((item) => {
                  flatIndex += 1
                  const index = flatIndex
                  return (
                    <button
                      type="button"
                      key={`${item.type}-${item.id}-${item.href}`}
                      className={`palette-item${index === active ? ' active' : ''}`}
                      onClick={() => go(item)}
                      onMouseMove={() => setActive(index)}
                    >
                      <span className="palette-icon"><Icon /></span>
                      <span style={{ minWidth: 0 }}>
                        <b>{item.title}</b>
                        <span>{item.subtitle}</span>
                      </span>
                      {item.type === 'notebook' ? <Sparkles style={{ marginLeft: 'auto', width: 14, color: 'var(--faint)' }} /> : null}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
        <div className="palette-foot">
          <span><span className="kbd">↑</span> <span className="kbd">↓</span> navegar</span>
          <span><span className="kbd">↵</span> abrir</span>
          <span><span className="kbd">esc</span> fechar</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function useSearchHotkey(onOpen: () => void) {
  useEffect(() => {
    function handler(event: KeyboardEvent) {
      const isMac = navigator.platform.toLowerCase().includes('mac')
      if ((isMac ? event.metaKey : event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpen()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onOpen])
}

export function CommandButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="search-trigger" onClick={onClick} aria-label="Abrir pesquisa">
      <Search />
      <span>Pesquisar…</span>
      <span className="kbd">Ctrl K</span>
    </button>
  )
}

export function KeyboardHint() {
  return <span className="kbd">Ctrl K</span>
}

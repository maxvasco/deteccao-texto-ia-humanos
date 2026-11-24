import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Columns3,
  Database,
  Download,
  ExternalLink,
  Filter,
  FlaskConical,
  Layers,
  Search,
  X,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync, useDebounced } from '../lib/hooks'
import { formatBytes, formatNumber, formatPercent, labelName, truncate } from '../lib/format'
import { SORT_OPTIONS } from '../lib/constants'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingBlock,
  PageHeader,
  Spinner,
} from '../components/ui'
import { LengthHistogram } from '../components/charts'
import type { DataRow } from '../lib/types'

const LABEL_FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'human', label: 'Humanos' },
  { value: 'ai', label: 'Gerados por IA' },
  { value: 'unlabeled', label: 'Sem rótulo' },
]

const DEFAULT_COLUMNS = { id: true, label: true, length: true, words: true, text: true }

type ColumnKey = keyof typeof DEFAULT_COLUMNS
type VisibleColumns = Record<ColumnKey, boolean>

function pageItems(current: number, total: number): Array<number | '…'> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  const items: Array<number | '…'> = [1]
  if (current > 3) items.push('…')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let page = start; page <= end; page += 1) items.push(page)
  if (current < total - 2) items.push('…')
  items.push(total)
  return items
}

export function Datasets() {
  const [params, setParams] = useSearchParams()
  const datasetId = params.get('dataset') || 'dataset_unificado'
  const [searchInput, setSearchInput] = useState('')
  const search = useDebounced(searchInput, 300)
  const [label, setLabel] = useState('all')
  const [sort, setSort] = useState('index')
  const [dir, setDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSizeInput, setPageSizeInput] = useState('25')
  const parsedPageSize = Number(pageSizeInput)
  const pageSize =
    pageSizeInput.trim() && Number.isFinite(parsedPageSize) && parsedPageSize >= 1
      ? Math.floor(parsedPageSize)
      : 25
  const [columns, setColumns] = useState<VisibleColumns>(DEFAULT_COLUMNS)
  const [columnMenu, setColumnMenu] = useState(false)
  const [activeRow, setActiveRow] = useState<DataRow | null>(null)
  const columnRef = useRef<HTMLDivElement>(null)

  const list = useAsync(() => api.datasets(), [])
  const dataset = list.data?.datasets.find((item) => item.id === datasetId)

  const rows = useAsync(
    () =>
      api.rows(datasetId, {
        page,
        pageSize,
        search,
        label,
        sort,
        dir,
      }),
    [datasetId, page, pageSize, search, label, sort, dir],
  )

  useEffect(() => {
    setPage(1)
  }, [datasetId, search, label, pageSize, sort, dir])

  useEffect(() => {
    if (!columnMenu) return
    function onDown(event: MouseEvent) {
      if (columnRef.current && !columnRef.current.contains(event.target as Node)) setColumnMenu(false)
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [columnMenu])

  useEffect(() => {
    setActiveRow(null)
    setSearchInput('')
    setLabel('all')
  }, [datasetId])

  const stats = rows.data?.stats
  const pagination = rows.data?.pagination
  const currentDataset = rows.data?.dataset
  const summaryStats = dataset?.stats || stats

  function selectDataset(id: string) {
    const next = new URLSearchParams(params)
    next.set('dataset', id)
    setParams(next, { replace: true })
  }

  function toggleSort(key: string) {
    if (sort === key) {
      setDir((value) => (value === 'asc' ? 'desc' : 'asc'))
    } else {
      setSort(key)
      setDir(key === 'index' ? 'asc' : 'desc')
    }
  }

  const columnOptions: Array<{ key: ColumnKey; label: string }> = [
    { key: 'id', label: 'Identificador' },
    { key: 'label', label: 'Rótulo' },
    { key: 'length', label: 'Caracteres' },
    { key: 'words', label: 'Palavras' },
    { key: 'text', label: 'Texto' },
  ]

  const counts = summaryStats?.counts

  return (
    <div>
      <PageHeader
        eyebrow="Dados"
        title="Explorar os datasets"
        lead="Seis conjuntos lidos em tempo real de trabalho/data. Pesquise, filtre por rótulo, ordene e abra qualquer texto. Nada é copiado para dentro desta aplicação."
        actions={
          currentDataset ? (
            <a
              className="btn btn-outline"
              href={api.exportUrl(datasetId, { search, label })}
              download
            >
              <Download /> Exportar CSV filtrado
            </a>
          ) : null
        }
      />

      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : null}

      {list.data ? (
        <div className="dataset-pills">
          {list.data.datasets.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dataset-pill${item.id === datasetId ? ' active' : ''}`}
              data-tone={item.tone}
              onClick={() => selectDataset(item.id)}
            >
              <span className="dp-icon"><Database /></span>
              <span>
                <b>{item.short}</b>
                <span>{item.available === false ? 'indisponível' : `${formatNumber(item.stats?.total)} textos`}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {[1, 2, 3, 4, 5, 6].map((index) => (
            <div key={index} className="skeleton" style={{ height: 52, width: 170, borderRadius: 12 }} />
          ))}
        </div>
      )}

      {list.error === null && dataset?.available === false ? (
        <div style={{ marginTop: 18 }}>
          <EmptyState
            title="Dataset indisponível"
            description={dataset.error || 'O ficheiro não foi lido. Tente novamente ou escolha outro dataset.'}
            icon={<Database />}
            action={
              <button type="button" className="btn btn-outline btn-sm" onClick={list.reload}>
                Tentar novamente
              </button>
            }
          />
        </div>
      ) : null}

      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-head">
          <div style={{ minWidth: 0 }}>
            <div className="row" style={{ gap: 9, flexWrap: 'wrap' }}>
              <div className="card-title">{dataset?.short || currentDataset?.short || 'Dataset'}</div>
              {dataset ? <Badge variant="tone" tone={dataset.tone}>{dataset.group}</Badge> : null}
              {dataset ? <Badge variant="neutral">{dataset.role}</Badge> : null}
            </div>
            <p className="card-sub" style={{ maxWidth: '85ch' }}>
              {dataset?.description || 'A carregar a descrição do conjunto…'}
            </p>
          </div>
          {dataset ? (
            <div style={{ textAlign: 'right', flex: 'none' }}>
              <div className="mono text-xs muted">{dataset.name}</div>
              <div className="text-xs muted">{formatBytes(dataset.fileSize)}{dataset.readMs ? ` · lido em ${dataset.readMs} ms` : ''}</div>
            </div>
          ) : null}
        </div>

        {summaryStats ? (
          <div className="stat-strip" style={{ border: 0, borderRadius: 0 }}>
            <div>
              <b>{formatNumber(summaryStats.total)}</b>
              <span>Textos</span>
            </div>
            <div>
              <b>{formatNumber(summaryStats.counts.human)}</b>
              <span>Humanos</span>
            </div>
            <div>
              <b>{formatNumber(summaryStats.counts.ai)}</b>
              <span>Gerados por IA</span>
            </div>
            <div>
              <b>{summaryStats.hasLabels ? formatPercent(summaryStats.balanced, 0) : '—'}</b>
              <span>Equilíbrio</span>
            </div>
            <div>
              <b>{formatNumber(summaryStats.avgLength)}</b>
              <span>Caracteres médios</span>
            </div>
            <div>
              <b>{formatNumber(summaryStats.medianLength)}</b>
              <span>Mediana</span>
            </div>
            <div>
              <b>{formatNumber(summaryStats.p90Length)}</b>
              <span>Percentil 90</span>
            </div>
          </div>
        ) : (
          <div className="stat-strip" style={{ border: 0, borderRadius: 0 }}>
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={index}><div className="skeleton" style={{ height: 28, width: 60 }} /></div>
            ))}
          </div>
        )}
      </div>

      {stats ? (
        <div className="split-1-2" style={{ marginTop: 16 }}>
          <div className="card">
            <div className="card-head">
              <div>
                <div className="card-title">Distribuição do comprimento</div>
                <div className="card-sub">Caracteres por texto, em intervalos automáticos</div>
              </div>
            </div>
            <div className="chart-box short" style={{ padding: '12px 10px 16px' }}>
              <LengthHistogram bins={stats.histogram} />
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div>
                <div className="card-title">Grelha de dados</div>
                <div className="card-sub">
                  {rows.loading ? 'A carregar…' : `${formatNumber(pagination?.total)} resultado${pagination?.total === 1 ? '' : 's'} com os filtros actuais`}
                </div>
              </div>
              <div className="row" style={{ gap: 7 }}>
                <span className="text-xs muted nowrap">Por página</span>
                <input
                  className="input input-sm"
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  placeholder="25"
                  value={pageSizeInput}
                  onChange={(event) => setPageSizeInput(event.target.value)}
                  style={{ width: 76 }}
                  aria-label="Resultados por página"
                  title="Indique quantas linhas mostrar por página"
                />
              </div>
            </div>

            <div className="datagrid-toolbar">
              <div className="searchable datagrid-search">
                <Search />
                <input
                  className="input input-sm"
                  placeholder="Pesquisar no texto ou no identificador…"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  aria-label="Pesquisar linhas"
                />
                {searchInput ? (
                  <button
                    type="button"
                    className="icon-btn btn-sm"
                    style={{ position: 'absolute', right: 4, top: '50%', translate: '0 -50%', width: 26, height: 26, border: 0, background: 'transparent' }}
                    onClick={() => setSearchInput('')}
                    aria-label="Limpar pesquisa"
                  >
                    <X style={{ width: 13 }} />
                  </button>
                ) : null}
              </div>

              <div className="row" style={{ gap: 5, flexWrap: 'wrap' }}>
                {LABEL_FILTERS.map((item) => {
                  const count =
                    item.value === 'all'
                      ? summaryStats?.total
                      : item.value === 'unlabeled'
                        ? counts?.unlabeled
                        : counts?.[item.value as 'human' | 'ai']
                  if (item.value === 'unlabeled' && !count) return null
                  return (
                    <button
                      key={item.value}
                      type="button"
                      className={`chip${label === item.value ? ' active' : ''}`}
                      style={{ padding: '5px 10px', fontSize: 11.5 }}
                      onClick={() => setLabel(item.value)}
                    >
                      {item.label}
                      <span style={{ opacity: 0.55, fontSize: 10 }}>{count == null ? '' : formatNumber(count)}</span>
                    </button>
                  )
                })}
              </div>

              <select
                className="select input-sm"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                style={{ width: 138 }}
                aria-label="Ordenar por"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setDir((value) => (value === 'asc' ? 'desc' : 'asc'))}
                title={dir === 'asc' ? 'Ordem ascendente' : 'Ordem descendente'}
              >
                {dir === 'asc' ? <ArrowUp /> : <ArrowDown />}
                {dir === 'asc' ? 'Asc' : 'Desc'}
              </button>

              <div className="col-menu-wrap" ref={columnRef}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setColumnMenu((value) => !value)}
                  aria-expanded={columnMenu}
                >
                  <Columns3 /> Colunas
                </button>
                {columnMenu ? (
                  <div className="col-menu">
                    <div className="cm-title">Colunas visíveis</div>
                    {columnOptions.map((option) => (
                      <label key={option.key}>
                        <input
                          type="checkbox"
                          checked={columns[option.key]}
                          onChange={(event) =>
                            setColumns((value) => ({ ...value, [option.key]: event.target.checked }))
                          }
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                ) : null}
              </div>

              {rows.loading ? <Spinner /> : null}
            </div>

            <div className="table-wrap" style={{ border: 0, borderRadius: 0, maxHeight: 560 }}>
              <table className="data">
                <thead>
                  <tr>
                    {columns.id ? (
                      <th>
                        <button type="button" className={`sort-btn${sort === 'id' ? ' active' : ''}`} onClick={() => toggleSort('id')}>
                          ID {sort === 'id' ? (dir === 'asc' ? <ArrowUp /> : <ArrowDown />) : null}
                        </button>
                      </th>
                    ) : null}
                    {columns.label ? (
                      <th>
                        <button type="button" className={`sort-btn${sort === 'label' ? ' active' : ''}`} onClick={() => toggleSort('label')}>
                          Rótulo {sort === 'label' ? (dir === 'asc' ? <ArrowUp /> : <ArrowDown />) : null}
                        </button>
                      </th>
                    ) : null}
                    {columns.length ? (
                      <th style={{ textAlign: 'right' }}>
                        <button type="button" className={`sort-btn${sort === 'length' ? ' active' : ''}`} onClick={() => toggleSort('length')}>
                          Caracteres {sort === 'length' ? (dir === 'asc' ? <ArrowUp /> : <ArrowDown />) : null}
                        </button>
                      </th>
                    ) : null}
                    {columns.words ? (
                      <th style={{ textAlign: 'right' }}>
                        <button type="button" className={`sort-btn${sort === 'words' ? ' active' : ''}`} onClick={() => toggleSort('words')}>
                          Palavras {sort === 'words' ? (dir === 'asc' ? <ArrowUp /> : <ArrowDown />) : null}
                        </button>
                      </th>
                    ) : null}
                    {columns.text ? <th>Texto</th> : null}
                    <th style={{ width: 36 }} />
                  </tr>
                </thead>
                <tbody>
                  {rows.data?.rows.map((row) => (
                    <tr key={`${row.id}-${row.index}`} className="clickable" onClick={() => setActiveRow(row)}>
                      {columns.id ? <td className="mono" style={{ fontSize: 11 }}>{row.id}</td> : null}
                      {columns.label ? (
                        <td>
                          {row.label === 'ai' ? (
                            <Badge variant="ai">IA</Badge>
                          ) : row.label === 'human' ? (
                            <Badge variant="human">Humano</Badge>
                          ) : (
                            <Badge variant="neutral">—</Badge>
                          )}
                        </td>
                      ) : null}
                      {columns.length ? <td className="num">{formatNumber(row.length)}</td> : null}
                      {columns.words ? <td className="num">{formatNumber(row.words)}</td> : null}
                      {columns.text ? <td><div className="row-text">{truncate(row.text, 180)}</div></td> : null}
                      <td>
                        <span className="link" style={{ fontSize: 11 }}>Abrir</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.loading && !rows.data ? <LoadingBlock rows={6} /> : null}
              {rows.data && rows.data.rows.length === 0 && !rows.loading ? (
                <EmptyState
                  title="Nenhum texto corresponde aos filtros"
                  description="Experimente limpar a pesquisa ou escolher outro rótulo."
                  icon={<Filter />}
                  action={
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setSearchInput('')
                        setLabel('all')
                      }}
                    >
                      Limpar filtros
                    </button>
                  }
                />
              ) : null}
            </div>

            {pagination ? (
              <div className="pagination">
                <span className="page-info">
                  Página <b style={{ color: 'var(--ink)' }}>{pagination.page}</b> de {pagination.totalPages} ·{' '}
                  {formatNumber(pagination.total)} textos
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-icon"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage(pagination.page - 1)}
                  aria-label="Página anterior"
                >
                  <ArrowLeft />
                </button>
                <div className="page-btns">
                  {pageItems(pagination.page, pagination.totalPages).map((item, index) =>
                    item === '…' ? (
                      <span key={`gap-${index}`} className="text-xs muted">…</span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        className={`page-btn${item === pagination.page ? ' active' : ''}`}
                        onClick={() => setPage(item)}
                      >
                        {item}
                      </button>
                    ),
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-icon"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage(pagination.page + 1)}
                  aria-label="Página seguinte"
                >
                  <ArrowRight />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : rows.error ? (
        <div style={{ marginTop: 16 }}>
          <ErrorState message={rows.error} onRetry={rows.reload} />
        </div>
      ) : (
        <div style={{ marginTop: 16 }}><LoadingBlock rows={6} /></div>
      )}

      <div className={`scrim${activeRow ? ' open' : ''}`} onClick={() => setActiveRow(null)} />
      <aside className={`drawer${activeRow ? ' open' : ''}`} aria-hidden={!activeRow}>
        {activeRow ? (
          <>
            <div className="drawer-head">
              <div>
                <div className="row" style={{ gap: 7, marginBottom: 5 }}>
                  <span className="mono text-xs muted">#{activeRow.id}</span>
                  {activeRow.label === 'ai' ? (
                    <Badge variant="ai">Gerado por IA</Badge>
                  ) : activeRow.label === 'human' ? (
                    <Badge variant="human">Humano</Badge>
                  ) : (
                    <Badge variant="neutral">Sem rótulo</Badge>
                  )}
                </div>
                <h3 className="serif" style={{ fontSize: 24 }}>Texto completo</h3>
                <div className="text-xs muted" style={{ marginTop: 4 }}>
                  {formatNumber(activeRow.length)} caracteres · {formatNumber(activeRow.words)} palavras · {currentDataset?.short}
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setActiveRow(null)} aria-label="Fechar">
                <X style={{ width: 17 }} />
              </button>
            </div>
            <div className="drawer-body">
              <div className="text-full">{activeRow.text}</div>
              <div className="panel" style={{ marginTop: 16 }}>
                <div className="eyebrow" style={{ marginBottom: 8 }}>Sobre esta linha</div>
                <div className="stack stack-2 text-sm">
                  <div className="spread"><span className="muted">Índice no ficheiro</span><span className="mono text-xs">{activeRow.index + 1}</span></div>
                  <div className="spread"><span className="muted">Identificador</span><span className="mono text-xs">{activeRow.id}</span></div>
                  <div className="spread"><span className="muted">Rótulo real</span><span>{labelName(activeRow.label)}</span></div>
                  <div className="spread"><span className="muted">Comprimento</span><span>{formatNumber(activeRow.length)} caracteres</span></div>
                  <div className="spread"><span className="muted">Palavras</span><span>{formatNumber(activeRow.words)}</span></div>
                </div>
              </div>
            </div>
            <div className="drawer-foot">
              <a className="btn btn-outline btn-sm" href={api.exportUrl(datasetId, { search, label })} download>
                <Download /> Exportar
              </a>
              <Link
                to={`/classificador?texto=${encodeURIComponent(activeRow.text.slice(0, 1200))}`}
                className="btn btn-primary btn-sm"
              >
                <FlaskConical /> Classificar este texto
              </Link>
            </div>
          </>
        ) : null}
      </aside>

      <div className="panel" style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span className="kpi-icon" style={{ '--tone-soft': 'var(--indigo-soft)', color: 'var(--indigo)' } as React.CSSProperties}><Layers /></span>
        <div style={{ flex: 1, minWidth: 220 }}>
          <b style={{ fontSize: 13 }}>Os datasets são lidos do projecto, não copiados.</b>
          <div className="text-xs muted">As alterações de pesquisa e colunas são apenas desta sessão. O CSV exportado respeita os filtros activos.</div>
        </div>
        <a className="link" href={api.exportUrl(datasetId, { search, label })} download>
          <Download /> Descarregar vista <ExternalLink />
        </a>
      </div>
    </div>
  )
}

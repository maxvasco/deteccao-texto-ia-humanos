import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpen,
  Database,
  Download,
  FileText,
  FlaskConical,
  GitCompareArrows,
  Info,
  LayoutDashboard,
  Layers,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
  Sun,
  X,
} from 'lucide-react'
import { api } from '../lib/api'
import type { Health } from '../lib/types'
import { useTheme } from '../lib/theme'
import { MODEL_NAMES, NOTEBOOK_NAMES, DOC_NAMES } from '../lib/constants'
import { CommandButton, SearchPalette, useSearchHotkey } from './SearchPalette'

const NAV = [
  {
    title: 'Visão geral',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Explorar',
    items: [
      { to: '/modelos', label: 'Modelos', icon: Layers },
      { to: '/comparar', label: 'Comparar', icon: GitCompareArrows },
    ],
  },
  {
    title: 'Dados',
    items: [
      { to: '/dados', label: 'Datasets', icon: Database },
      { to: '/descarregar', label: 'Descarregar', icon: Download },
      { to: '/classificador', label: 'Classificador', icon: FlaskConical },
    ],
  },
  {
    title: 'Aprender',
    items: [
      { to: '/apresentacao', label: 'Apresentação', icon: Presentation },
      { to: '/notebooks', label: 'Notebooks', icon: BookOpen },
      { to: '/documentacao', label: 'Documentação', icon: FileText },
    ],
  },
]

const CRUMB_LABELS: Record<string, string> = {
  modelos: 'Modelos',
  comparar: 'Comparar',
  dados: 'Datasets',
  descarregar: 'Descarregar datasets',
  classificador: 'Classificador',
  notebooks: 'Notebooks',
  documentacao: 'Documentação',
  apresentacao: 'Apresentação',
  sobre: 'Sobre',
}

const SIDEBAR_COLLAPSED_KEY = 'detectai.sidebar.collapsed'

function prettySegment(segment: string): string {
  if (MODEL_NAMES[segment]) return MODEL_NAMES[segment]
  if (NOTEBOOK_NAMES[segment]) return NOTEBOOK_NAMES[segment]
  if (DOC_NAMES[segment]) return DOC_NAMES[segment]
  return segment.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase())
}

export function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })
  const [health, setHealth] = useState<Health | null>(null)
  const [healthError, setHealthError] = useState(false)
  const { theme, toggle } = useTheme()
  const location = useLocation()

  useSearchHotkey(() => setSearchOpen(true))

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsed ? '1' : '0')
    } catch {
      /* localStorage indisponível */
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    let active = true
    async function ping() {
      try {
        const payload = await api.health()
        if (active) {
          setHealth(payload)
          setHealthError(false)
        }
      } catch {
        if (active) setHealthError(true)
      }
    }
    ping()
    const timer = window.setInterval(ping, 20000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && menuOpen) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const crumbs = useMemo(() => {
    const segments = location.pathname.split('/').filter(Boolean)
    return segments.map((segment, index) => ({
      label: CRUMB_LABELS[segment] || prettySegment(segment),
      to: `/${segments.slice(0, index + 1).join('/')}`,
    }))
  }, [location.pathname])

  const apiReady = Boolean(health?.ok) && !healthError

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <div className={`sidebar-scrim${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(false)} />

      <aside
        className={`sidebar${menuOpen ? ' open' : ''}${sidebarCollapsed ? ' collapsed' : ''}`}
        aria-label="Navegação principal"
      >
        <div className="sidebar-head">
          <Link to="/" className="sidebar-brand" onClick={() => setMenuOpen(false)} aria-label="DetectAI Lab — início">
            <span className="brand-mark" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M4 16c3.2 0 3.2-8 6.4-8s3.2 8 6.4 8 3.2-8 6.4-8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" opacity="0.95" />
                <circle cx="4" cy="16" r="1.4" fill="currentColor" />
              </svg>
            </span>
            <span className="brand-text">
              <span className="brand-name">DetectAI</span>
              <span className="brand-sub">Interactive Lab</span>
            </span>
          </Link>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed((value) => !value)}
            aria-label={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          >
            {sidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((group) => (
            <div key={group.title}>
              <div className="nav-section">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                    aria-label={item.label}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <Icon />
                    <span className="nav-label">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
          <div className="nav-section">Projecto</div>
          <NavLink
            to="/sobre"
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            aria-label="Sobre"
            title={sidebarCollapsed ? 'Sobre' : undefined}
          >
            <Info />
            <span className="nav-label">Sobre</span>
          </NavLink>
        </nav>

        <div
          className="status-card"
          title={
            apiReady
              ? 'Projecto ligado'
              : healthError
                ? 'API indisponível'
                : 'A ligar à API…'
          }
        >
          <div className="status-line">
            <span className={`status-dot ${apiReady ? 'online' : healthError ? '' : 'busy'}`} />
            <span className="status-label">
              {apiReady ? 'Projecto ligado' : healthError ? 'API indisponível' : 'A ligar à API…'}
            </span>
          </div>
          <div className="status-path">
            {health?.project.projectDir || (healthError ? 'Inicie o servidor com npm run dev' : 'a ler o projecto…')}
          </div>
          {health?.inference?.ready ? (
            <div className="status-extra text-xs muted" style={{ marginTop: 6 }}>
              Inferência pronta · {(health.inference.models || []).length} modelos
            </div>
          ) : null}
        </div>

        <div className="sidebar-foot">
          <span>{health?.project.group || 'Grupo nº 4'}</span>
          <span className="mono">v1.0</span>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn show-mobile"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {menuOpen ? <X style={{ width: 18 }} /> : <Menu style={{ width: 18 }} />}
          </button>

          <div className="topbar-crumb">
            <Link to="/" className="hide-mobile">DetectAI</Link>
            {crumbs.map((crumb, index) => (
              <span key={crumb.to} className="row" style={{ gap: 9 }}>
                <span className="sep">/</span>
                {index === crumbs.length - 1 ? (
                  <strong className="truncate">{crumb.label}</strong>
                ) : (
                  <Link to={crumb.to} className="hide-mobile">{crumb.label}</Link>
                )}
              </span>
            ))}
            {crumbs.length === 0 ? <strong>Dashboard</strong> : null}
          </div>

          <div className="topbar-actions">
            <CommandButton onClick={() => setSearchOpen(true)} />
            <button type="button" className="icon-btn" onClick={toggle} aria-label="Alternar tema" title="Alternar tema">
              {theme === 'dark' ? <Sun style={{ width: 17 }} /> : <Moon style={{ width: 17 }} />}
            </button>
          </div>
        </header>

        <main className="content">
          <div key={location.pathname} className="route-transition">
            <Outlet />
          </div>
        </main>
      </div>

      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}

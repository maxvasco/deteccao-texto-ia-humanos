import { useState, type ReactNode } from 'react'
import { AlertTriangle, Check, Copy, Inbox, RefreshCw } from 'lucide-react'
import type { Tone } from '../lib/types'

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

export function Badge({
  children,
  variant = 'neutral',
  tone,
  className,
}: {
  children: ReactNode
  variant?: 'neutral' | 'tone' | 'accent' | 'ai' | 'human' | 'amber'
  tone?: Tone
  className?: string
}) {
  return (
    <span
      className={cn('badge', `badge-${variant}`, className)}
      data-tone={variant === 'tone' ? tone : undefined}
    >
      {children}
    </span>
  )
}

export function ToneDot({ tone }: { tone: Tone }) {
  return <i className="chip-dot" data-tone={tone} style={{ background: `var(--tone)` }} />
}

export function SectionHead({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="section-head">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle ? <p className="section-sub">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  lead,
  actions,
}: {
  eyebrow: string
  title: ReactNode
  lead?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="page-head">
      <div>
        <div className="eyebrow accent">{eyebrow}</div>
        <h1 className="page-title">{title}</h1>
        {lead ? <p className="page-lead">{lead}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cn('spinner', className)} aria-hidden="true" />
}

export function LoadingBlock({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('loading-block', className)} aria-busy="true" aria-label="A carregar">
      <div className="skeleton skeleton-title" style={{ width: `${38 + rows * 3}%` }} />
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="skeleton skeleton-line"
          style={{ width: `${92 - index * 9}%`, animationDelay: `${index * 80}ms` }}
        />
      ))}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon || <Inbox />}</div>
      <strong>{title}</strong>
      {description ? <p className="text-sm">{description}</p> : null}
      {action ? <div style={{ marginTop: 8 }}>{action}</div> : null}
    </div>
  )
}

export function Alert({
  children,
  variant = 'neutral',
  icon,
}: {
  children: ReactNode
  variant?: 'neutral' | 'danger' | 'success' | 'amber'
  icon?: ReactNode
}) {
  return (
    <div className={cn('alert', variant !== 'neutral' && `alert-${variant}`)}>
      {icon ?? (variant === 'danger' ? <AlertTriangle /> : null)}
      <div>{children}</div>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert variant="danger" icon={<AlertTriangle />}>
      <div className="spread" style={{ alignItems: 'flex-start' }}>
        <span>{message}</span>
        {onRetry ? (
          <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
            <RefreshCw /> Tentar novamente
          </button>
        ) : null}
      </div>
    </Alert>
  )
}

export function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button type="button" className="copy-btn" onClick={copy} title={label}>
      {copied ? <Check /> : <Copy />}
      {copied ? 'Copiado' : label}
    </button>
  )
}

export function Meter({
  value,
  tone,
  large,
}: {
  value: number | null | undefined
  tone?: Tone
  large?: boolean
}) {
  const safe = value == null || !Number.isFinite(value) ? 0 : Math.max(0, Math.min(1, value))
  return (
    <div className={cn('meter', large && 'lg')} data-tone={tone}>
      <span style={{ width: `${safe * 100}%` }} />
    </div>
  )
}

export function MetricRow({ name, value, tone }: { name: string; value: number | null; tone?: Tone }) {
  return (
    <div className="metric-row" data-tone={tone}>
      <span className="metric-name">{name}</span>
      <Meter value={value} tone={tone} />
      <span className="metric-value">{value == null ? '—' : value.toFixed(3)}</span>
    </div>
  )
}

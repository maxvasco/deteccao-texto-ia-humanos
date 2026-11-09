export const nf = new Intl.NumberFormat('pt-PT')
export const nf1 = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const nf2 = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const nf3 = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 3, maximumFractionDigits: 3 })

export function formatNumber(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return nf.format(value)
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${(value * 100).toFixed(digits)}%`
}

export function formatMetric(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return nf3.format(value)
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null || !Number.isFinite(bytes)) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${nf1.format(bytes / 1024)} KB`
  return `${nf2.format(bytes / (1024 * 1024))} MB`
}

export function pctWidth(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '0%'
  return `${Math.max(0, Math.min(1, value)) * 100}%`
}

export function labelName(label: string | null | undefined): string {
  if (label === 'ai') return 'Gerado por IA'
  if (label === 'human') return 'Humano'
  if (label === 'unlabeled') return 'Sem rótulo'
  return 'Todos'
}

export function truncate(text: string, max = 120): string {
  if (text.length <= max) return text
  return `${text.slice(0, max).trimEnd()}…`
}

export const TONE_LABELS: Record<string, string> = {
  teal: 'Teal',
  amber: 'Âmbar',
  indigo: 'Índigo',
  emerald: 'Esmeralda',
  cyan: 'Ciano',
  rose: 'Rosa',
  slate: 'Ardósia',
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value))
}

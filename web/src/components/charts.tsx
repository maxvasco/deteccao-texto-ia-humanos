import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { HistogramBin, History, Metrics, ModelSummary } from '../lib/types'
import { cn } from './ui'

export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number | string; color?: string; payload?: Record<string, unknown> }>
  label?: string | number
  formatter?: (value: number | string, name?: string) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      {label !== undefined ? <div className="tt-title">{label}</div> : null}
      {payload.map((entry, index) => (
        <div className="tt-row" key={`${entry.name}-${index}`}>
          <i
            style={{
              display: 'inline-block',
              width: 7,
              height: 7,
              borderRadius: 2,
              background: entry.color,
            }}
          />
          {entry.name}
          <b>{formatter ? formatter(entry.value ?? '', entry.name) : entry.value}</b>
        </div>
      ))}
    </div>
  )
}

const axisStyle = { fontSize: 10.5, fill: 'var(--chart-axis)' }

export function LeaderboardChart({ models }: { models: ModelSummary[] }) {
  const data = models.map((model) => ({
    name: model.short,
    tone: model.tone,
    Interno: model.metrics.test?.f1 ?? 0,
    Externo: model.metrics.external?.f1 ?? 0,
  }))

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 26, right: 12, bottom: 4, left: -12 }} barGap={4}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="name" tick={axisStyle} axisLine={false} tickLine={false} interval={0} />
        <YAxis domain={[0, 1]} tick={axisStyle} axisLine={false} tickLine={false} width={44} />
        <Tooltip
          content={<ChartTooltip formatter={(value: number | string) => Number(value).toFixed(3)} />}
          cursor={{ fill: 'color-mix(in srgb, var(--accent) 6%, transparent)' }}
        />
        <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} iconType="circle" iconSize={7} />
        <Bar dataKey="Interno" fill="var(--chart-1)" radius={[5, 5, 0, 0]} maxBarSize={34} isAnimationActive={false}>
          <LabelList
            dataKey="Interno"
            position="top"
            offset={4}
            className="chart-label chart-label-interno"
            formatter={(value: number | string) => Number(value).toFixed(3)}
          />
        </Bar>
        <Bar dataKey="Externo" fill="var(--chart-2)" radius={[5, 5, 0, 0]} maxBarSize={34} isAnimationActive={false}>
          <LabelList
            dataKey="Externo"
            position="top"
            offset={18}
            className="chart-label chart-label-externo"
            formatter={(value: number | string) => Number(value).toFixed(3)}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ModelMetricsChart({ model }: { model: ModelSummary }) {
  const metrics = model.metrics.test
  const external = model.metrics.external
  const data = [
    { metric: 'F1', Interno: metrics?.f1 ?? 0, Externo: external?.f1 ?? 0 },
    { metric: 'Acurácia', Interno: metrics?.accuracy ?? 0, Externo: external?.accuracy ?? 0 },
    { metric: 'Precisão', Interno: metrics?.precision ?? 0, Externo: external?.precision ?? 0 },
    { metric: 'Recall', Interno: metrics?.recall ?? 0, Externo: external?.recall ?? 0 },
  ]
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 26, right: 12, bottom: 0, left: -14 }} barGap={5}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="metric" tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 1]} tick={axisStyle} axisLine={false} tickLine={false} width={40} />
        <Tooltip content={<ChartTooltip formatter={(value: number | string) => Number(value).toFixed(3)} />} cursor={{ fill: 'transparent' }} />
        <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} iconType="circle" iconSize={7} />
        <Bar dataKey="Interno" fill="var(--chart-1)" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false}>
          <LabelList
            dataKey="Interno"
            position="top"
            offset={4}
            className="chart-label chart-label-interno"
            formatter={(value: number | string) => Number(value).toFixed(3)}
          />
        </Bar>
        <Bar dataKey="Externo" fill="var(--chart-2)" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false}>
          <LabelList
            dataKey="Externo"
            position="top"
            offset={18}
            className="chart-label chart-label-externo"
            formatter={(value: number | string) => Number(value).toFixed(3)}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function LearningCurve({
  history,
  metric,
}: {
  history: History
  metric: 'loss' | 'accuracy'
}) {
  const train = metric === 'loss' ? history.train_loss : history.train_acc
  const validation = metric === 'loss' ? history.val_loss : history.val_acc
  const data = train.map((value, index) => ({
    epoch: index + 1,
    Treino: value,
    Validação: validation[index] ?? null,
  }))
  const bestEpoch = metric === 'loss'
    ? history.val_loss.indexOf(Math.min(...history.val_loss)) + 1
    : history.val_acc.indexOf(Math.max(...history.val_acc)) + 1

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 18, bottom: 4, left: -10 }}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
        <XAxis
          dataKey="epoch"
          tick={axisStyle}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value) => `Ép. ${value}`}
        />
        <YAxis
          tick={axisStyle}
          axisLine={false}
          tickLine={false}
          width={46}
          domain={metric === 'accuracy' ? [0.5, 1] : ['auto', 'auto']}
          tickFormatter={(value) => (metric === 'accuracy' ? `${Math.round(value * 100)}%` : Number(value).toFixed(2))}
        />
        <Tooltip
          content={
            <ChartTooltip
              formatter={(value) =>
                metric === 'accuracy' ? `${(Number(value) * 100).toFixed(1)}%` : Number(value).toFixed(3)
              }
            />
          }
        />
        <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} iconType="circle" iconSize={7} />
        <ReferenceLine x={bestEpoch} stroke="var(--accent)" strokeDasharray="4 4" strokeOpacity={0.55} />
        <Line
          type="monotone"
          dataKey="Treino"
          stroke="var(--chart-1)"
          strokeWidth={2}
          dot={{ r: 2.5, fill: 'var(--chart-1)', strokeWidth: 0 }}
          activeDot={{ r: 4.5 }}
        />
        <Line
          type="monotone"
          dataKey="Validação"
          stroke="var(--chart-2)"
          strokeWidth={2}
          dot={{ r: 2.5, fill: 'var(--chart-2)', strokeWidth: 0 }}
          activeDot={{ r: 4.5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function LengthHistogram({ bins }: { bins: HistogramBin[] }) {
  const data = bins.map((bin) => ({
    label: bin.from === 0 ? `${bin.from}–${bin.to}` : `${(bin.from / 1000).toFixed(1)}k–${(bin.to / 1000).toFixed(1)}k`,
    full: `${bin.from.toLocaleString('pt-PT')} – ${bin.to.toLocaleString('pt-PT')} caracteres`,
    Textos: bin.count,
  }))
  const peakIndex = data.reduce(
    (best, bin, index) => (bin.Textos > (data[best]?.Textos ?? -1) ? index : best),
    0,
  )
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 24, right: 10, bottom: 0, left: -16 }}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="label" tick={{ ...axisStyle, fontSize: 9.5 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} width={44} />
        <Tooltip
          content={
            <ChartTooltip
              formatter={(value) => Number(value).toLocaleString('pt-PT')}
            />
          }
          labelFormatter={() => ''}
          cursor={{ fill: 'color-mix(in srgb, var(--accent) 6%, transparent)' }}
        />
        <Bar dataKey="Textos" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false}>
          <LabelList
            dataKey="Textos"
            position="top"
            content={(props) => {
              if (props.index !== peakIndex) return null
              const box = props.viewBox as { x?: number; y?: number; width?: number } | undefined
              if (!box || box.x == null || box.y == null || box.width == null) return null
              return (
                <text
                  className="chart-label"
                  x={box.x + box.width / 2}
                  y={box.y - 4}
                  textAnchor="middle"
                >
                  {Number(props.value ?? 0).toLocaleString('pt-PT')}
                </text>
              )
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ConfusionMatrix({
  metrics,
  title,
}: {
  metrics: Metrics | null | undefined
  title?: string
}) {
  if (!metrics) {
    return <div className="empty text-sm" style={{ padding: 24 }}>Sem matriz disponível</div>
  }
  return (
    <div>
      {title ? <div className="eyebrow" style={{ marginBottom: 10 }}>{title}</div> : null}
      <div className="matrix" title="Linhas: classe real · Colunas: previsão">
        <div className="mx-corner" />
        <div className="mx-head">Previsto IA</div>
        <div className="mx-head">Previsto humano</div>

        <div className="mx-head vertical">Real IA</div>
        <div className="mx-cell good">
          <b>{metrics.tp}</b>
          <span>Verdadeiro positivo</span>
        </div>
        <div className="mx-cell bad">
          <b>{metrics.fp}</b>
          <span>Falso positivo</span>
        </div>

        <div className="mx-head vertical">Real humano</div>
        <div className="mx-cell bad">
          <b>{metrics.fn}</b>
          <span>Falso negativo</span>
        </div>
        <div className="mx-cell good">
          <b>{metrics.tn}</b>
          <span>Verdadeiro negativo</span>
        </div>
      </div>
    </div>
  )
}

export function ComparisonRadar({
  models,
  source,
}: {
  models: ModelSummary[]
  source: 'test' | 'external'
}) {
  const dimensions = ['F1', 'Acurácia', 'Precisão', 'Recall']
  const data = dimensions.map((dimension) => {
    const row: Record<string, string | number> = { dimension }
    for (const model of models) {
      const metrics = source === 'external' ? model.metrics.external : model.metrics.test
      const key = dimension === 'F1' ? 'f1' : dimension === 'Acurácia' ? 'accuracy' : dimension === 'Precisão' ? 'precision' : 'recall'
      row[model.short] = metrics?.[key as keyof Metrics] ?? 0
    }
    return row
  })

  const palette = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data} outerRadius="74%">
        <PolarGrid stroke="var(--chart-grid)" />
        <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: 'var(--chart-axis)', fontWeight: 700 }} />
        <PolarRadiusAxis domain={[0, 1]} tick={false} axisLine={false} />
        <Tooltip content={<ChartTooltip formatter={(value: number | string) => Number(value).toFixed(3)} />} />
        <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} iconType="circle" iconSize={7} />
        {models.map((model, index) => (
          <Radar
            key={model.id}
            name={model.short}
            dataKey={model.short}
            stroke={palette[index % palette.length]}
            fill={palette[index % palette.length]}
            fillOpacity={0.08}
            strokeWidth={2}
          />
        ))}
      </RadarChart>
    </ResponsiveContainer>
  )
}

export function ExternalBars({ models }: { models: ModelSummary[] }) {
  const data = models
    .map((model) => ({
      name: model.short,
      tone: model.tone,
      F1: model.metrics.external?.f1 ?? 0,
      accuracy: model.metrics.external?.accuracy ?? 0,
    }))
    .sort((a, b) => b.F1 - a.F1)

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 46, bottom: 0, left: 8 }}>
        <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" horizontal={false} />
        <XAxis type="number" domain={[0, 1]} tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={{ ...axisStyle, fontWeight: 700 }} axisLine={false} tickLine={false} width={92} />
        <Tooltip content={<ChartTooltip formatter={(value: number | string) => Number(value).toFixed(3)} />} cursor={{ fill: 'transparent' }} />
        <Bar dataKey="F1" radius={[0, 6, 6, 0]} maxBarSize={22} isAnimationActive={false}>
          {data.map((entry, index) => (
            <Cell key={index} fill={`var(--c-${entry.tone})`} />
          ))}
          <LabelList
            dataKey="F1"
            position="right"
            offset={6}
            className="chart-label"
            formatter={(value: number | string) => Number(value).toFixed(3)}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function DatasetDonut({
  human,
  ai,
  unlabeled,
}: {
  human: number
  ai: number
  unlabeled?: number
}) {
  const total = Math.max(human + ai + (unlabeled || 0), 1)
  const segments = [
    { label: 'Humano', value: human, color: 'var(--chart-1)' },
    { label: 'IA', value: ai, color: 'var(--chart-5)' },
    ...(unlabeled ? [{ label: 'Sem rótulo', value: unlabeled, color: 'var(--chart-axis)' }] : []),
  ].filter((segment) => segment.value > 0)

  let offset = 0
  const radius = 42
  const circumference = 2 * Math.PI * radius

  return (
    <div className="row" style={{ gap: 22 }}>
      <svg viewBox="0 0 100 100" width="116" height="116" role="img" aria-label="Composição do dataset">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--surface-3)" strokeWidth="12" />
        {segments.map((segment) => {
          const length = (segment.value / total) * circumference
          const circle = (
            <circle
              key={segment.label}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth="12"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              transform="rotate(-90 50 50)"
            />
          )
          offset += length
          return circle
        })}
        <text x="50" y="48" textAnchor="middle" fontSize="14" fontFamily="var(--font-display)" fill="var(--ink)">
          {total > 999 ? `${(total / 1000).toFixed(1)}k` : total}
        </text>
        <text x="50" y="60" textAnchor="middle" fontSize="6.5" letterSpacing="1" fill="var(--chart-axis)">
          TEXTOS
        </text>
      </svg>
      <div className="stack stack-2" style={{ flex: 1 }}>
        {segments.map((segment) => (
          <div key={segment.label} className="spread" style={{ fontSize: 12 }}>
            <span className="row" style={{ gap: 7, color: 'var(--muted)', fontWeight: 700 }}>
              <i style={{ width: 8, height: 8, borderRadius: 3, background: segment.color }} />
              {segment.label}
            </span>
            <span className="mono" style={{ fontSize: 11 }}>
              {segment.value.toLocaleString('pt-PT')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ProbabilityBars({
  entries,
  threshold,
}: {
  entries: Array<{ id: string; name: string; short: string; tone: string; value: number | null; error?: string }>
  threshold: number
}) {
  return (
    <div className="prob-list">
      {entries.map((entry) => (
        <div className="prob-row" key={entry.id} data-tone={entry.tone}>
          <div className="p-name">
            <i />
            <span className="truncate">{entry.short}</span>
          </div>
          <div className="p-track">
            {entry.error ? (
              <div style={{ fontSize: 10, color: 'var(--danger)', paddingLeft: 4 }}>Erro</div>
            ) : (
              <>
                <div className="p-fill" style={{ width: `${(entry.value ?? 0) * 100}%` }} />
                <i
                  style={{
                    position: 'absolute',
                    left: `${threshold * 100}%`,
                    top: -2,
                    bottom: -2,
                    width: 1.5,
                    background: 'var(--ink)',
                    opacity: 0.5,
                  }}
                />
              </>
            )}
          </div>
          <div className="p-value">
            {entry.value == null ? '—' : entry.value >= threshold ? `IA ${(entry.value * 100).toFixed(1)}%` : `H ${((1 - entry.value) * 100).toFixed(1)}%`}
          </div>
        </div>
      ))}
    </div>
  )
}

export function ChartFrame({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={cn('chart-box', className)}>{children}</div>
}

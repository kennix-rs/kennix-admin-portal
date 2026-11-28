/**
 * Chart pieces built on Recharts, following the dataviz rules: one scale per chart, thin marks
 * with 4px rounded data ends, a recessive grid, a hover tooltip on every chart, a legend for two
 * or more series, and text in text colours (never the series colour).
 */
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS, GRID, SERIES } from '../lib/palette'
import { shortDate } from '../lib/utils'

const tick = { fill: AXIS, fontSize: 11 }
const tooltipStyle = { borderRadius: 10, border: '1px solid #e3e8ef', boxShadow: '0 10px 30px rgba(15,23,42,.12)', fontSize: 12 }

export interface Series { key: string; label: string; color: string }

/** Counts per week for one or more series that share a scale. */
export function WeeklyAreaChart({ data, series, height = 240 }: { data: Record<string, number | string>[]; series: Series[]; height?: number }) {
  return <div style={{ height }} role="img" aria-label={`${series.map(s => s.label).join(', ')} per week`}>
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid stroke={GRID} vertical={false}/>
        <XAxis dataKey="weekStart" tickFormatter={value => shortDate(String(value))} tick={tick} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={18}/>
        <YAxis allowDecimals={false} tick={tick} tickLine={false} axisLine={false} width={40}/>
        <Tooltip contentStyle={tooltipStyle} labelFormatter={value => `Week of ${shortDate(String(value))}`} cursor={{ stroke: '#94a3b8', strokeDasharray: '3 3' }}/>
        {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#475569' }}/>}
        {series.map(s => <Area key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} fill={s.color} fillOpacity={0.08} dot={false} animationDuration={450} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}/>)}
      </AreaChart>
    </ResponsiveContainer>
  </div>
}

/** Ranked horizontal bars for one series (identity is in the labels, so one colour). */
export function HorizontalBars({ data, color = SERIES[0], height, valueLabel = 'Count' }: { data: { label: string; value: number }[]; color?: string; height?: number; valueLabel?: string }) {
  const h = height ?? Math.max(120, data.length * 38 + 16)
  return <div style={{ height: h }} role="img" aria-label={data.map(d => `${d.label} ${d.value}`).join(', ')}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 4 }} barCategoryGap={8}>
        <XAxis type="number" hide allowDecimals={false}/>
        <YAxis type="category" dataKey="label" width={128} tick={{ ...tick, fill: '#475569' }} tickLine={false} axisLine={false}/>
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148,163,184,.12)' }} formatter={value => [value, valueLabel]}/>
        <Bar dataKey="value" name={valueLabel} fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} animationDuration={450}>
          <LabelList dataKey="value" position="right" style={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}/>
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </div>
}

/** Vertical bars; each bar may carry its own colour when bars are different entities (e.g. departments). */
export function ColumnChart({ data, height = 220, valueLabel = 'Count' }: { data: { label: string; value: number; color?: string }[]; height?: number; valueLabel?: string }) {
  return <div style={{ height }} role="img" aria-label={data.map(d => `${d.label} ${d.value}`).join(', ')}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 18, right: 8, bottom: 0, left: -16 }} barCategoryGap="28%">
        <CartesianGrid stroke={GRID} vertical={false}/>
        <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: GRID }} interval={0}/>
        <YAxis allowDecimals={false} tick={tick} tickLine={false} axisLine={false} width={40}/>
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148,163,184,.12)' }} formatter={value => [value, valueLabel]}/>
        <Bar dataKey="value" name={valueLabel} radius={[4, 4, 0, 0]} maxBarSize={44} animationDuration={450}>
          {data.map(d => <Cell key={d.label} fill={d.color ?? SERIES[0]}/>)}
          <LabelList dataKey="value" position="top" style={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}/>
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </div>
}

/** The journey funnel: ordered stages, one hue, each bar labelled with its count and share. */
export function Funnel({ steps }: { steps: { label: string; count: number; percentOfCaptured: number }[] }) {
  const max = Math.max(1, ...steps.map(step => step.count))
  return <ol className="space-y-2.5" aria-label="Journey funnel">
    {steps.map((step, index) => <li key={step.label} className="group grid grid-cols-[minmax(0,9.5rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,12rem)_1fr]" title={`${step.label}: ${step.count} (${step.percentOfCaptured}% of captured)`}>
      <span className="truncate text-xs font-medium text-slate-700"><span className="mr-1.5 text-slate-400">{index + 1}</span>{step.label}</span>
      <span className="flex items-center gap-2">
        <span className="h-7 rounded-r-[4px] transition-[filter] group-hover:brightness-95" style={{ width: `${Math.max(2, (step.count / max) * 100)}%`, background: SERIES[0], opacity: 1 - index * 0.11 }}/>
        <span className="shrink-0 text-xs tabular-nums text-slate-600"><strong className="text-slate-900">{step.count}</strong> · {step.percentOfCaptured}%</span>
      </span>
    </li>)}
  </ol>
}

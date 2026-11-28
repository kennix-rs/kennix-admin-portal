import { AlertTriangle, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../lib/utils'
import { DEPARTMENT_COLOR } from '../lib/palette'
import type { ApiError } from '../services/api'
import { Badge, Button, Card } from './ui'

/** A headline number. `to` makes the whole tile a link. */
export function Kpi({ label, value, detail, icon, tone = 'teal', to }: { label: string; value: ReactNode; detail?: ReactNode; icon?: ReactNode; tone?: 'teal' | 'navy' | 'gold' | 'red' | 'violet'; to?: string }) {
  const body = <Card className="stat-card h-full">
    {icon && <div className={cn('stat-icon', `stat-${tone}`)}>{icon}</div>}
    <div className="min-w-0"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{value}</p>{detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}</div>
  </Card>
  return to ? <Link to={to} className="stat-link">{body}</Link> : body
}

export function ChartCard({ title, description, children, actions, className }: { title: string; description?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return <Card className={cn('flex flex-col', className)}>
    <div className="section-title"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{actions}</div>
    <div className="flex-1 p-4">{children}</div>
  </Card>
}

export function DepartmentBadge({ code, label }: { code: string; label: string }) {
  return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"><span className="h-2.5 w-2.5 rounded-full" style={{ background: DEPARTMENT_COLOR[code] ?? '#94a3b8' }} aria-hidden="true"/>{label}</span>
}

export function RoleBadge({ code, label }: { code: string; label: string }) {
  const tone = code === 'admin' ? 'violet' : code === 'manager' ? 'blue' : code === 'team_lead' ? 'teal' : 'slate'
  return <Badge tone={tone}>{label}</Badge>
}

export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return <div className="space-y-4" aria-busy="true" aria-label="Loading">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200/60"/>)}</div>
    {Array.from({ length: rows }, (_, i) => <div key={i} className="h-64 animate-pulse rounded-xl bg-slate-200/60"/>)}
  </div>
}

export function ErrorState({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  return <Card className="flex flex-col items-center gap-3 p-10 text-center">
    <span className="grid h-12 w-12 place-items-center rounded-xl bg-red-50 text-red-600"><AlertTriangle/></span>
    <h2 className="font-semibold text-slate-900">Couldn’t load this page</h2>
    <p className="max-w-md text-sm text-slate-600">{error.message}</p>
    <Button variant="secondary" onClick={onRetry}><RefreshCw size={15}/> Try again</Button>
  </Card>
}

/** A small "updated just now · Refresh" control for dashboard headers. */
export function RefreshButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return <Button variant="secondary" size="sm" onClick={onClick} disabled={loading}><RefreshCw size={14} className={loading ? 'animate-spin' : ''}/> {loading ? 'Refreshing…' : 'Refresh'}</Button>
}

/** A horizontal meter with its count and share, for short ranked lists. */
export function MeterRow({ label, count, total, color = '#2a78d6', hint }: { label: ReactNode; count: number; total: number; color?: string; hint?: ReactNode }) {
  const share = total ? Math.round((count / total) * 100) : 0
  return <div className="py-2">
    <div className="flex items-baseline justify-between gap-3 text-xs"><span className="min-w-0 truncate font-medium text-slate-700">{label}</span><span className="shrink-0 tabular-nums text-slate-600"><strong className="text-slate-900">{count}</strong>{total ? ` · ${share}%` : ''}</span></div>
    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${share}%`, background: color }}/></div>
    {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
  </div>
}

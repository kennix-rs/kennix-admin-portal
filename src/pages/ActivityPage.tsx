import { Activity, UserCog } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { DepartmentBadge, ErrorState, RefreshButton } from '../components/dashboard'
import { Card, EmptyState, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { formatDate } from '../lib/utils'
import { adminApi } from '../services/api'

const FILTERS = [
  { value: '', label: 'Everything' }, { value: 'telesales', label: 'Telesales' }, { value: 'land_sourcing', label: 'Land Sourcing' },
  { value: 'sales', label: 'Sales' }, { value: 'architecture', label: 'Architecture' },
  { value: 'projects', label: 'Project Management' }, { value: 'customer_support', label: 'Customer Support' }, { value: 'finance', label: 'Finance' }, { value: 'accounts', label: 'Account changes' },
]

export function ActivityPage() {
  const [params, setParams] = useSearchParams()
  const filter = params.get('department') ?? ''
  const { data, error, loading, reload } = useResource(() => adminApi.activity(filter), [filter])
  return <>
    <PageHeader eyebrow="Administration" title="Activity" description="The latest changes across every portal, and every account change the super admin made." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter activity">
      {FILTERS.map(item => <button key={item.value} role="tab" aria-selected={filter === item.value} onClick={() => setParams(item.value ? { department: item.value } : {}, { replace: true })}
        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${filter === item.value ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}>{item.label}</button>)}
    </div>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : <Card>
      {data && data.length === 0 ? <EmptyState title="Nothing yet" description="Activity appears here as the teams work."/> : <ul className="divide-y divide-slate-100" aria-busy={loading}>{(data ?? []).map((item, index) => <li key={`${item.at}-${index}`} className="flex gap-3 p-4">
        <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${item.kind === 'account' ? 'bg-violet-50 text-violet-700' : 'bg-teal-50 text-teal-700'}`}>{item.kind === 'account' ? <UserCog size={16}/> : <Activity size={16}/>}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><strong className="text-sm text-slate-900">{item.type}</strong>{item.department ? <DepartmentBadge code={item.department.code} label={item.department.label}/> : <span className="text-xs font-semibold text-violet-700">Accounts</span>}<span className="font-mono text-[11px] text-slate-500">{item.subject}</span></div>
          <p className="mt-0.5 text-sm text-slate-600">{item.description}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">{item.actor} · {formatDate(item.at)}</p>
        </div>
      </li>)}</ul>}
    </Card>}
  </>
}

import type { ReactNode } from 'react'
import { ArrowRight, Briefcase, Headset, Map, UserCheck, Users, Workflow } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ColumnChart, Funnel, WeeklyAreaChart } from '../components/charts'
import { ChartCard, ErrorState, Kpi, LoadingBlock, MeterRow, RefreshButton } from '../components/dashboard'
import { Card, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { DEPARTMENT_COLOR, SERIES } from '../lib/palette'
import { formatDate, percent } from '../lib/utils'
import { adminApi } from '../services/api'
import type { Overview } from '../types'

export function OverviewPage() {
  const { data, error, loading, reload } = useResource(adminApi.overview)
  return <>
    <PageHeader eyebrow="Super admin" title="Company overview" description="Every portal at a glance: people, the journey from lead to land, and the last 12 weeks." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : !data ? <LoadingBlock/> : <OverviewBody data={data}/>}
  </>
}

function OverviewBody({ data }: { data: Overview }) {
  const { accounts, journeys, funnel, weekly, portals } = data
  const sent = funnel.find(step => step.key === 'sent_to_sales')?.count ?? 0
  const departments = accounts.byDepartment.filter(row => row.count > 0 || ['telesales', 'land_sourcing', 'sales'].includes(row.department.code))
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Active accounts" value={accounts.active} detail={`${accounts.inactive} inactive · ${accounts.neverSignedIn} never signed in`} icon={<Users size={20}/>} tone="violet" to="/accounts"/>
      <Kpi label="Signed in this week" value={`${accounts.signedInLast7Days} of ${accounts.active}`} detail={`${percent(accounts.signedInLast7Days, accounts.active)}% of active accounts`} icon={<UserCheck size={20}/>} tone="navy"/>
      <Kpi label="Journeys" value={journeys.total} detail={`${journeys.createdLast30Days} new in the last 30 days`} icon={<Workflow size={20}/>} tone="teal" to="/telesales"/>
      <Kpi label="Lead → Sales conversion" value={`${percent(sent, journeys.total)}%`} detail={`${sent} of ${journeys.total} journeys reached Sales`} icon={<ArrowRight size={20}/>} tone="gold" to="/sales"/>
    </div>

    <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
      <ChartCard title="Journey funnel" description="From the first lead to land identified, across Telesales, Land Sourcing and Sales">
        <Funnel steps={funnel}/>
      </ChartCard>
      <ChartCard title="People by department" description="Active roles (a person can hold one role per department)">
        <ColumnChart data={departments.map(row => ({ label: row.department.label, value: row.count, color: DEPARTMENT_COLOR[row.department.code] }))} valueLabel="People"/>
      </ChartCard>
    </div>

    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard title="Leads and handoffs per week" description="New leads, journeys sent to Sales and land identified">
        <WeeklyAreaChart data={weekly} series={[
          { key: 'leads', label: 'New leads', color: SERIES[0] },
          { key: 'sentToSales', label: 'Sent to Sales', color: SERIES[2] },
          { key: 'landIdentified', label: 'Land identified', color: SERIES[1] },
        ]}/>
      </ChartCard>
      <ChartCard title="Telesales calls per week" description="Every logged call, all dispositions (its own scale, so the counts above stay readable)">
        <WeeklyAreaChart data={weekly} series={[{ key: 'calls', label: 'Calls', color: SERIES[0] }]}/>
      </ChartCard>
    </div>

    <div className="grid gap-5 lg:grid-cols-3">
      <PortalCard to="/telesales" icon={<Headset size={18}/>} color={DEPARTMENT_COLOR.telesales} title="Telesales" people={portals.telesales.people} rows={[
        ['Open leads', portals.telesales.openLeads], ['Interested, being qualified', portals.telesales.interested], ['Overdue follow-ups', portals.telesales.overdueFollowUps],
      ]} alert={portals.telesales.overdueFollowUps > 0 ? `${portals.telesales.overdueFollowUps} follow-ups are overdue` : undefined}/>
      <PortalCard to="/land-sourcing" icon={<Map size={18}/>} color={DEPARTMENT_COLOR.land_sourcing} title="Land Sourcing" people={portals.landSourcing.people} rows={[
        ['Open requirements', portals.landSourcing.openRequests], ['Land identified', portals.landSourcing.landIdentified], ['Active agents', portals.landSourcing.activeAgents],
      ]}/>
      <PortalCard to="/sales" icon={<Briefcase size={18}/>} color={DEPARTMENT_COLOR.sales} title="Sales" people={portals.sales.people} rows={[
        ['Journeys received', portals.sales.received], ['Upcoming meetings', portals.sales.upcomingMeetings], ['Sent back to Telesales', portals.sales.sentBack],
      ]}/>
    </div>

    <div className="grid gap-5 lg:grid-cols-2">
      <ChartCard title="Where leads come from" description={`${journeys.total} journeys by lead source`}>
        {[...journeys.bySource].sort((a, b) => b.count - a.count).map(row => <MeterRow key={row.source.code} label={row.source.label} count={row.count} total={journeys.total}/>)}
      </ChartCard>
      <ChartCard title="Roles" description="Active roles across every department">
        {accounts.byRole.map(row => <MeterRow key={row.role.code} label={row.role.label} count={row.count} total={accounts.byRole.reduce((sum, item) => sum + item.count, 0)} color={SERIES[6]}/>)}
      </ChartCard>
    </div>
    <p className="text-right text-[11px] text-slate-400">Live from the KENNIX API · {formatDate(data.generatedAt)}</p>
  </div>
}

function PortalCard({ to, icon, color, title, people, rows, alert }: { to: string; icon: ReactNode; color: string; title: string; people: number; rows: [string, number][]; alert?: string }) {
  return <Card className="flex flex-col p-5">
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-lg text-white" style={{ background: color }}>{icon}</span>
      <div><h2 className="text-sm font-bold text-slate-900">{title}</h2><p className="text-xs text-slate-500">{people} {people === 1 ? 'person' : 'people'}</p></div>
    </div>
    <dl className="mt-4 flex-1 divide-y divide-slate-100">{rows.map(([label, value]) => <div key={label} className="flex items-center justify-between py-2 text-sm"><dt className="text-slate-600">{label}</dt><dd className="font-bold tabular-nums text-slate-900">{value}</dd></div>)}</dl>
    {alert && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">{alert}</p>}
    <Link to={to} className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-900">Open {title} dashboard <ArrowRight size={14}/></Link>
  </Card>
}

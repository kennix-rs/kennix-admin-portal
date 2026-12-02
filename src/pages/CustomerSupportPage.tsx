import { Clock3, LifeBuoy, Smile, UsersRound } from 'lucide-react'
import { ColumnChart, WeeklyAreaChart } from '../components/charts'
import { ChartCard, ErrorState, Kpi, LoadingBlock, MeterRow, RefreshButton } from '../components/dashboard'
import { TeamTable } from '../components/team'
import { Badge, Card, EmptyState, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { DEPARTMENT_COLOR, SERIES } from '../lib/palette'
import { adminApi } from '../services/api'
import type { CustomerSupportStats } from '../types'

export function CustomerSupportPage() {
  const { data, error, loading, reload } = useResource(adminApi.customerSupport)
  return <>
    <PageHeader eyebrow="Portal dashboard" title="Customer Support" description="Onboarded customers and their tickets: SLA, escalations, satisfaction and each CSM executive’s load." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : !data ? <LoadingBlock/> : <Body data={data}/>}
  </>
}

function Body({ data }: { data: CustomerSupportStats }) {
  const t = data.tickets
  const s = data.satisfaction
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Customers" value={data.customers} detail={`${data.welcomeCallsDue} welcome call(s) still due`} icon={<UsersRound size={20}/>} tone="navy"/>
      <Kpi label="Open tickets" value={t.open} detail={`${t.total} in all · ${t.reopened} reopened`} icon={<LifeBuoy size={20}/>} tone="teal"/>
      <Kpi label="SLA breached" value={t.breached} detail={`${t.approaching} approaching the deadline`} icon={<Clock3 size={20}/>} tone={t.breached ? 'red' : 'teal'}/>
      <Kpi label="Satisfaction" value={s.average === null ? '—' : `${s.average} / 5`} detail={`${s.responses} response(s) · resolved in ${data.averageDaysToResolve ?? '—'} days on average`} icon={<Smile size={20}/>} tone="gold"/>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <ChartCard title="Tickets by status" description="New → Assigned → In Progress → Resolved → Awaiting Confirmation → Closed">
        <ColumnChart data={data.byStatus.map(row => ({ label: row.label, value: row.count, color: DEPARTMENT_COLOR.customer_support }))} valueLabel="Tickets"/>
      </ChartCard>
      <ChartCard title="New tickets per week" description="From every channel">
        <WeeklyAreaChart data={data.weeklyOpened} series={[{ key: 'count', label: 'Tickets', color: DEPARTMENT_COLOR.customer_support }]}/>
      </ChartCard>
    </div>
    <div className="grid gap-5 lg:grid-cols-3">
      <ChartCard title="Open tickets by department" description="The department that resolves them">
        {data.byDepartment.map(row => <MeterRow key={row.label} label={row.label} count={row.count} total={t.open} color={DEPARTMENT_COLOR.customer_support}/>)}
      </ChartCard>
      <ChartCard title="Open tickets by priority" description="Critical: 1 working day · High 2 · Medium 3 · Low 5">
        {data.byPriority.map(row => <MeterRow key={row.label} label={row.label} count={row.count} total={t.open} color={SERIES[7]}/>)}
      </ChartCard>
      <ChartCard title="Where tickets come from" description={`${data.followUps.open} follow-ups open, ${data.followUps.overdue} overdue`}>
        {data.bySource.map(row => <MeterRow key={row.label} label={row.label} count={row.count} total={t.total} color={SERIES[0]}/>)}
      </ChartCard>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <Card>
        <div className="section-title"><div><h2>Escalated tickets</h2><p>Level 1 CSM Team Leader · 2 CSM Manager & department head · 3 Operations Head · 4 Senior Management</p></div></div>
        {data.escalations.length === 0 ? <EmptyState title="No escalations" description="Escalated open tickets show here."/> : <ul className="divide-y divide-slate-100">{data.escalations.map(row => <li key={row.number} className="p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-slate-900">{row.number} · {row.customer}</strong><Badge tone="red">Level {row.level}</Badge></div>
          <p className="mt-1 text-slate-600">{row.subject}</p><p className="mt-1 text-xs text-slate-400">{row.owner} · {row.status}</p>
        </li>)}</ul>}
      </Card>
      <ChartCard title="Customer ratings" description="After a ticket is resolved">
        {s.labels.map((label, i) => <MeterRow key={label} label={label} count={s.byRating[i] ?? 0} total={s.responses} color={SERIES[3]}/>)}
      </ChartCard>
    </div>
    <Card>
      <div className="section-title"><div><h2>Customer Support team</h2><p>Customers and open tickets per CSM</p></div></div>
      <TeamTable rows={data.team} columns={[
        { header: 'Customers', cell: row => row.customers, align: 'right' },
        { header: 'Open tickets', cell: row => row.openTickets, align: 'right' },
        { header: 'SLA breached', cell: row => row.breached, align: 'right' },
        { header: 'Overdue follow-ups', cell: row => row.overdueFollowUps, align: 'right' },
      ]}/>
    </Card>
  </div>
}

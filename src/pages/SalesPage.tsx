import { CalendarClock, Inbox, LandPlot, Undo2 } from 'lucide-react'
import { WeeklyAreaChart } from '../components/charts'
import { ChartCard, ErrorState, Kpi, LoadingBlock, MeterRow, RefreshButton } from '../components/dashboard'
import { TeamTable } from '../components/team'
import { Badge, Card, EmptyState, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { DEPARTMENT_COLOR } from '../lib/palette'
import { formatDate } from '../lib/utils'
import { adminApi } from '../services/api'
import type { SalesStats } from '../types'

export function SalesPage() {
  const { data, error, loading, reload } = useResource(adminApi.sales)
  return <>
    <PageHeader eyebrow="Portal dashboard" title="Sales" description="Journeys Telesales handed to Sales, their meetings and land, and the ones Sales sent back." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : !data ? <LoadingBlock/> : <Body data={data}/>}
  </>
}

function Body({ data }: { data: SalesStats }) {
  return <div className="space-y-5">
    {!data.pipelineAvailable && <Card className="border-sky-200 bg-sky-50/60 p-4 text-sm text-sky-900">
      <strong className="block">The Sales pipeline isn’t on the backend yet</strong>
      <span className="mt-1 block text-xs leading-5">These numbers come from what the backend knows today: the Telesales handoff, the fixed meeting, Land Sourcing’s status and journeys sent back. Meetings done, site visits, quotations and payments will show here once the Sales CRM moves onto the backend (Phase 3).</span>
    </Card>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Journeys received" value={data.received} detail={data.byQueue.map(row => `${row.count} ${row.queue.code === 'new_leads' ? 'own land' : 'land sourcing'}`).join(' · ')} icon={<Inbox size={20}/>} tone="navy"/>
      <Kpi label="Upcoming meetings" value={data.meetings.upcoming} detail={`${data.meetings.past} meeting time(s) already passed`} icon={<CalendarClock size={20}/>} tone="teal"/>
      <Kpi label="Land identified" value={`${data.land.identified} of ${data.land.identified + data.land.waiting}`} detail={`${data.land.waiting} land sourcing journeys still waiting`} icon={<LandPlot size={20}/>} tone="gold"/>
      <Kpi label="Sent back to Telesales" value={data.sentBack.length} detail="Not interested before a meeting, or unreachable" icon={<Undo2 size={20}/>} tone={data.sentBack.length ? 'red' : 'teal'}/>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <ChartCard title="Journeys received per week" description="Handoffs from Telesales">
        <WeeklyAreaChart data={data.weeklyReceived} series={[{ key: 'count', label: 'Received', color: DEPARTMENT_COLOR.sales }]}/>
      </ChartCard>
      <ChartCard title="Intake queues" description="Own land (New Leads) or land to source">
        {data.byQueue.map(row => <MeterRow key={row.queue.code} label={row.queue.label} count={row.count} total={data.received} color={DEPARTMENT_COLOR.sales}/>)}
      </ChartCard>
    </div>
    <Card>
      <div className="section-title"><div><h2>Latest handoffs</h2><p>The 12 journeys most recently sent to Sales</p></div></div>
      {data.recent.length === 0 ? <EmptyState title="Nothing handed over yet" description="Journeys appear here when Telesales sends them to Sales."/> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Journey</th><th>Customer</th><th>Queue</th><th>Sent</th><th>Meeting</th><th>Land</th></tr></thead>
        <tbody>{data.recent.map(row => <tr key={row.journeyId}>
          <td className="font-mono text-[11px]">{row.journeyId}</td>
          <td className="font-semibold text-slate-800">{row.customer}{row.sentBack && <Badge tone="red" className="ml-2">Sent back</Badge>}</td>
          <td>{row.queue === 'new_lead_for_land_sourcing' ? 'Land sourcing' : 'Own land'}</td>
          <td className="whitespace-nowrap">{formatDate(row.sentAt, false)}</td>
          <td className="whitespace-nowrap">{formatDate(row.meetingAt)}</td>
          <td>{row.landStatus ? <Badge tone={['Land Identified', 'Sent to Sales'].includes(row.landStatus) ? 'green' : 'amber'}>{row.landStatus}</Badge> : <span className="text-slate-400">Own land</span>}</td>
        </tr>)}</tbody>
      </table></div>}
    </Card>
    <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
      <Card>
        <div className="section-title"><div><h2>Sent back to Telesales</h2><p>Sales’ reason goes with the journey</p></div></div>
        {data.sentBack.length === 0 ? <EmptyState title="None sent back" description="Journeys Sales returns show here."/> : <ul className="divide-y divide-slate-100">{data.sentBack.map(row => <li key={row.journeyId} className="p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-slate-900">{row.customer}</strong><span className="font-mono text-[11px] text-slate-500">{row.journeyId}</span></div>
          <p className="mt-1 text-slate-600">“{row.reason}”</p><p className="mt-1 text-xs text-slate-400">{row.by} · {formatDate(row.at)}</p>
        </li>)}</ul>}
      </Card>
      <Card>
        <div className="section-title"><div><h2>Sales team</h2><p>Accounts with a Sales role</p></div></div>
        <TeamTable rows={data.team} columns={[]}/>
      </Card>
    </div>
  </div>
}

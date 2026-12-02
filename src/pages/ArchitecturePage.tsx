import { ClipboardList, Compass, FileSignature, Wallet } from 'lucide-react'
import { HorizontalBars, WeeklyAreaChart } from '../components/charts'
import { ChartCard, ErrorState, Kpi, LoadingBlock, MeterRow, RefreshButton } from '../components/dashboard'
import { TeamTable } from '../components/team'
import { Badge, Card, EmptyState, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { DEPARTMENT_COLOR, SERIES } from '../lib/palette'
import { formatDate, formatINR } from '../lib/utils'
import { adminApi } from '../services/api'
import type { ArchitectureStats } from '../types'

export function ArchitecturePage() {
  const { data, error, loading, reload } = useResource(adminApi.architecture)
  return <>
    <PageHeader eyebrow="Portal dashboard" title="Architecture" description="Estimates from Sales’ Interested journeys, projects through the 14-stage master process flow, sign-offs waiting and each architect’s load." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : !data ? <LoadingBlock/> : <Body data={data}/>}
  </>
}

function Body({ data }: { data: ArchitectureStats }) {
  const openEstimates = data.estimates.byStage.filter(row => !['Deal closed', 'Booked'].includes(row.label)).reduce((sum, row) => sum + row.count, 0)
  const percent = data.initialPayment.due ? Math.round(data.initialPayment.received / data.initialPayment.due * 100) : 0
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Estimates" value={data.estimates.total} detail={`${openEstimates} still with the architect or Sales`} icon={<ClipboardList size={20}/>} tone="navy"/>
      <Kpi label="Active projects" value={data.projects.active} detail={`${data.projects.total - data.projects.active} handed over to Project Management`} icon={<Compass size={20}/>} tone="teal"/>
      <Kpi label="Waiting for sign-off" value={data.waitingSignOff.length} detail="Checkpoints requested, not yet signed off" icon={<FileSignature size={20}/>} tone={data.waitingSignOff.length ? 'gold' : 'teal'}/>
      <Kpi label="20% initial payment" value={`${percent}%`} detail={`${formatINR(data.initialPayment.received)} of ${formatINR(data.initialPayment.due)} received`} icon={<Wallet size={20}/>} tone="violet"/>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard title="Estimates by stage" description="Client requirement → rough quotation → shared → deal closed → booked">
        {data.estimates.byStage.map(row => <MeterRow key={row.label} label={row.label} count={row.count} total={data.estimates.total} color={DEPARTMENT_COLOR.architecture}/>)}
      </ChartCard>
      <ChartCard title="Projects by part of the flow" description={`${data.projects.total} projects`}>
        {data.projects.byGroup.map(row => <MeterRow key={row.label} label={row.label} count={row.count} total={data.projects.total} color={DEPARTMENT_COLOR.architecture}/>)}
      </ChartCard>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <ChartCard title="New estimates and projects per week" description="Interested journeys from Sales and token payments">
        <WeeklyAreaChart data={data.weekly} series={[{ key: 'estimates', label: 'Estimates', color: SERIES[0] }, { key: 'projects', label: 'Projects', color: DEPARTMENT_COLOR.architecture }]}/>
      </ChartCard>
      <ChartCard title="Where active projects are" description="Current stage or checkpoint">
        <HorizontalBars data={data.projects.byPhase.filter(row => row.count > 0).map(row => ({ label: row.label, value: row.count }))} color={DEPARTMENT_COLOR.architecture} valueLabel="Projects"/>
      </ChartCard>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <Card>
        <div className="section-title"><div><h2>Checkpoints waiting for sign-off</h2><p>A Team Lead or the Head signs off; never the project’s own architect</p></div></div>
        {data.waitingSignOff.length === 0 ? <EmptyState title="Nothing waiting" description="Requested checkpoints show here until they are signed off."/> : <ul className="divide-y divide-slate-100">{data.waitingSignOff.map(row => <li key={row.journeyId} className="p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-slate-900">{row.customer}</strong><span className="font-mono text-[11px] text-slate-500">{row.journeyId}</span></div>
          <p className="mt-1 text-slate-600">{row.checkpoint}</p><p className="mt-1 text-xs text-slate-400">{row.architect} · requested {formatDate(row.requestedAt)}</p>
        </li>)}</ul>}
      </Card>
      <Card>
        <div className="section-title"><div><h2>Needs the Head’s attention</h2><p>Stopped projects and final quotations more than ±20% off</p></div></div>
        {data.stopped.length + data.quotationOutside.length === 0 ? <EmptyState title="All clear" description="No stopped project and no final quotation outside ±20%."/> : <ul className="divide-y divide-slate-100">
          {data.stopped.map(row => <li key={`s-${row.journeyId}`} className="p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-slate-900">{row.customer}</strong><Badge tone="red">Stopped</Badge></div><p className="mt-1 text-slate-600">{row.reason}</p><p className="mt-1 text-xs text-slate-400">{row.architect} · {row.journeyId}</p></li>)}
          {data.quotationOutside.map(row => <li key={`q-${row.journeyId}`} className="p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-slate-900">{row.customer}</strong><Badge tone="amber">{row.percent > 0 ? '+' : ''}{row.percent}% vs rough quotation</Badge></div><p className="mt-1 text-xs text-slate-400">{row.architect} · {row.journeyId} · only the Head signs off checkpoint 3</p></li>)}
        </ul>}
      </Card>
    </div>
    <Card>
      <div className="section-title"><div><h2>Architecture team</h2><p>Estimates and projects per architect</p></div></div>
      <TeamTable rows={data.team} columns={[
        { header: 'Open estimates', cell: row => row.estimatesOpen, align: 'right' },
        { header: 'Active projects', cell: row => row.projectsActive, align: 'right' },
        { header: 'Handed over', cell: row => row.handedOver, align: 'right' },
        { header: 'Waiting sign-off', cell: row => row.waitingSignOff, align: 'right' },
      ]}/>
    </Card>
  </div>
}

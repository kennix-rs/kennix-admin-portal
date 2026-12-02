import { AlertTriangle, Building2, HardHat, IndianRupee } from 'lucide-react'
import { HorizontalBars } from '../components/charts'
import { ChartCard, ErrorState, Kpi, LoadingBlock, MeterRow, RefreshButton } from '../components/dashboard'
import { TeamTable } from '../components/team'
import { Badge, Card, EmptyState, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { DEPARTMENT_COLOR, SERIES } from '../lib/palette'
import { formatINR } from '../lib/utils'
import { adminApi } from '../services/api'
import type { ProjectManagementStats } from '../types'

export function ProjectManagementPage() {
  const { data, error, loading, reload } = useResource(adminApi.projectManagement)
  return <>
    <PageHeader eyebrow="Portal dashboard" title="Project Management" description="Projects from the Architecture handover to the end of the defect liability period: construction, quality, money and each project manager’s load." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : !data ? <LoadingBlock/> : <Body data={data}/>}
  </>
}

function Body({ data }: { data: ProjectManagementStats }) {
  const building = data.byGroup.find(row => row.label === 'Construction')?.count ?? 0
  const quality = data.quality
  const issues = quality.openNcrs + quality.openEscalations + quality.pendingChanges
  const percent = data.money.contractValue ? Math.round(data.money.received / data.money.contractValue * 100) : 0
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Projects" value={data.total} detail={`${data.incoming} more arriving from Architecture`} icon={<Building2 size={20}/>} tone="navy"/>
      <Kpi label="In construction" value={building} detail="Stages 5–8, one construction stage at a time" icon={<HardHat size={20}/>} tone="teal"/>
      <Kpi label="Collected" value={`${percent}%`} detail={`${formatINR(data.money.received)} of ${formatINR(data.money.contractValue)}`} icon={<IndianRupee size={20}/>} tone="violet"/>
      <Kpi label="Open issues" value={issues} detail={`${quality.openNcrs} NCR · ${quality.openEscalations} escalation · ${quality.pendingChanges} change`} icon={<AlertTriangle size={20}/>} tone={issues ? 'red' : 'teal'}/>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard title="Projects by part of the flow" description={`${data.total} projects`}>
        {data.byGroup.map(row => <MeterRow key={row.label} label={row.label} count={row.count} total={data.total} color={DEPARTMENT_COLOR.projects}/>)}
      </ChartCard>
      <ChartCard title="Construction stage now" description={`${building} projects in construction`}>
        <HorizontalBars data={data.byConstructionStage.map(row => ({ label: row.label, value: row.count }))} color={DEPARTMENT_COLOR.projects} valueLabel="Projects"/>
      </ChartCard>
    </div>
    <div className="grid gap-5 lg:grid-cols-3">
      <ChartCard title="CRM status" description="The document’s status table">
        {data.byStatus.map(row => <MeterRow key={row.label} label={row.label} count={row.count} total={data.total} color={SERIES[0]}/>)}
      </ChartCard>
      <ChartCard title="Money" description="Contract value includes approved variations">
        <dl className="grid gap-3 text-sm">
          {[['Contract value', data.money.contractValue], ['Received', data.money.received], ['Recommended, not yet paid', data.money.pending], ['Balance', data.money.balance]].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-0"><dt className="text-slate-500">{label}</dt><dd className="font-semibold text-slate-900">{formatINR(Number(value))}</dd></div>)}
        </dl>
      </ChartCard>
      <ChartCard title="Quality and site registers" description="Open items across every project">
        <dl className="grid gap-3 text-sm">
          {[['Open NCRs', quality.openNcrs], ['Open snags', quality.openSnags], ['Open escalations', quality.openEscalations], ['Changes waiting for a decision', quality.pendingChanges], ['Open service requests (warranty)', quality.openServiceRequests]].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-0"><dt className="text-slate-500">{label}</dt><dd className="font-semibold text-slate-900">{value}</dd></div>)}
        </dl>
      </ChartCard>
    </div>
    <Card>
      <div className="section-title"><div><h2>Projects needing attention</h2><p>Open NCRs, escalations and changes waiting for a decision</p></div></div>
      {data.attention.length === 0 ? <EmptyState title="All clear" description="No open NCR, escalation or pending change."/> : <ul className="divide-y divide-slate-100">{data.attention.map(row => <li key={row.journeyId} className="p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-slate-900">{row.customer}</strong><span className="font-mono text-[11px] text-slate-500">{row.journeyId}</span></div>
        <div className="mt-2 flex flex-wrap gap-1.5">{row.reasons.map(reason => <Badge key={reason} tone="amber">{reason}</Badge>)}</div>
        <p className="mt-1 text-xs text-slate-400">{row.projectManager} · {row.status}</p>
      </li>)}</ul>}
    </Card>
    <Card>
      <div className="section-title"><div><h2>Project Management team</h2><p>Project managers’ projects and open quality items</p></div></div>
      <TeamTable rows={data.team} columns={[
        { header: 'Projects', cell: row => row.projects, align: 'right' },
        { header: 'In construction', cell: row => row.inConstruction, align: 'right' },
        { header: 'Open NCRs', cell: row => row.openNcrs, align: 'right' },
        { header: 'Open snags', cell: row => row.openSnags, align: 'right' },
      ]}/>
    </Card>
  </div>
}

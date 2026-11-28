import { Clock3, LandPlot, MapPinned, UsersRound } from 'lucide-react'
import { ColumnChart, HorizontalBars } from '../components/charts'
import { ChartCard, ErrorState, Kpi, LoadingBlock, MeterRow, RefreshButton } from '../components/dashboard'
import { TeamTable } from '../components/team'
import { Badge, Card, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { DEPARTMENT_COLOR, SERIES } from '../lib/palette'
import { adminApi } from '../services/api'
import type { LandSourcingStats } from '../types'

export function LandSourcingPage() {
  const { data, error, loading, reload } = useResource(adminApi.landSourcing)
  return <>
    <PageHeader eyebrow="Portal dashboard" title="Land Sourcing" description="Requirements from Telesales, how fast land is found, the Agent Pool and each executive’s load." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : !data ? <LoadingBlock/> : <Body data={data}/>}
  </>
}

function Body({ data }: { data: LandSourcingStats }) {
  const identified = data.statuses.filter(row => ['land_identified', 'shared_with_sales'].includes(row.status.code)).reduce((sum, row) => sum + row.count, 0)
  const outreachTotal = data.outreach.reduce((sum, row) => sum + row.count, 0)
  const optionsTotal = data.options.reduce((sum, row) => sum + row.count, 0)
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Requirements" value={data.total} detail={`${data.open} open`} icon={<MapPinned size={20}/>} tone="navy"/>
      <Kpi label="Land identified" value={identified} detail={`${data.total ? Math.round(identified / data.total * 100) : 0}% of requirements`} icon={<LandPlot size={20}/>} tone="teal"/>
      <Kpi label="Average time to land" value={data.averageDaysToLand === null ? '—' : `${data.averageDaysToLand} days`} detail="From request to land identified" icon={<Clock3 size={20}/>} tone="gold"/>
      <Kpi label="Active agents" value={`${data.agents.active} of ${data.agents.total}`} detail={data.agents.bySource.map(row => `${row.count} via ${row.source.label}`).join(' · ')} icon={<UsersRound size={20}/>} tone="violet"/>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard title="Requirements by status" description="New → Agent Search → Options Found → Land Identified → Sent to Sales">
        <ColumnChart data={data.statuses.map(row => ({ label: row.status.label, value: row.count, color: DEPARTMENT_COLOR.land_sourcing }))} valueLabel="Requirements"/>
      </ChartCard>
      <ChartCard title="How long open requirements have waited" description={`${data.open} still looking for land`}>
        <HorizontalBars data={data.openAgeing.map(row => ({ label: row.label, value: row.count }))} color={DEPARTMENT_COLOR.land_sourcing} valueLabel="Requirements"/>
        {(data.openAgeing.at(-1)?.count ?? 0) > 0 && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{data.openAgeing.at(-1)?.count} requirement(s) have waited over a week. Check them with the team.</p>}
      </ChartCard>
    </div>
    <div className="grid gap-5 lg:grid-cols-3">
      <ChartCard title="Agents by land type" description="An agent can deal in several types">
        {data.agents.byLandType.map(row => <MeterRow key={row.landType.code} label={row.landType.label} count={row.count} total={data.agents.total} color={DEPARTMENT_COLOR.land_sourcing} hint={undefined}/>)}
      </ChartCard>
      <ChartCard title="Agent outreach outcomes" description={`${outreachTotal} contacts with agents`}>
        {data.outreach.map(row => <MeterRow key={row.outcome.code} label={row.outcome.label} count={row.count} total={outreachTotal} color={SERIES[0]}/>)}
      </ChartCard>
      <ChartCard title="Land options" description={`${optionsTotal} options from agents`}>
        {data.options.map(row => <MeterRow key={row.status.code} label={row.status.label} count={row.count} total={optionsTotal} color={SERIES[2]}/>)}
      </ChartCard>
    </div>
    <Card>
      <div className="section-title"><div><h2>Team workload</h2><p>Executives in round-robin get new requirements in turn</p></div></div>
      <TeamTable rows={data.team} columns={[
        { header: 'Round-robin', cell: row => row.inRoundRobin ? <Badge tone="teal">Yes</Badge> : <span className="text-slate-400">No</span> },
        { header: 'Assigned', cell: row => row.assigned, align: 'right' },
        { header: 'Open', cell: row => row.open, align: 'right' },
        { header: 'Land identified', cell: row => row.landIdentified, align: 'right' },
        { header: 'Agent contacts', cell: row => row.outreach, align: 'right' },
      ]}/>
    </Card>
  </div>
}

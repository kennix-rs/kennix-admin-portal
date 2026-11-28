import { ClipboardCheck, Headset, PhoneCall, Target } from 'lucide-react'
import { ColumnChart, HorizontalBars } from '../components/charts'
import { ChartCard, ErrorState, Kpi, LoadingBlock, MeterRow, RefreshButton } from '../components/dashboard'
import { TeamTable } from '../components/team'
import { Badge, Card, PageHeader } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { SERIES } from '../lib/palette'
import { adminApi } from '../services/api'
import type { TelesalesStats } from '../types'

export function TelesalesPage() {
  const { data, error, loading, reload } = useResource(adminApi.telesales)
  return <>
    <PageHeader eyebrow="Portal dashboard" title="Telesales" description="Lead buckets, calls, follow-up discipline, lead sources and each telecaller’s workload." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : !data ? <LoadingBlock/> : <Body data={data}/>}
  </>
}

function Body({ data }: { data: TelesalesStats }) {
  const total = data.buckets.reduce((sum, bucket) => sum + bucket.count, 0)
  const sent = data.buckets.find(bucket => bucket.key === 'sent-to-sales')?.count ?? 0
  const lostTotal = data.lostReasons.reduce((sum, row) => sum + row.count, 0)
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Leads" value={total} detail={`${sent} sent to Sales`} icon={<Headset size={20}/>} tone="navy"/>
      <Kpi label="Calls logged" value={data.calls.total} detail={`${data.calls.last30Days} in the last 30 days`} icon={<PhoneCall size={20}/>} tone="teal"/>
      <Kpi label="Connect rate" value={`${data.calls.connectRatePercent}%`} detail="Calls not RNR or switched off" icon={<Target size={20}/>} tone="gold"/>
      <Kpi label="Follow-up compliance" value={`${data.followUps.compliancePercent}%`} detail={`${data.followUps.open} open · ${data.followUps.overdue} overdue`} icon={<ClipboardCheck size={20}/>} tone={data.followUps.overdue ? 'red' : 'teal'}/>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard title="Lead buckets" description="Where every Telesales lead sits now (the buckets telecallers work from)">
        <ColumnChart data={data.buckets.map(bucket => ({ label: bucket.label, value: bucket.count }))} valueLabel="Leads"/>
      </ChartCard>
      <ChartCard title="Call outcomes" description={`${data.calls.total} calls by disposition`}>
        <HorizontalBars data={[...data.calls.byDisposition].sort((a, b) => b.count - a.count).map(row => ({ label: row.disposition.label, value: row.count }))} valueLabel="Calls"/>
      </ChartCard>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <Card>
        <div className="section-title"><div><h2>Lead sources</h2><p>How many leads each source brings and how many reach Sales</p></div></div>
        <div className="table-wrap"><table className="data-table min-w-[520px]!">
          <thead><tr><th>Source</th><th className="text-right">Leads</th><th className="text-right">Sent to Sales</th><th>Conversion</th></tr></thead>
          <tbody>{[...data.sources].sort((a, b) => b.leads - a.leads).map(row => <tr key={row.source.code}>
            <td className="font-semibold text-slate-800">{row.source.label}</td><td className="text-right tabular-nums">{row.leads}</td><td className="text-right tabular-nums">{row.sentToSales}</td>
            <td><div className="flex items-center gap-2"><div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${row.conversionPercent}%`, background: SERIES[2] }}/></div><span className="tabular-nums">{row.conversionPercent}%</span></div></td>
          </tr>)}</tbody>
        </table></div>
      </Card>
      <ChartCard title="Why leads were lost" description={lostTotal ? `${lostTotal} lost leads with a reason` : 'No lost reasons recorded yet'}>
        {data.lostReasons.map(row => <MeterRow key={row.reason} label={row.reason} count={row.count} total={lostTotal} color={SERIES[7]}/>)}
      </ChartCard>
    </div>
    <Card>
      <div className="section-title"><div><h2>Team workload</h2><p>Every Telesales member; telecallers in round-robin get new leads in turn</p></div></div>
      <TeamTable rows={data.team} columns={[
        { header: 'Round-robin', cell: row => row.inRoundRobin ? <Badge tone="teal">Yes</Badge> : <span className="text-slate-400">No</span> },
        { header: 'Leads', cell: row => row.leads, align: 'right' },
        { header: 'New', cell: row => row.new, align: 'right' },
        { header: 'Follow-up', cell: row => row.followUp, align: 'right' },
        { header: 'Interested', cell: row => row.interested, align: 'right' },
        { header: 'To Sales', cell: row => row.sentToSales, align: 'right' },
        { header: 'Calls (30d)', cell: row => row.callsLast30Days, align: 'right' },
        { header: 'Overdue', cell: row => row.overdueFollowUps ? <span className="font-bold text-red-600">{row.overdueFollowUps}</span> : 0, align: 'right' },
      ]}/>
    </Card>
  </div>
}

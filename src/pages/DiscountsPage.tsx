import { BadgePercent, Check, X } from 'lucide-react'
import { useState } from 'react'
import { DepartmentBadge, ErrorState, LoadingBlock, RefreshButton } from '../components/dashboard'
import { Badge, Button, Card, EmptyState, Field, PageHeader } from '../components/ui'
import { useToast } from '../contexts/ToastContext'
import { useResource } from '../hooks/useResource'
import { formatDate } from '../lib/utils'
import { adminApi, ApiError } from '../services/api'
import type { Discount, PendingDiscount, Price } from '../types'

const rupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`

export function describeDiscount(discount: Pick<Discount, 'kind' | 'type' | 'value'>) {
  const amount = discount.type === 'percent' ? `${discount.value}%` : rupees(discount.value)
  return `${amount} ${discount.kind === 'package' ? 'on the package' : 'on KENNIX’s commission'}`
}

/** The total if this request is approved, worked out the way the backend does (each part rounded). */
export function totalIfApproved(price: Price, discount: Pick<Discount, 'kind' | 'type' | 'value'>) {
  if (discount.kind === 'commission') {
    return price.packageCost + Math.round(price.commission * (1 - discount.value / 100))
  }
  const off = discount.type === 'percent' ? (price.base * discount.value) / 100 : discount.value
  const packageCost = price.base - off
  const commission = (packageCost * price.commissionPercent) / 100
  const commissionShare = price.commission ? price.commissionDiscount / price.commission : 0
  return Math.round(packageCost) + Math.round(commission - commission * commissionShare)
}

const DEPARTMENT_CODE: Record<string, string> = { Sales: 'sales', Architecture: 'architecture' }

function Request({ row, onDecided }: { row: PendingDiscount; onDecided: (rows: PendingDiscount[]) => void }) {
  const { toast } = useToast()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const { discount, price } = row
  const decide = async (approve: boolean) => {
    setBusy(true)
    try {
      onDecided(await adminApi.decideDiscount(row.journeyId, discount.id, approve, note))
      toast(approve ? 'Discount approved' : 'Discount rejected')
    } catch (caught) {
      toast(caught instanceof ApiError ? caught.message : 'Could not save the decision', undefined, 'error')
    } finally {
      setBusy(false)
    }
  }
  return <Card className="p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-base text-slate-950">{row.customer}</strong>
          <span className="font-mono text-xs text-slate-500">{row.journeyId}</span>
          <DepartmentBadge code={DEPARTMENT_CODE[discount.team] ?? discount.department} label={discount.team}/>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">Stage: {row.stage}</p>
      </div>
      <Badge tone="amber">Waiting for approval</Badge>
    </div>
    <div className="mt-4 grid gap-4 md:grid-cols-[1fr_minmax(0,18rem)]">
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-900">{describeDiscount(discount)}</p>
        <p className="mt-1 break-words text-sm text-slate-600">{discount.reason}</p>
        <p className="mt-1 text-xs text-slate-500">Asked by {discount.requestedBy} ({discount.team}), {formatDate(discount.requestedAt)}</p>
      </div>
      {price && <dl className="rounded-lg bg-slate-50 p-3 text-xs">
        <div className="flex justify-between gap-3 py-0.5"><dt className="text-slate-500">{price.package} · {price.area.toLocaleString('en-IN')} sq ft</dt><dd className="font-semibold text-slate-800">{rupees(price.base)}</dd></div>
        <div className="flex justify-between gap-3 py-0.5"><dt className="text-slate-500">Total now</dt><dd className="font-semibold text-slate-800">{rupees(price.total)}</dd></div>
        <div className="mt-1 flex justify-between gap-3 border-t border-slate-200 pt-1.5"><dt className="font-semibold text-slate-700">Total if approved</dt><dd className="font-bold text-slate-950">{rupees(totalIfApproved(price, discount))}</dd></div>
      </dl>}
    </div>
    <div className="mt-4 flex flex-wrap items-end gap-3">
      <div className="min-w-[14rem] flex-1"><Field label="Note (needed to reject)"><input value={note} onChange={event => setNote(event.target.value)}/></Field></div>
      <Button size="sm" disabled={busy} onClick={() => void decide(true)}><Check size={14}/> Approve</Button>
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => void decide(false)}><X size={14}/> Reject</Button>
    </div>
  </Card>
}

/**
 * Discount requests the super admin can decide (CRM corrections 2, item 16): every pending request,
 * including a Manager's own, which only the super admin can approve. The Team Lead or Manager
 * usually decides in their own portal; this is the company-wide view.
 */
export function DiscountsPage() {
  const { data, error, loading, reload, setData } = useResource(() => adminApi.discounts())
  return <>
    <PageHeader eyebrow="Administration" title="Discount approvals" description="Package and commission discounts waiting for approval. A discount changes the price only once it is approved." actions={<RefreshButton loading={loading} onClick={() => void reload()}/>}/>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/>
      : !data ? <LoadingBlock/>
      : data.length === 0 ? <Card><EmptyState title="Nothing to approve" description="Discount requests from Sales and Architecture appear here until someone decides them."/></Card>
      : <div className="space-y-4" aria-busy={loading}>
        <p className="flex items-center gap-2 text-sm text-slate-600"><BadgePercent size={16} className="text-teal-600"/>{data.length} waiting, oldest first</p>
        {data.map(row => <Request key={row.discount.id} row={row} onDecided={setData}/>)}
      </div>}
  </>
}

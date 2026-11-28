import { zodResolver } from '@hookform/resolvers/zod'
import { Search, UserPlus, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { RoleFields, TemporaryPasswordDialog, useManagers } from '../components/accounts'
import { DepartmentBadge, ErrorState, RoleBadge } from '../components/dashboard'
import { Avatar, Badge, Button, Card, EmptyState, Field, Modal, PageHeader } from '../components/ui'
import { useToast } from '../contexts/ToastContext'
import { useResource } from '../hooks/useResource'
import { relative } from '../lib/utils'
import { adminApi, ApiError } from '../services/api'
import { DEPARTMENTS, ROLES, type Account, type RoleInput } from '../types'

export function AccountsPage() {
  const [params, setParams] = useSearchParams()
  const filters = { search: params.get('search') ?? '', department: params.get('department') ?? '', role: params.get('role') ?? '', status: params.get('status') ?? '' }
  const { data, error, loading, reload } = useResource(() => adminApi.accounts(filters), [params.toString()])
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<{ name: string; password: string | null } | null>(null)
  const setFilter = (key: string, value: string) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true }) }
  const counts = useMemo(() => ({ active: data?.filter(a => a.isActive).length ?? 0, inactive: data?.filter(a => !a.isActive).length ?? 0 }), [data])

  return <>
    <PageHeader eyebrow="Administration" title="Accounts" description="Everyone who can sign in to a KENNIX portal: create accounts, set roles and reporting lines, deactivate leavers."
      actions={<Button onClick={() => setCreating(true)}><UserPlus size={16}/> New account</Button>}/>
    <Card className="mb-4 p-3">
      <div className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
        <label className="global-search max-w-none"><Search size={16}/><input aria-label="Search accounts" placeholder="Search name, email or phone" defaultValue={filters.search} onChange={event => setFilter('search', event.target.value)}/></label>
        <select className="input md:w-44" aria-label="Department" value={filters.department} onChange={event => setFilter('department', event.target.value)}><option value="">All departments</option>{DEPARTMENTS.map(d => <option key={d.code} value={d.code}>{d.label}</option>)}</select>
        <select className="input md:w-40" aria-label="Role" value={filters.role} onChange={event => setFilter('role', event.target.value)}><option value="">All roles</option>{ROLES.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}</select>
        <select className="input md:w-36" aria-label="Status" value={filters.status} onChange={event => setFilter('status', event.target.value)}><option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
      </div>
    </Card>
    {error && !data ? <ErrorState error={error} onRetry={() => void reload()}/> : <Card>
      <div className="section-title"><div><h2>{data ? `${data.length} account${data.length === 1 ? '' : 's'}` : 'Loading…'}</h2><p>{counts.active} active · {counts.inactive} inactive</p></div></div>
      {data && data.length === 0 ? <EmptyState title="No accounts match" description="Change the filters, or create a new account." action={<Button variant="secondary" onClick={() => setParams({})}>Clear filters</Button>}/> : <div className="table-wrap" aria-busy={loading}>
        <table className="data-table">
          <thead><tr><th>Person</th><th>Roles</th><th>Reports to</th><th>Status</th><th>Last sign-in</th></tr></thead>
          <tbody>{(data ?? []).map(account => <AccountRow key={account.id} account={account}/>)}</tbody>
        </table>
      </div>}
    </Card>}
    <CreateAccountDialog open={creating} onOpenChange={setCreating} onCreated={(account, password) => { setCreated({ name: account.name, password }); void reload() }}/>
    <TemporaryPasswordDialog password={created?.password ?? null} name={created?.name ?? ''} onClose={() => setCreated(null)}/>
  </>
}

function AccountRow({ account }: { account: Account }) {
  return <tr className={account.isActive ? '' : 'opacity-60'}>
    <td><Link to={`/accounts/${account.id}`} className="person"><Avatar name={account.name} size="sm"/><div><strong>{account.name}</strong><span>{account.email}</span></div></Link></td>
    <td><div className="flex flex-col gap-1">{account.memberships.length === 0 ? <span className="text-slate-400">No role</span> : account.memberships.map(m => <span key={m.id} className="flex flex-wrap items-center gap-2"><DepartmentBadge code={m.department.code} label={m.department.label}/><RoleBadge code={m.role.code} label={m.role.label}/></span>)}</div></td>
    <td>{account.memberships.map(m => m.manager?.name).filter(Boolean).join(', ') || '—'}</td>
    <td>{account.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}</td>
    <td className="whitespace-nowrap text-slate-500">{relative(account.lastLogin)}</td>
  </tr>
}

const schema = z.object({
  name: z.string().trim().min(2, 'Enter their full name'),
  email: z.email('Enter a valid email'),
  phone: z.string().trim().regex(/^$|^[+\d][\d\s-]{7,}$/, 'Enter a valid phone number'),
  passwordMode: z.enum(['generate', 'set']),
  password: z.string(),
}).refine(data => data.passwordMode === 'generate' || data.password.length >= 8, { path: ['password'], message: 'At least 8 characters' })
type FormData = z.infer<typeof schema>

function CreateAccountDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; onCreated: (account: Account, password: string | null) => void }) {
  const { toast } = useToast()
  const managers = useManagers()
  const [role, setRole] = useState<RoleInput>({ department: 'telesales', role: 'executive', managerId: null })
  const [error, setError] = useState('')
  const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema), defaultValues: { name: '', email: '', phone: '', passwordMode: 'generate', password: '' },
  })
  const mode = watch('passwordMode')
  const submit = async (data: FormData) => {
    setError('')
    try {
      const result = await adminApi.createAccount({ name: data.name, email: data.email, phone: data.phone, password: data.passwordMode === 'set' ? data.password : '', role })
      toast('Account created', `${result.account.name} can sign in now.`)
      onCreated(result.account, result.temporaryPassword)
      reset(); setRole({ department: 'telesales', role: 'executive', managerId: null })
      onOpenChange(false)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not create the account')
    }
  }
  return <Modal open={open} onOpenChange={onOpenChange} wide title="New account" description="They sign in with this email. Each role decides which portal they use and what they can see."
    footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button form="create-account" disabled={isSubmitting}>{isSubmitting ? 'Creating…' : <><Users size={15}/> Create account</>}</Button></>}>
    <form id="create-account" onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Full name" required error={errors.name?.message}><input autoFocus {...register('name')}/></Field>
        <Field label="Work email" required error={errors.email?.message}><input type="email" placeholder="name@kennix.in" {...register('email')}/></Field>
        <Field label="Phone" error={errors.phone?.message}><input inputMode="tel" placeholder="+91 98100 00000" {...register('phone')}/></Field>
      </div>
      <div><h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Role</h3><RoleFields value={role} onChange={setRole} managers={managers}/></div>
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Password</h3>
        <div className="choice-group" role="radiogroup" aria-label="Password">
          <label className="choice"><input type="radio" value="generate" {...register('passwordMode')}/> Generate a temporary password</label>
          <label className="choice"><input type="radio" value="set" {...register('passwordMode')}/> Set one now</label>
        </div>
        {mode === 'set' && <div className="mt-3 max-w-sm"><Field label="Password" required error={errors.password?.message} hint="At least 8 characters, not too common."><input type="text" autoComplete="new-password" {...register('password')}/></Field></div>}
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </form>
  </Modal>
}

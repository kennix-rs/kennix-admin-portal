import { ArrowLeft, KeyRound, Pencil, Plus, Power, ShieldAlert, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { membershipToInput, RoleDialog, TemporaryPasswordDialog } from '../components/accounts'
import { DepartmentBadge, ErrorState, LoadingBlock, RoleBadge } from '../components/dashboard'
import { Avatar, Badge, Button, Card, EmptyState, Field, Modal } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useResource } from '../hooks/useResource'
import { formatDate, relative } from '../lib/utils'
import { adminApi, ApiError } from '../services/api'
import { DEPARTMENTS, type Account, type DepartmentCode, type Membership, type RoleInput } from '../types'

const CAPABILITY_LABEL: Record<string, string> = {
  create_leads: 'Add leads', reassign: 'Reassign work', view_team: 'Team page', view_reports: 'Reports', configure: 'Configuration',
  manage_agents: 'Agent Pool', manage_accounts: 'Super admin',
}

export function AccountDetailPage() {
  const { id = '' } = useParams()
  const { session } = useAuth()
  const { toast } = useToast()
  const account = useResource(() => adminApi.account(id), [id])
  const events = useResource(() => adminApi.events(id), [id])
  const [editing, setEditing] = useState(false)
  const [role, setRole] = useState<{ initial: RoleInput; title: string; lock: boolean } | null>(null)
  const [removing, setRemoving] = useState<Membership | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [password, setPassword] = useState<string | null>(null)
  const reloadAll = () => { void account.reload(); void events.reload() }
  const run = async (work: () => Promise<unknown>, message: string) => {
    try { await work(); toast(message); reloadAll(); return true } catch (caught) { toast(caught instanceof ApiError ? caught.message : 'Something went wrong', undefined, 'error'); return false }
  }

  if (account.error && !account.data) return <ErrorState error={account.error} onRetry={() => void account.reload()}/>
  if (!account.data) return <LoadingBlock rows={2}/>
  const a = account.data
  const isMe = session?.user.id === a.id
  const freeDepartments = DEPARTMENTS.filter(d => !a.memberships.some(m => m.department.code === d.code))

  return <>
    <Link to="/accounts" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"><ArrowLeft size={14}/> Accounts</Link>
    <Card className="mb-5 overflow-hidden">
      <div className="bg-gradient-to-r from-[#10243e] to-[#1d3a5f] p-5 text-white sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex items-center gap-4">
            <Avatar name={a.name} size="lg"/>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold">{a.name}</h1>{a.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}{isMe && <Badge tone="violet">You</Badge>}</div>
              <p className="mt-1 break-all text-sm text-slate-300">{a.email}{a.phone ? ` · ${a.phone}` : ''}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={15}/> Edit details</Button>
            <Button variant="secondary" onClick={() => setPasswordOpen(true)} disabled={!a.isActive}><KeyRound size={15}/> Reset password</Button>
            {!isMe && <Button variant={a.isActive ? 'danger' : 'primary'} onClick={() => setStatusOpen(true)}><Power size={15}/> {a.isActive ? 'Deactivate' : 'Reactivate'}</Button>}
          </div>
        </div>
        <dl className="mt-5 grid gap-4 border-t border-white/10 pt-4 text-xs sm:grid-cols-3 [&_dd]:mt-1 [&_dd]:text-sm [&_dd]:font-semibold [&_dd]:text-white [&_dt]:text-slate-400">
          <div><dt>Last sign-in</dt><dd>{relative(a.lastLogin)}</dd></div>
          <div><dt>Account created</dt><dd>{formatDate(a.createdAt, false)}</dd></div>
          <div><dt>Round-robin</dt><dd>{a.roundRobin.length ? a.roundRobin.map(code => DEPARTMENTS.find(d => d.code === code)?.label ?? code).join(', ') : 'Not in a round-robin pool'}</dd></div>
        </dl>
      </div>
      {!a.isActive && <p className="flex items-center gap-2 bg-red-50 px-5 py-3 text-xs text-red-800"><ShieldAlert size={15}/> This account can’t sign in. Its work stays with it; reassign it in the team’s portal if needed.</p>}
    </Card>

    <div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
      <Card>
        <div className="section-title">
          <div><h2>Roles</h2><p>One role per department; the role decides the portal and what they can see</p></div>
          {a.isActive && freeDepartments.length > 0 && <Button size="sm" variant="secondary" onClick={() => setRole({ initial: { department: freeDepartments[0].code, role: freeDepartments[0].code === 'management' ? 'manager' : 'executive', managerId: null }, title: `Add a role for ${a.name}`, lock: false })}><Plus size={14}/> Add role</Button>}
        </div>
        {a.memberships.length === 0 ? <EmptyState title="No roles" description="Without a role they can sign in but see nothing."/> : <ul className="divide-y divide-slate-100">{a.memberships.map(m => <li key={m.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><DepartmentBadge code={m.department.code} label={m.department.label}/><RoleBadge code={m.role.code} label={m.role.label}/></div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900">{m.title}{m.teamName ? <span className="font-normal text-slate-500"> · {m.teamName}</span> : null}</p>
            <p className="mt-0.5 text-xs text-slate-500">{m.manager ? <>Reports to <Link className="font-semibold text-teal-700" to={`/accounts/${m.manager.userId}`}>{m.manager.name}</Link></> : 'No manager'}</p>
            {m.capabilities.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{m.capabilities.map(c => <Badge key={c} tone="slate">{CAPABILITY_LABEL[c] ?? c}</Badge>)}</div>}
          </div>
          {a.isActive && <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="secondary" onClick={() => setRole({ initial: membershipToInput(m), title: `Change ${m.department.label} role`, lock: true })}><Pencil size={13}/> Change</Button>
            {a.memberships.length > 1 && <Button size="sm" variant="ghost" onClick={() => setRemoving(m)} aria-label={`Remove ${m.department.label} role`}><Trash2 size={13}/></Button>}
          </div>}
        </li>)}</ul>}
      </Card>
      <Card>
        <div className="section-title"><div><h2>Account history</h2><p>Every change the super admin made</p></div></div>
        {!events.data?.length ? <p className="p-5 text-xs text-slate-500">{events.data ? 'No changes recorded yet.' : 'Loading…'}</p> : <div className="timeline p-5">{events.data.map(event => <div key={event.id} className="timeline-item">
          <strong className="text-xs text-slate-900">{event.action.label}</strong>
          <p className="mt-0.5 text-xs text-slate-600">{event.detail}</p>
          <span className="text-[10px] text-slate-400">{event.actorName} · {formatDate(event.createdAt)}</span>
        </div>)}</div>}
      </Card>
    </div>

    <EditDetailsDialog account={a} open={editing} onOpenChange={setEditing} onSave={(name, phone) => run(() => adminApi.updateAccount(a.id, { name, phone }), 'Details saved')}/>
    {role && <RoleDialog open onOpenChange={open => !open && setRole(null)} accountId={a.id} initial={role.initial} title={role.title} lockDepartment={role.lock} onSaved={reloadAll}/>}
    <Modal open={!!removing} onOpenChange={open => !open && setRemoving(null)} title={`Remove the ${removing?.department.label} role?`}
      description={`${a.name} loses access to the ${removing?.department.label} portal. Anyone who reported to them now reports to their manager.`}
      footer={<><Button variant="secondary" onClick={() => setRemoving(null)}>Cancel</Button><Button variant="danger" onClick={async () => { if (removing && await run(() => adminApi.removeRole(a.id, removing.department.code as DepartmentCode), 'Role removed')) setRemoving(null) }}>Remove role</Button></>}>
      <p className="text-sm text-slate-600">Their past work stays in the records.</p>
    </Modal>
    <Modal open={statusOpen} onOpenChange={setStatusOpen} title={a.isActive ? `Deactivate ${a.name}?` : `Reactivate ${a.name}?`}
      description={a.isActive ? 'They are signed out everywhere, can’t sign in, and stop getting round-robin work. You can reactivate them later.' : 'They can sign in again with their existing password, and rejoin round-robin where their role takes it.'}
      footer={<><Button variant="secondary" onClick={() => setStatusOpen(false)}>Cancel</Button><Button variant={a.isActive ? 'danger' : 'primary'} onClick={async () => { if (await run(() => adminApi.setActive(a.id, !a.isActive), a.isActive ? 'Account deactivated' : 'Account reactivated')) setStatusOpen(false) }}>{a.isActive ? 'Deactivate' : 'Reactivate'}</Button></>}>
      <span/>
    </Modal>
    <Modal open={passwordOpen} onOpenChange={setPasswordOpen} title={`Reset ${a.name}’s password?`} description="A new temporary password is generated and their open sessions end. Share it with them directly."
      footer={<><Button variant="secondary" onClick={() => setPasswordOpen(false)}>Cancel</Button><Button onClick={async () => {
        try { const result = await adminApi.resetPassword(a.id); setPasswordOpen(false); setPassword(result.temporaryPassword); reloadAll() } catch (caught) { toast(caught instanceof ApiError ? caught.message : 'Could not reset the password', undefined, 'error') }
      }}><KeyRound size={15}/> Generate new password</Button></>}>
      <span/>
    </Modal>
    <TemporaryPasswordDialog password={password} name={a.name} onClose={() => setPassword(null)}/>
  </>
}

function EditDetailsDialog({ account, open, onOpenChange, onSave }: { account: Account; open: boolean; onOpenChange: (open: boolean) => void; onSave: (name: string, phone: string) => Promise<boolean> }) {
  const [name, setName] = useState(account.name)
  const [phone, setPhone] = useState(account.phone)
  return <Modal open={open} onOpenChange={value => { if (value) { setName(account.name); setPhone(account.phone) } onOpenChange(value) }} title="Edit details" description="The email is the sign-in and can’t be changed here."
    footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={async () => { if (await onSave(name, phone)) onOpenChange(false) }}>Save</Button></>}>
    <div className="grid gap-3">
      <Field label="Full name" required><input value={name} onChange={event => setName(event.target.value)}/></Field>
      <Field label="Phone"><input value={phone} inputMode="tel" onChange={event => setPhone(event.target.value)}/></Field>
      <Field label="Email"><input value={account.email} disabled/></Field>
    </div>
  </Modal>
}

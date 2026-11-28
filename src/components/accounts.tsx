import { Check, Copy, KeyRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useToast } from '../contexts/ToastContext'
import { adminApi, ApiError } from '../services/api'
import { DEPARTMENTS, rolesFor, type DepartmentCode, type ManagerOption, type Membership, type RoleCode, type RoleInput } from '../types'
import { Button, Field, Modal } from './ui'

/** Department, role, title, team and manager, used when creating an account and when changing a role. */
export function RoleFields({ value, onChange, managers, lockDepartment = false, excludeUserId }: {
  value: RoleInput; onChange: (value: RoleInput) => void; managers: ManagerOption[]; lockDepartment?: boolean; excludeUserId?: string
}) {
  const roles = rolesFor(value.department)
  const options = managers.filter(option => option.department.code === value.department && option.userId !== excludeUserId)
  const set = (patch: Partial<RoleInput>) => onChange({ ...value, ...patch })
  return <div className="grid gap-3 sm:grid-cols-2">
    <Field label="Department" required>
      <select value={value.department} disabled={lockDepartment} onChange={event => {
        const department = event.target.value as DepartmentCode
        set({ department, role: rolesFor(department)[0].code, managerId: null, title: '' })
      }}>{DEPARTMENTS.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select>
    </Field>
    <Field label="Role" required hint={value.department === 'management' && value.role === 'admin' ? 'Super admin: full access to this portal and every account.' : undefined}>
      {/* A new role gets that role's standard title unless one is typed below. */}
      <select value={value.role} onChange={event => set({ role: event.target.value as RoleCode, title: '' })}>{roles.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select>
    </Field>
    <Field label="Reports to" hint={options.length ? 'Team leads see the work of everyone who reports to them.' : 'No team lead or manager in this department yet.'}>
      <select value={value.managerId ?? ''} onChange={event => set({ managerId: event.target.value || null })}>
        <option value="">No manager</option>
        {options.map(option => <option key={option.id} value={option.id}>{option.name} · {option.title}</option>)}
      </select>
    </Field>
    <Field label="Title" hint="Leave blank for the standard title, e.g. “Telesales Executive”."><input value={value.title ?? ''} onChange={event => set({ title: event.target.value })} placeholder="Standard title"/></Field>
    <Field label="Team name"><input value={value.teamName ?? ''} onChange={event => set({ teamName: event.target.value })} placeholder="e.g. North Growth"/></Field>
  </div>
}

export function useManagers() {
  const [managers, setManagers] = useState<ManagerOption[]>([])
  useEffect(() => { adminApi.managers().then(setManagers).catch(() => setManagers([])) }, [])
  return managers
}

export function membershipToInput(membership: Membership): RoleInput {
  return {
    department: membership.department.code as DepartmentCode, role: membership.role.code as RoleCode, title: membership.title,
    teamName: membership.teamName, managerId: membership.manager?.membershipId ?? null,
  }
}

/** Shows a generated password once, with a copy button. */
export function TemporaryPasswordDialog({ password, name, onClose }: { password: string | null; name: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(password ?? ''); setCopied(true) } catch { setCopied(false) }
  }
  return <Modal open={!!password} onOpenChange={open => !open && onClose()} title={`Temporary password for ${name}`}
    description="Share it with them directly (not by email). It’s shown only once; reset it again if it’s lost."
    footer={<Button onClick={onClose}>Done</Button>}>
    <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 p-4">
      <KeyRound className="shrink-0 text-violet-700" size={20}/>
      <code className="flex-1 break-all text-lg font-bold tracking-wide text-slate-900" data-testid="temporary-password">{password}</code>
      <Button variant="secondary" size="sm" onClick={() => void copy()}>{copied ? <><Check size={14}/> Copied</> : <><Copy size={14}/> Copy</>}</Button>
    </div>
  </Modal>
}

/** Change (or add) one role, with the backend's checks surfaced as a message. */
export function RoleDialog({ open, onOpenChange, accountId, initial, title, lockDepartment, onSaved }: {
  open: boolean; onOpenChange: (open: boolean) => void; accountId: string; initial: RoleInput; title: string; lockDepartment?: boolean; onSaved: () => void
}) {
  const { toast } = useToast()
  const managers = useManagers()
  const [value, setValue] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const key = useMemo(() => JSON.stringify(initial), [initial])
  useEffect(() => { setValue(JSON.parse(key) as RoleInput); setError('') }, [key, open])
  const save = async () => {
    setBusy(true); setError('')
    try {
      await adminApi.setRole(accountId, value)
      toast('Role saved')
      onOpenChange(false)
      onSaved()
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not save the role')
    } finally { setBusy(false) }
  }
  return <Modal open={open} onOpenChange={onOpenChange} wide title={title}
    footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={() => void save()} disabled={busy}>{busy ? 'Saving…' : 'Save role'}</Button></>}>
    <RoleFields value={value} onChange={setValue} managers={managers} lockDepartment={lockDepartment} excludeUserId={accountId}/>
    {error && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  </Modal>
}

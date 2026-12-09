/**
 * The admin portal's only door to data: kennix-backend `/api/v1/admin/` with JWT sign-in.
 * Tokens live in localStorage; an expired access token is refreshed once, then the request
 * is retried. Only the super admin (Management · Admin, capability `manage_accounts`) gets in.
 */
import type {
  Account, AccountEvent, ActivityItem, ArchitectureStats, CustomerSupportStats, LandSourcingStats, ManagerOption, NewAccount, Overview, PendingDiscount, ProjectManagementStats, RoleInput, SalesStats, SessionUser, TelesalesStats,
} from '../types'

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:8000/api/v1'
const TOKEN_KEY = 'kennix.admin.tokens.v1'
/** Where Finance (and the super admin) confirm payments and sign the NOC. */
export const FINANCE_PORTAL_URL = (import.meta.env.VITE_FINANCE_URL as string | undefined) || (import.meta.env.DEV ? 'http://localhost:5185' : 'https://finance.kennix.in')
/** The demo super admin's sign-in, offered on the login page only in local dev (`npm run dev`).
 *  A deployed build never shows it (nor contains the password) unless VITE_PREVIEW_LOGINS=true. */
const SHOW_PREVIEW_ADMIN = import.meta.env.VITE_PREVIEW_LOGINS ? import.meta.env.VITE_PREVIEW_LOGINS === 'true' : import.meta.env.DEV
export const PREVIEW_ADMIN = SHOW_PREVIEW_ADMIN ? { email: 'vivaan.mehra@kennix.in', password: 'Preview@123' } : null

interface Tokens { access: string; refresh: string }

export class ApiError extends Error {
  code: string
  status: number
  missing?: string[]
  constructor(message: string, code: string, status: number, missing?: string[]) {
    super(message)
    this.code = code
    this.status = status
    this.missing = missing
  }
}

function readTokens(): Tokens | null {
  try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null') as Tokens | null } catch { return null }
}
function writeTokens(tokens: Tokens | null) {
  try { if (tokens) localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens)); else localStorage.removeItem(TOKEN_KEY) } catch { /* private mode */ }
}

export const isSuperAdmin = (session: Pick<SessionUser, 'memberships'>) =>
  session.memberships.some(membership => membership.capabilities.includes('manage_accounts'))

async function errorFrom(response: Response) {
  let body: { message?: string; detail?: string; code?: string; missing?: string[] } = {}
  try { body = await response.json() } catch { /* not JSON */ }
  const message = body.message || body.detail || (response.status >= 500 ? 'The server had a problem. Try again in a minute.' : `Request failed (${response.status})`)
  return new ApiError(message, body.code ?? String(response.status), response.status, body.missing)
}

let refreshing: Promise<boolean> | null = null
async function refreshAccess(): Promise<boolean> {
  const tokens = readTokens()
  if (!tokens) return false
  refreshing ??= fetch(`${API_URL}/auth/token/refresh/`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh: tokens.refresh }),
  }).then(async response => {
    if (!response.ok) { writeTokens(null); return false }
    const body = await response.json() as { access: string; refresh?: string }
    writeTokens({ access: body.access, refresh: body.refresh ?? tokens.refresh })
    return true
  }).catch(() => false).finally(() => { refreshing = null })
  return refreshing
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const tokens = readTokens()
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(tokens ? { Authorization: `Bearer ${tokens.access}` } : {}), ...init.headers },
    })
  } catch {
    throw new ApiError(`Can't reach the KENNIX API at ${API_URL}. Check your connection.`, 'network', 0)
  }
  if (response.status === 401 && retry && tokens && (await refreshAccess())) return request<T>(path, init, false)
  if (!response.ok) throw await errorFrom(response)
  return (response.status === 204 ? undefined : await response.json()) as T
}

const json = (body: unknown, method = 'POST'): RequestInit => ({ method, body: JSON.stringify(body) })

export const adminApi = {
  hasSession: () => readTokens() !== null,

  async login(email: string, password: string): Promise<SessionUser> {
    const body = await request<SessionUser & Tokens>('/auth/token/', json({ email: email.trim().toLowerCase(), password }), false)
    if (!isSuperAdmin(body)) throw new ApiError('This portal is only for the KENNIX super admin. Use your team’s portal instead.', 'not_super_admin', 403)
    writeTokens({ access: body.access, refresh: body.refresh })
    return { user: body.user, memberships: body.memberships }
  },

  async me(): Promise<SessionUser> {
    const session = await request<SessionUser>('/auth/me/')
    if (!isSuperAdmin(session)) { writeTokens(null); throw new ApiError('This account is no longer a super admin.', 'not_super_admin', 403) }
    return session
  },

  async logout() {
    const tokens = readTokens()
    writeTokens(null)
    if (tokens) await fetch(`${API_URL}/auth/logout/`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.access}` }, body: JSON.stringify({ refresh: tokens.refresh }) }).catch(() => undefined)
  },

  accounts: (filters: { search?: string; department?: string; role?: string; status?: string } = {}) => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value) as [string, string][])
    return request<Account[]>(`/admin/accounts/${params.size ? `?${params}` : ''}`)
  },
  account: (id: string) => request<Account>(`/admin/accounts/${id}/`),
  createAccount: (input: NewAccount) => request<{ account: Account; temporaryPassword: string | null }>('/admin/accounts/', json(input)),
  updateAccount: (id: string, input: { name: string; phone: string }) => request<Account>(`/admin/accounts/${id}/`, json(input, 'PATCH')),
  setRole: (id: string, input: RoleInput) => request<Account>(`/admin/accounts/${id}/role/`, json(input, 'PUT')),
  removeRole: (id: string, department: string) => request<Account>(`/admin/accounts/${id}/role/${department}/`, { method: 'DELETE' }),
  setActive: (id: string, active: boolean) => request<Account>(`/admin/accounts/${id}/active/`, json({ active })),
  resetPassword: (id: string, password = '') => request<{ temporaryPassword: string | null }>(`/admin/accounts/${id}/password/`, json({ password })),
  events: (id: string) => request<AccountEvent[]>(`/admin/accounts/${id}/events/`),
  managers: () => request<ManagerOption[]>('/admin/managers/'),

  overview: () => request<Overview>('/admin/stats/overview/'),
  telesales: () => request<TelesalesStats>('/admin/stats/telesales/'),
  landSourcing: () => request<LandSourcingStats>('/admin/stats/land-sourcing/'),
  sales: () => request<SalesStats>('/admin/stats/sales/'),
  architecture: () => request<ArchitectureStats>('/admin/stats/architecture/'),
  projectManagement: () => request<ProjectManagementStats>('/admin/stats/project-management/'),
  customerSupport: () => request<CustomerSupportStats>('/admin/stats/customer-support/'),
  discounts: () => request<PendingDiscount[]>('/admin/discounts/'),
  decideDiscount: (journeyId: string, id: string, approve: boolean, note: string) =>
    request<PendingDiscount[]>(`/admin/discounts/${journeyId}/${id}/decide/`, json({ approve, note })),
  activity: (department = '') => request<ActivityItem[]>(`/admin/activity/${department ? `?department=${department}` : ''}`),
}

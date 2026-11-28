import { vi } from 'vitest'
import type { Account, Overview } from '../types'

type Handler = (body: unknown, url: URL) => { status?: number; body?: unknown }

const admin = {
  user: { id: 'u-admin', email: 'vivaan.mehra@kennix.in', name: 'Vivaan Mehra', initials: 'VM', phone: '' },
  memberships: [{ id: 'm-admin', department: { code: 'management', label: 'Management' }, role: { code: 'admin', label: 'Admin' }, title: 'Super Admin', teamName: 'Leadership', manager: null, capabilities: ['manage_accounts', 'view_reports', 'configure'] }],
}

export const kavyaMembership = { id: 'm-kavya', department: { code: 'telesales', label: 'Telesales' }, role: { code: 'team_lead', label: 'Team Lead' }, title: 'Telesales Team Lead', teamName: 'North Growth', manager: null, capabilities: ['create_leads'] }

export const priya: Account = {
  id: 'u-priya', email: 'priya.singh@kennix.in', name: 'Priya Singh', initials: 'PS', phone: '', isActive: true, lastLogin: null, createdAt: '2026-11-14T10:00:00Z', roundRobin: ['telesales'],
  memberships: [{ id: 'm-priya', department: { code: 'telesales', label: 'Telesales' }, role: { code: 'executive', label: 'Executive' }, title: 'Telesales Executive', teamName: 'North Growth', manager: { membershipId: 'm-kavya', userId: 'u-kavya', name: 'Kavya Sethi' }, capabilities: [] }],
}

export const overview: Overview = {
  generatedAt: '2026-11-28T10:00:00Z',
  accounts: { total: 12, active: 12, inactive: 0, signedInLast7Days: 5, neverSignedIn: 3, byDepartment: [{ department: { code: 'telesales', label: 'Telesales' }, count: 4 }, { department: { code: 'land_sourcing', label: 'Land Sourcing' }, count: 3 }, { department: { code: 'sales', label: 'Sales' }, count: 4 }, { department: { code: 'management', label: 'Management' }, count: 1 }], byRole: [{ role: { code: 'executive', label: 'Executive' }, count: 5 }] },
  journeys: { total: 41, createdLast30Days: 20, bySource: [{ source: { code: 'website', label: 'Website' }, count: 15 }] },
  funnel: [{ key: 'captured', label: 'Leads captured', count: 41, percentOfCaptured: 100 }, { key: 'sent_to_sales', label: 'Sent to Sales', count: 14, percentOfCaptured: 34 }],
  weekly: [{ weekStart: '2026-11-16', leads: 4, calls: 12, sentToSales: 2, landIdentified: 1 }],
  portals: { telesales: { openLeads: 22, interested: 6, overdueFollowUps: 3, people: 4 }, landSourcing: { openRequests: 7, landIdentified: 3, activeAgents: 18, people: 3 }, sales: { received: 14, upcomingMeetings: 5, sentBack: 1, people: 4 } },
}

/** Replaces fetch with routes keyed "METHOD /path" (path after /api/v1). Returns the calls made. */
export function fakeApi(routes: Record<string, Handler>, { signedIn = true } = {}) {
  localStorage.clear()
  if (signedIn) localStorage.setItem('kennix.admin.tokens.v1', JSON.stringify({ access: 'a', refresh: 'r' }))
  const calls: { method: string; path: string; body: unknown }[] = []
  const all: Record<string, Handler> = {
    'GET /auth/me/': () => ({ body: admin }),
    'POST /auth/token/': () => ({ body: { ...admin, access: 'a', refresh: 'r' } }),
    'GET /admin/managers/': () => ({ body: [{ id: 'm-kavya', userId: 'u-kavya', name: 'Kavya Sethi', title: 'Telesales Team Lead', department: kavyaMembership.department, role: kavyaMembership.role }] }),
    ...routes,
  }
  vi.stubGlobal('fetch', vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input)
    const method = init.method ?? 'GET'
    const path = url.pathname.replace(/^\/api\/v1/, '')
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method, path, body })
    const handler = all[`${method} ${path}`]
    const result = handler ? handler(body, url) : { status: 404, body: { message: `No fake for ${method} ${path}` } }
    return new Response(JSON.stringify(result.body ?? {}), { status: result.status ?? 200, headers: { 'Content-Type': 'application/json' } })
  }))
  return calls
}

export { admin }

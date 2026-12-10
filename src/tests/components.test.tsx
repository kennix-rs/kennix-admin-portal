import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../contexts/AuthContext'
import { ToastProvider } from '../contexts/ToastContext'
import { fakeApi, overview, priya } from './fakeApi'
import { totalIfApproved } from '../pages/DiscountsPage'
import type { PendingDiscount } from '../types'

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><ToastProvider><App/></ToastProvider></AuthProvider></MemoryRouter>)
}

afterEach(() => vi.unstubAllGlobals())

describe('Super admin portal', () => {
  it('sends a signed-out visitor to an empty sign-in form with no preview account', async () => {
    fakeApi({}, { signedIn: false })
    renderAt('/accounts')
    expect(await screen.findByRole('heading', { name: 'Super admin sign-in' })).toBeInTheDocument()
    expect(screen.queryByText(/Preview super admin|Vivaan Mehra|Preview@123/)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Work email/)).toHaveValue('')
  })

  it('signs in and shows the company overview from the API', async () => {
    fakeApi({ 'GET /admin/stats/overview/': () => ({ body: overview }) }, { signedIn: false })
    renderAt('/login')
    fireEvent.change(await screen.findByLabelText(/Work email/), { target: { value: 'vivaan.mehra@kennix.in' } })
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'Preview@123' } })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/ }))
    expect(await screen.findByRole('heading', { name: 'Company overview' })).toBeInTheDocument()
    expect(await screen.findByText('5 of 12')).toBeInTheDocument() // signed in this week
    expect(screen.getByText('34%')).toBeInTheDocument() // lead → Sales conversion
    expect(screen.getByText('3 follow-ups are overdue')).toBeInTheDocument()
  })

  it('lists accounts and creates one with a temporary password', async () => {
    const calls = fakeApi({
      'GET /admin/accounts/': () => ({ body: [priya] }),
      'POST /admin/accounts/': body => ({ status: 201, body: { account: { ...priya, id: 'u-new', name: (body as { name: string }).name, email: (body as { email: string }).email }, temporaryPassword: 'Kx-AbC12-dEf34' } }),
    })
    renderAt('/accounts')
    expect(await screen.findByText('Priya Singh')).toBeInTheDocument()
    expect(screen.getByText('Kavya Sethi')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /New account/ }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: /Create account/ }))
    expect(await within(dialog).findByText('Enter their full name')).toBeInTheDocument()
    fireEvent.change(within(dialog).getByLabelText(/Full name/), { target: { value: 'Aisha Khan' } })
    fireEvent.change(within(dialog).getByLabelText(/Work email/), { target: { value: 'aisha.khan@kennix.in' } })
    fireEvent.change(within(dialog).getByLabelText(/Reports to/), { target: { value: 'm-kavya' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /Create account/ }))
    expect(await screen.findByTestId('temporary-password')).toHaveTextContent('Kx-AbC12-dEf34')
    const created = calls.find(call => call.method === 'POST' && call.path === '/admin/accounts/')!
    expect(created.body).toMatchObject({ name: 'Aisha Khan', email: 'aisha.khan@kennix.in', password: '', role: { department: 'telesales', role: 'executive', managerId: 'm-kavya' } })
  })

  it('shows an account with its roles and deactivates it', async () => {
    let active = true
    fakeApi({
      'GET /admin/accounts/u-priya/': () => ({ body: { ...priya, isActive: active } }),
      'GET /admin/accounts/u-priya/events/': () => ({ body: [{ id: 'e1', action: { code: 'created', label: 'Account created' }, detail: 'Created as Telesales Executive (Telesales).', actorName: 'Vivaan Mehra', createdAt: '2026-11-14T10:00:00Z' }] }),
      'POST /admin/accounts/u-priya/active/': body => { active = (body as { active: boolean }).active; return { body: { ...priya, isActive: active } } },
    })
    renderAt('/accounts/u-priya')
    expect(await screen.findByRole('heading', { name: 'Priya Singh' })).toBeInTheDocument()
    expect(screen.getByText('Telesales Executive')).toBeInTheDocument()
    expect(screen.getByText('Created as Telesales Executive (Telesales).')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Deactivate/ }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Deactivate' }))
    await waitFor(() => expect(screen.getByText(/This account can’t sign in/)).toBeInTheDocument())
  })

  it('explains when the API is unreachable', async () => {
    fakeApi({ 'GET /admin/stats/telesales/': () => ({ status: 503, body: {} }) })
    renderAt('/telesales')
    expect(await screen.findByText('Couldn’t load this page')).toBeInTheDocument()
    expect(screen.getByText(/The server had a problem/)).toBeInTheDocument()
  })

  it('gives a changed role its standard title', async () => {
    const calls = fakeApi({
      'GET /admin/accounts/u-priya/': () => ({ body: priya }),
      'GET /admin/accounts/u-priya/events/': () => ({ body: [] }),
      'PUT /admin/accounts/u-priya/role/': () => ({ body: priya }),
    })
    renderAt('/accounts/u-priya')
    fireEvent.click(await screen.findByRole('button', { name: /Change/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText(/Department/)).toBeDisabled()
    fireEvent.change(within(dialog).getByLabelText(/^Role/), { target: { value: 'team_lead' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save role' }))
    await waitFor(() => expect(calls.some(call => call.method === 'PUT')).toBe(true))
    expect(calls.find(call => call.method === 'PUT')!.body).toMatchObject({ department: 'telesales', role: 'team_lead', title: '', managerId: 'm-kavya' })
  })
})

describe('Department dashboards', () => {
  const member = { userId: 'u-x', initials: 'XX', email: 'x@kennix.in', isActive: true, title: 'Executive', teamName: 'Team', manager: null, lastLogin: null }

  it('shows the Architecture dashboard with sign-offs waiting and the ±20% list', async () => {
    fakeApi({ 'GET /admin/stats/architecture/': () => ({ body: {
      estimates: { total: 5, byStage: [{ label: 'Client requirement', count: 2 }, { label: 'Under negotiation', count: 2 }, { label: 'Deal closed', count: 1 }] },
      projects: { total: 11, active: 10, byGroup: [{ label: 'Design', count: 2 }], byPhase: [{ label: 'Stage 5', count: 1 }] },
      waitingSignOff: [{ journeyId: 'KX-2026-000173', customer: 'Kavita Joshi', architect: 'Nikhil Bose', checkpoint: 'Checkpoint 1 · Architectural plan approval & freeze', requestedAt: '2026-11-14T10:30:00Z' }],
      stopped: [], quotationOutside: [{ journeyId: 'KX-2026-000158', customer: 'Rohit Bhalla', architect: 'Shreya Kulkarni', percent: 23.9 }],
      initialPayment: { due: 18740000, received: 11810000 }, weekly: [{ weekStart: '2026-11-16', estimates: 1, projects: 0 }],
      team: [{ ...member, name: 'Nikhil Bose', role: { code: 'executive', label: 'Executive' }, estimatesOpen: 4, projectsActive: 5, handedOver: 0, waitingSignOff: 1 }],
    } }) })
    renderAt('/architecture')
    expect(await screen.findByRole('heading', { name: 'Architecture' })).toBeInTheDocument()
    expect(await screen.findByText('Kavita Joshi')).toBeInTheDocument()
    expect(screen.getByText('+23.9% vs rough quotation')).toBeInTheDocument()
    expect(screen.getByText('₹1.18 Cr of ₹1.87 Cr received')).toBeInTheDocument()
  })

  it('shows the Project Management dashboard with projects needing attention', async () => {
    fakeApi({ 'GET /admin/stats/project-management/': () => ({ body: {
      total: 18, incoming: 1, byGroup: [{ label: 'Construction', count: 5 }], byConstructionStage: [{ label: 'Foundation', count: 1 }], byStatus: [{ label: 'Foundation In Progress', count: 1 }],
      money: { contractValue: 393750000, received: 256479000, pending: 2520000, balance: 137271000 },
      quality: { openNcrs: 1, openSnags: 4, openEscalations: 1, pendingChanges: 1, openServiceRequests: 1 },
      attention: [{ journeyId: 'KX-2025-000421', customer: 'Vivek Thakur', projectManager: 'Sahil Grover', status: 'Quality Rectification Pending', reasons: ['Open NCR NCR-001'] }],
      team: [],
    } }) })
    renderAt('/project-management')
    expect(await screen.findByText('Vivek Thakur')).toBeInTheDocument()
    expect(screen.getByText('Open NCR NCR-001')).toBeInTheDocument()
    expect(screen.getByText('1 more arriving from Architecture')).toBeInTheDocument()
  })

  it('shows the Customer Support dashboard with escalations and satisfaction', async () => {
    fakeApi({ 'GET /admin/stats/customer-support/': () => ({ body: {
      customers: 28, welcomeCallsDue: 1, tickets: { total: 15, open: 12, breached: 1, approaching: 1, reopened: 1 },
      byStatus: [{ label: 'New', count: 1 }], byPriority: [{ label: 'High', count: 3 }], byDepartment: [{ label: 'Architecture', count: 3 }], bySource: [{ label: 'Portal', count: 2 }],
      escalations: [{ number: 'KEN-TKT-1042', customer: 'Neelam Arya', subject: 'Delay in construction', level: 2, status: 'In Progress', owner: 'Kabir Anand' }],
      satisfaction: { responses: 4, average: 4, labels: ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied'], byRating: [0, 1, 0, 1, 2] },
      averageDaysToResolve: 2.7, followUps: { open: 7, overdue: 3 }, weeklyOpened: [{ weekStart: '2026-11-16', count: 3 }], team: [],
    } }) })
    renderAt('/customer-support')
    expect(await screen.findByText('KEN-TKT-1042 · Neelam Arya')).toBeInTheDocument()
    expect(screen.getByText('Level 2')).toBeInTheDocument()
    expect(screen.getByText('4 / 5')).toBeInTheDocument()
  })
})

describe('Discount approvals', () => {
  const price = { package: 'Standard', rate: 2000, area: 2000, base: 4_000_000, packageDiscount: 0, packageCost: 4_000_000, commissionPercent: 9.2, commission: 368_000, commissionDiscount: 0, commissionNet: 368_000, total: 4_368_000 }
  const row: PendingDiscount = {
    journeyId: 'KX-2026-000205', customer: 'Ritu Bansal', stage: 'Under Negotiation', price,
    discount: { id: 'd1', kind: 'package', type: 'amount', value: 150_000, reason: 'Festive offer', department: 'sales', team: 'Sales', requestedById: 'u-rakesh', requestedBy: 'Rakesh Menon', requestedAt: '2026-12-08T10:00:00Z', status: 'Pending' },
  }

  it('works out the total the way the backend does', () => {
    expect(totalIfApproved(price, { kind: 'package', type: 'percent', value: 5 })).toBe(3_800_000 + 349_600)
    expect(totalIfApproved(price, { kind: 'package', type: 'amount', value: 150_000 })).toBe(3_850_000 + 354_200)
    expect(totalIfApproved(price, { kind: 'commission', type: 'percent', value: 10 })).toBe(4_000_000 + 331_200)
    // A commission discount already approved stays applied when a package discount is added.
    const withCommissionOff = { ...price, packageDiscount: 200_000, packageCost: 3_800_000, commission: 349_600, commissionDiscount: 34_960, commissionNet: 314_640, total: 4_114_640 }
    expect(totalIfApproved(withCommissionOff, { kind: 'package', type: 'amount', value: 100_000 })).toBe(3_900_000 + 322_920)
  })

  it('lists the requests and approves one', async () => {
    let rows = [row]
    const calls = fakeApi({
      'GET /admin/discounts/': () => ({ body: rows }),
      'POST /admin/discounts/KX-2026-000205/d1/decide/': body => {
        if (!(body as { approve: boolean }).approve) return { status: 400, body: { code: 'reason_required', message: 'Say why the discount is rejected' } }
        rows = []
        return { body: rows }
      },
    })
    renderAt('/discounts')
    expect(await screen.findByText('Ritu Bansal')).toBeInTheDocument()
    expect(screen.getByText('₹1,50,000 on the package')).toBeInTheDocument()
    expect(screen.getByText(/Asked by Rakesh Menon \(Sales\)/)).toBeInTheDocument()
    expect(screen.getByText('₹43,68,000')).toBeInTheDocument()
    expect(screen.getByText('₹42,04,200')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Reject/ }))
    expect(await screen.findByText('Say why the discount is rejected')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Approve/ }))
    expect(await screen.findByText('Nothing to approve')).toBeInTheDocument()
    expect(calls.filter(call => call.method === 'POST').map(call => call.body)).toEqual([{ approve: false, note: '' }, { approve: true, note: '' }])
  })
})

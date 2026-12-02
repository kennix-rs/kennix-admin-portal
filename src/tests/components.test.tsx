import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../contexts/AuthContext'
import { ToastProvider } from '../contexts/ToastContext'
import { fakeApi, overview, priya } from './fakeApi'

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><ToastProvider><App/></ToastProvider></AuthProvider></MemoryRouter>)
}

afterEach(() => vi.unstubAllGlobals())

describe('Super admin portal', () => {
  it('sends a signed-out visitor to sign-in and offers the preview super admin', async () => {
    fakeApi({}, { signedIn: false })
    renderAt('/accounts')
    expect(await screen.findByRole('heading', { name: 'Super admin sign-in' })).toBeInTheDocument()
    expect(screen.getByText('Preview super admin')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Vivaan Mehra/ })).toBeInTheDocument()
  })

  it('signs in and shows the company overview from the API', async () => {
    fakeApi({ 'GET /admin/stats/overview/': () => ({ body: overview }) }, { signedIn: false })
    renderAt('/login')
    fireEvent.click(await screen.findByRole('button', { name: /Vivaan Mehra/ }))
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

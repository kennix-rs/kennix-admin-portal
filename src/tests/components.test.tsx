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
    expect(screen.getByText(/Preview super admin: Vivaan Mehra/)).toBeInTheDocument()
  })

  it('signs in and shows the company overview from the API', async () => {
    fakeApi({ 'GET /admin/stats/overview/': () => ({ body: overview }) }, { signedIn: false })
    renderAt('/login')
    fireEvent.click(await screen.findByText(/Preview super admin/))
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

import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '../services/api'
import { admin, fakeApi } from './fakeApi'

afterEach(() => vi.unstubAllGlobals())

describe('admin API client', () => {
  it('signs in the super admin and keeps the tokens', async () => {
    fakeApi({}, { signedIn: false })
    const session = await adminApi.login('Vivaan.Mehra@kennix.in ', 'Preview@123')
    expect(session.user.name).toBe('Vivaan Mehra')
    expect(adminApi.hasSession()).toBe(true)
  })

  it('refuses anyone who is not a super admin', async () => {
    fakeApi({ 'POST /auth/token/': () => ({ body: { ...admin, memberships: [{ ...admin.memberships[0], capabilities: ['view_reports'] }], access: 'a', refresh: 'r' } }) }, { signedIn: false })
    await expect(adminApi.login('ritesh.malhotra@kennix.in', 'Preview@123')).rejects.toThrow('only for the KENNIX super admin')
    expect(adminApi.hasSession()).toBe(false)
  })

  it('refreshes an expired token once and retries', async () => {
    let first = true
    const calls = fakeApi({
      'GET /admin/accounts/': () => { if (first) { first = false; return { status: 401, body: { detail: 'expired' } } } return { body: [] } },
      'POST /auth/token/refresh/': () => ({ body: { access: 'new', refresh: 'r2' } }),
    })
    await expect(adminApi.accounts()).resolves.toEqual([])
    expect(calls.map(call => `${call.method} ${call.path}`)).toEqual(['GET /admin/accounts/', 'POST /auth/token/refresh/', 'GET /admin/accounts/'])
    expect(JSON.parse(localStorage.getItem('kennix.admin.tokens.v1')!)).toEqual({ access: 'new', refresh: 'r2' })
  })

  it('passes the backend’s message on refused actions', async () => {
    fakeApi({ 'POST /admin/accounts/u-admin/active/': () => ({ status: 400, body: { code: 'self_lockout', message: "You can't deactivate your own account." } }) })
    await expect(adminApi.setActive('u-admin', false)).rejects.toMatchObject({ code: 'self_lockout', message: "You can't deactivate your own account." })
  })

  it('sends filters as query parameters', async () => {
    const calls = fakeApi({ 'GET /admin/accounts/': () => ({ body: [] }) })
    await adminApi.accounts({ department: 'sales', status: 'active', search: '' })
    expect(calls[0].path).toBe('/admin/accounts/')
    const fetchMock = vi.mocked(fetch)
    expect(String(fetchMock.mock.calls[0][0])).toContain('?department=sales&status=active')
  })
})

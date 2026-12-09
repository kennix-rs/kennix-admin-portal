import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Activity, BadgePercent, Briefcase, ChevronDown, Compass, ExternalLink, Gauge, HardHat, Headset, Landmark, LifeBuoy, LogOut, Map, Menu, ShieldCheck, Users, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Avatar, Badge, Button } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { API_URL, FINANCE_PORTAL_URL } from '../services/api'

const NAV = [
  { section: 'Dashboards', items: [
    { to: '/', label: 'Overview', icon: Gauge, end: true },
    { to: '/telesales', label: 'Telesales', icon: Headset },
    { to: '/land-sourcing', label: 'Land Sourcing', icon: Map },
    { to: '/sales', label: 'Sales', icon: Briefcase },
    { to: '/architecture', label: 'Architecture', icon: Compass },
    { to: '/project-management', label: 'Project Management', icon: HardHat },
    { to: '/customer-support', label: 'Customer Support', icon: LifeBuoy },
  ] },
  { section: 'Administration', items: [
    { to: '/accounts', label: 'Accounts', icon: Users },
    { to: '/discounts', label: 'Discount approvals', icon: BadgePercent },
    { to: '/activity', label: 'Activity', icon: Activity },
  ] },
]

export function AppShell({ children }: { children: ReactNode }) {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  if (!session) return null
  const { user } = session
  const title = session.memberships.find(item => item.capabilities.includes('manage_accounts'))?.title ?? 'Super Admin'
  const nav = <>
    <div className="brand"><div className="brand-mark"><img src="/kennix-mark.png" alt=""/></div><div><strong>KENNIX</strong><span>Super Admin</span></div></div>
    <nav className="side-nav" aria-label="Primary navigation">
      {NAV.map(group => <div key={group.section} className="flex flex-col gap-1">
        <p className="nav-label">{group.section}</p>
        {group.items.map(item => <NavLink key={item.to} to={item.to} end={'end' in item ? item.end : false} onClick={() => setMobileOpen(false)} className={({ isActive }) => (isActive ? 'active' : '')}>
          <item.icon size={18}/><span>{item.label}</span>
        </NavLink>)}
      </div>)}
      {/* Payments are confirmed in the Finance portal; the super admin signs in there too (CRM corrections 2). */}
      <a href={FINANCE_PORTAL_URL} target="_blank" rel="noopener noreferrer"><Landmark size={18}/><span>Finance portal</span><ExternalLink size={13} className="ml-auto opacity-70"/></a>
    </nav>
    <div className="sidebar-help"><ShieldCheck size={18}/><div><strong>Live data</strong><span className="break-all">{API_URL.replace(/^https?:\/\//, '')}</span></div></div>
  </>
  return <div className="app-shell">
    <aside className="sidebar">{nav}</aside>
    {mobileOpen && <div className="mobile-nav"><button className="mobile-nav-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X/></button>{nav}</div>}
    <div className="app-main">
      <header className="topbar">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu/></Button>
        <div className="hidden text-xs text-slate-500 sm:block">KENNIX Real Estate · control centre</div>
        <div className="top-actions">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger className="user-trigger"><Avatar name={user.name} size="sm"/><span className="user-meta"><strong>{user.name}</strong><small>{title}</small></span><ChevronDown size={15}/></DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="dropdown-content w-64" align="end" sideOffset={8}>
                <div className="px-3 py-2"><p className="text-sm font-semibold text-slate-900">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p><Badge tone="violet" className="mt-2">Super admin</Badge></div>
                <DropdownMenu.Separator className="my-1 h-px bg-slate-100"/>
                <DropdownMenu.Item className="dropdown-item" onSelect={() => navigate(`/accounts/${user.id}`)}><Users size={16}/> My account</DropdownMenu.Item>
                <DropdownMenu.Item className="dropdown-item text-red-600" onSelect={() => { void logout().then(() => navigate('/login')) }}><LogOut size={16}/> Sign out</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  </div>
}

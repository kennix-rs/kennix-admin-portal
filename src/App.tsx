import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './app/AppShell'
import { useAuth } from './contexts/AuthContext'
import { AccountDetailPage } from './pages/AccountDetailPage'
import { AccountsPage } from './pages/AccountsPage'
import { ActivityPage } from './pages/ActivityPage'
import { DiscountsPage } from './pages/DiscountsPage'
import { LandSourcingPage } from './pages/LandSourcingPage'
import { LoginPage } from './pages/LoginPage'
import { OverviewPage } from './pages/OverviewPage'
import { SalesPage } from './pages/SalesPage'
import { ArchitecturePage } from './pages/ArchitecturePage'
import { CustomerSupportPage } from './pages/CustomerSupportPage'
import { ProjectManagementPage } from './pages/ProjectManagementPage'
import { TelesalesPage } from './pages/TelesalesPage'

function Protected() {
  const { session, checking } = useAuth()
  const location = useLocation()
  if (checking) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Checking your session…</div>
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }}/>
  return <AppShell><Outlet/></AppShell>
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route element={<Protected/>}>
      <Route path="/" element={<OverviewPage/>}/>
      <Route path="/telesales" element={<TelesalesPage/>}/>
      <Route path="/land-sourcing" element={<LandSourcingPage/>}/>
      <Route path="/sales" element={<SalesPage/>}/>
      <Route path="/architecture" element={<ArchitecturePage/>}/>
      <Route path="/project-management" element={<ProjectManagementPage/>}/>
      <Route path="/customer-support" element={<CustomerSupportPage/>}/>
      <Route path="/accounts" element={<AccountsPage/>}/>
      <Route path="/accounts/:id" element={<AccountDetailPage/>}/>
      <Route path="/activity" element={<ActivityPage/>}/>
      <Route path="/discounts" element={<DiscountsPage/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, BarChart3, Eye, EyeOff, KeyRound, ShieldCheck, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button, Field } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { ApiError, PREVIEW_ADMIN } from '../services/api'

const schema = z.object({ email: z.email('Enter a valid KENNIX email'), password: z.string().min(1, 'Password is required') })
type FormData = z.infer<typeof schema>

export function LoginPage() {
  const { session, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema), defaultValues: { email: '', password: '' },
  })
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  if (session) return <Navigate to={from} replace/>
  const submit = async (data: FormData) => {
    setError('')
    try {
      await login(data.email, data.password)
      navigate(from, { replace: true })
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Sign-in failed. Try again.')
    }
  }
  return <main className="min-h-screen bg-[#eef3f6] lg:grid lg:grid-cols-[1.05fr_.95fr]">
    <section className="relative hidden overflow-hidden bg-[#10243e] p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div className="absolute -right-36 top-20 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl"/><div className="absolute -bottom-20 left-20 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl"/>
      <div className="relative flex items-center gap-3"><div className="brand-mark brand-mark-lg"><img src="/kennix-mark.png" alt=""/></div><div><strong className="block tracking-[.2em]">KENNIX</strong><span className="text-xs text-slate-400">Super Admin</span></div></div>
      <div className="relative max-w-xl">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-teal-300">Control centre</p>
        <h1 className="mt-5 text-5xl font-semibold leading-[1.08] tracking-tight">Every team, every account,<br/><span className="text-teal-300">one view.</span></h1>
        <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">Create accounts, set roles and reporting lines, and follow Telesales, Land Sourcing and Sales from lead to land to meeting.</p>
        <div className="mt-10 grid grid-cols-3 gap-4">
          <Benefit icon={<Users/>} value="Accounts" label="create, roles, access"/>
          <Benefit icon={<BarChart3/>} value="Dashboards" label="one per portal"/>
          <Benefit icon={<ShieldCheck/>} value="Audit trail" label="every change logged"/>
        </div>
      </div>
      <p className="relative text-xs text-slate-500">KENNIX internal system · Super admin only</p>
    </section>
    <section className="flex min-h-screen items-center justify-center p-5 sm:p-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3 lg:hidden"><img src="/kennix-logo.png" alt="KENNIX Real Estate" className="h-12 w-auto"/><span className="border-l border-slate-300 pl-3 text-sm font-semibold text-slate-600">Super Admin</span></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_60px_rgba(15,36,62,.09)] sm:p-8">
          <div className="mb-7"><div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-violet-700"><KeyRound size={22}/></div><h2 className="text-2xl font-bold tracking-tight text-slate-950">Super admin sign-in</h2><p className="mt-2 text-sm text-slate-600">Only the KENNIX super admin can use this portal.</p></div>
          <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
            <Field label="Work email" error={errors.email?.message} required><input autoComplete="username" {...register('email')}/></Field>
            <Field label="Password" error={errors.password?.message} required><div className="relative"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="pr-11" {...register('password')}/><button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></Field>
            {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
            <Button className="w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : <>Sign in <ArrowRight size={16}/></>}</Button>
          </form>
          {PREVIEW_ADMIN && <button type="button" onClick={() => { setValue('email', PREVIEW_ADMIN?.email ?? ''); setValue('password', PREVIEW_ADMIN?.password ?? ''); setError('') }} className="mt-6 w-full rounded-lg border border-dashed border-slate-300 p-3 text-left transition hover:border-teal-300 hover:bg-teal-50/50">
            <strong className="block text-xs text-slate-800">Preview super admin: Vivaan Mehra</strong>
            <span className="mt-1 block font-mono text-[11px] text-slate-500">{PREVIEW_ADMIN.email} · {PREVIEW_ADMIN.password}</span>
          </button>}
        </div>
      </div>
    </section>
  </main>
}

function Benefit({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return <div className="rounded-xl border border-white/10 bg-white/[.04] p-4"><span className="text-teal-300 [&_svg]:h-5 [&_svg]:w-5">{icon}</span><strong className="mt-3 block text-sm">{value}</strong><span className="text-xs text-slate-400">{label}</span></div>
}

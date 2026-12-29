import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthFrame, { AuthError } from './AuthFrame.jsx'
import { Input, Button } from '../../components/ui.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { errorMessage } from '../../lib/utils.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, demoSwitch } = useAuth()
  const { toast } = useToast()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState('')
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault(); setError(''); setLoading(true)
    try { await login(form); toast('Welcome back to StayTrust'); navigate(location.state?.from || '/dashboard', { replace: true }) } catch (err) { setError(errorMessage(err)) } finally { setLoading(false) }
  }
  const useDemo = async (name) => {
    setDemoLoading(name); setError('')
    try { await demoSwitch(name); toast(`Signed in as ${name}`); navigate('/dashboard', { replace: true }) } catch (err) { setError(errorMessage(err)) } finally { setDemoLoading('') }
  }
  return <AuthFrame title="Sign in" intro="Use your StayTrust account to manage your home, stays, and reputation."><form onSubmit={submit}><Input label="Email address" type="email" name="email" value={form.email} onChange={update} placeholder="you@example.com" required autoComplete="email" /><div><Input label="Password" type="password" name="password" value={form.password} onChange={update} placeholder="Enter your password" required autoComplete="current-password" /><Link className="form-inline-link" to="/forgot-password">Forgot password?</Link></div><AuthError message={error} /><Button type="submit" size="lg" loading={loading}>Sign in</Button></form><div className="demo-box"><p>Try the seeded demo accounts while developing.</p><div className="demo-buttons">{['ramesh', 'kavita', 'aarav', 'neha'].map((name) => <button type="button" key={name} disabled={Boolean(demoLoading)} onClick={() => useDemo(name)}>{demoLoading === name ? 'Loading…' : name}</button>)}</div></div><div className="auth-form-footer">New to StayTrust? <Link to="/register">Create an account</Link></div></AuthFrame>
}

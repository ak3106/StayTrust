import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthFrame, { AuthError } from './AuthFrame.jsx'
import { Input, Button } from '../../components/ui.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { errorMessage } from '../../lib/utils.js'

export default function RegisterPage() {
  const navigate = useNavigate(); const { register } = useAuth(); const { toast } = useToast()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'tenant', phone: '', profilePicture: '' }); const [error, setError] = useState(''); const [loading, setLoading] = useState(false)
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async (event) => { event.preventDefault(); setError(''); setLoading(true); try { await register(form); toast('Your StayTrust account is ready'); navigate('/dashboard', { replace: true }) } catch (err) { setError(errorMessage(err)) } finally { setLoading(false) } }
  return <AuthFrame title="Create account" intro="Join a local trust network built for better rental experiences."><form onSubmit={submit}><Input label="Full name" name="name" value={form.name} onChange={update} placeholder="Your name" required autoComplete="name" /><Input label="Email address" type="email" name="email" value={form.email} onChange={update} placeholder="you@example.com" required autoComplete="email" /><Input label="Phone number" type="tel" name="phone" value={form.phone} onChange={update} placeholder="+91 9876543210" required autoComplete="tel" /><Input label="Profile picture URL (optional)" type="url" name="profilePicture" value={form.profilePicture} onChange={update} placeholder="https://…/your-photo.jpg" /><div className="field"><span className="field-label">I am joining as</span><div className="role-picker"><div className="role-option"><input id="tenant" type="radio" name="role" value="tenant" checked={form.role === 'tenant'} onChange={update} /><label htmlFor="tenant"><strong>Tenant</strong><span>Find a trusted home</span></label></div><div className="role-option"><input id="landlord" type="radio" name="role" value="landlord" checked={form.role === 'landlord'} onChange={update} /><label htmlFor="landlord"><strong>Landlord</strong><span>List your property</span></label></div></div></div><Input label="Password" type="password" name="password" value={form.password} onChange={update} placeholder="At least 8 characters" required autoComplete="new-password" /><AuthError message={error} /><Button type="submit" size="lg" loading={loading}>Create account</Button></form><div className="auth-form-footer">Already have an account? <Link to="/login">Sign in</Link></div></AuthFrame>
}

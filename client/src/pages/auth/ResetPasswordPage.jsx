import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthFrame, { AuthError } from './AuthFrame.jsx'
import { Button, Input } from '../../components/ui.jsx'
import { authApi } from '../../api/authApi.js'
import { useToast } from '../../context/ToastContext.jsx'
import { errorMessage } from '../../lib/utils.js'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [form, setForm] = useState({ token: params.get('token') || '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      await authApi.resetPassword({ token: form.token, password: form.password })
      toast('Password reset successfully')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }
  return <AuthFrame title="Choose a new password" intro="Use a strong password that you do not reuse on another service."><form onSubmit={submit}>{!params.get('token') && <Input label="Reset token" name="token" value={form.token} onChange={update} placeholder="Paste your reset token" required />}<Input label="New password" type="password" name="password" value={form.password} onChange={update} placeholder="At least 8 characters" minLength={8} required autoComplete="new-password" /><Input label="Confirm new password" type="password" name="confirmPassword" value={form.confirmPassword} onChange={update} placeholder="Repeat your password" minLength={8} required autoComplete="new-password" /><AuthError message={error} /><Button type="submit" size="lg" loading={loading}>Reset password</Button></form><div className="auth-form-footer"><Link to="/login">Back to sign in</Link></div></AuthFrame>
}

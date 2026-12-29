import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthFrame, { AuthError } from './AuthFrame.jsx'
import { Button, Input } from '../../components/ui.jsx'
import { authApi } from '../../api/authApi.js'
import { useToast } from '../../context/ToastContext.jsx'
import { errorMessage } from '../../lib/utils.js'

export default function ForgotPasswordPage() {
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setResult(null)
    setLoading(true)
    try {
      const { data } = await authApi.forgotPassword({ email })
      const payload = data.data
      setResult(payload)
      toast('If the account exists, a reset link is ready')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return <AuthFrame title="Reset your password" intro="Enter the email connected to your StayTrust account and we will help you get back in."><form onSubmit={submit}><Input label="Email address" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required autoComplete="email" /><AuthError message={error} />{result && <div className="success-panel"><strong>{result.message}</strong>{result.resetToken ? <><span>Development mode reset token generated. It expires in {result.expiresInMinutes} minutes.</span><Link className="btn btn-secondary btn-sm" to={`/reset-password?token=${result.resetToken}`}>Continue to reset password</Link></> : <span>Check your email for the reset link.</span>}</div>}<Button type="submit" size="lg" loading={loading}>Generate reset link</Button></form><div className="auth-form-footer"><Link to="/login">Back to sign in</Link></div></AuthFrame>
}

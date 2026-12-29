import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../../api/authApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { Button, ErrorState, Input, PageTitle, Textarea } from '../../components/ui.jsx'
import { errorMessage } from '../../lib/utils.js'

export default function ProfileSettingsPage() {
  const { user, setUser } = useAuth()
  const { toast } = useToast()
  const [profile, setProfile] = useState({ name: '', phone: '', bio: '', profilePicture: '' })
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    setProfile({ name: user?.name || '', phone: user?.phone || '', bio: user?.bio || '', profilePicture: user?.profilePicture || '' })
  }, [user])

  const updateProfile = (event) => setProfile((current) => ({ ...current, [event.target.name]: event.target.value }))
  const updatePassword = (event) => setPassword((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submitProfile = async (event) => {
    event.preventDefault()
    setProfileError('')
    setSavingProfile(true)
    try {
      const { data } = await authApi.updateProfile(profile)
      setUser(data.data.user)
      toast('Profile updated')
    } catch (err) {
      setProfileError(errorMessage(err))
    } finally {
      setSavingProfile(false)
    }
  }

  const submitPassword = async (event) => {
    event.preventDefault()
    setPasswordError('')
    if (password.newPassword !== password.confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }
    setSavingPassword(true)
    try {
      await authApi.changePassword({ currentPassword: password.currentPassword, newPassword: password.newPassword })
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' })
      toast('Password changed. Other sessions have been signed out.')
    } catch (err) {
      setPasswordError(errorMessage(err))
    } finally {
      setSavingPassword(false)
    }
  }

  return <><PageTitle eyebrow="Account" title="Profile settings" description="Keep your identity and contact details current for trusted rental relationships." action={<Link to="/profile" className="btn btn-outline btn-md">View profile</Link>} /><div className="settings-grid"><div className="form-card"><h2>Personal profile</h2><p>Your public profile shows your name, role, photo, and short bio. Email remains private.</p><form onSubmit={submitProfile}><div className="form-grid"><Input className="full" label="Full name" name="name" value={profile.name} onChange={updateProfile} required maxLength={80} /><Input label="Phone number" type="tel" name="phone" value={profile.phone} onChange={updateProfile} required /><Input label="Profile picture URL" type="url" name="profilePicture" value={profile.profilePicture} onChange={updateProfile} placeholder="https://example.com/photo.jpg" hint="Image uploads will be added with the property media phase." /><Textarea className="full" label="Short bio" name="bio" value={profile.bio} onChange={updateProfile} placeholder="A little about how you rent or host." maxLength={300} hint={`${profile.bio.length}/300`} /></div>{profileError && <ErrorState message={profileError} />}<div className="form-actions"><Button type="submit" loading={savingProfile}>Save profile</Button></div></form></div><div className="form-card"><h2>Change password</h2><p>Changing your password invalidates previously issued sessions.</p><form onSubmit={submitPassword}><Input label="Current password" type="password" name="currentPassword" value={password.currentPassword} onChange={updatePassword} required autoComplete="current-password" /><Input label="New password" type="password" name="newPassword" value={password.newPassword} onChange={updatePassword} minLength={8} required autoComplete="new-password" /><Input label="Confirm new password" type="password" name="confirmPassword" value={password.confirmPassword} onChange={updatePassword} minLength={8} required autoComplete="new-password" />{passwordError && <ErrorState message={passwordError} />}<div className="form-actions"><Button type="submit" loading={savingPassword}>Change password</Button></div></form></div></div></>
}

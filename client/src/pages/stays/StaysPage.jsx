import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { staysApi } from '../../api/staysApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { StayRow } from '../../components/domain.jsx'
import { Button, EmptyState, ErrorState, LoadingSkeleton, PageTitle } from '../../components/ui.jsx'
import { STAY_STATUSES } from '../../lib/constants.js'
import { errorMessage } from '../../lib/utils.js'

export default function StaysPage() {
  const { user } = useAuth(); const { toast } = useToast(); const [params, setParams] = useSearchParams(); const status = params.get('status') || ''; const [stays, setStays] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState('')
  const load = async () => { setLoading(true); setError(''); try { const { data } = await staysApi.list(status); setStays(data.data.stays) } catch (err) { setError(errorMessage(err)) } finally { setLoading(false) } }
  useEffect(() => { load() }, [status])
  const action = async (stay, type) => { setBusy(stay._id); try { const response = await staysApi[type](stay._id); const next = response.data.data.stay; setStays((items) => items.map((item) => item._id === next._id ? next : item)); toast(type === 'accept' ? 'Stay accepted' : type === 'cancel' ? 'Stay cancelled' : 'Move-out updated') } catch (err) { toast(errorMessage(err), 'error') } finally { setBusy('') } }
  return <><PageTitle eyebrow={user.role === 'tenant' ? 'Tenant workspace' : 'Landlord workspace'} title="My stays" description={user.role === 'tenant' ? 'Track requests, active homes, and reviews in one place.' : 'Review requests and keep every stay moving clearly.'} /><div className="tabs">{STAY_STATUSES.map((item) => <button className={`tab ${status === item.value ? 'active' : ''}`} key={item.value} onClick={() => { if (item.value) setParams({ status: item.value }); else setParams({}) }}>{item.label}</button>)}</div>{error ? <ErrorState message={error} onRetry={load} /> : loading ? <LoadingSkeleton rows={5} /> : stays.length ? <div className="stay-list">{stays.map((stay) => <StayRow key={stay._id} stay={stay} currentUser={user} onAccept={(item) => action(item, 'accept')} onCancel={(item) => action(item, 'cancel')} onMoveOut={(item) => action(item, 'moveOut')} busy={busy} />)}</div> : <EmptyState icon="calendar" title={status ? `No ${status.replace('_', ' ')} stays` : 'No stays yet'} description={user.role === 'tenant' ? 'Browse available homes to start your first StayTrust request.' : 'Requests from tenants will show up here.'} action={user.role === 'tenant' ? <Button size="sm" onClick={() => window.location.assign('/properties')}>Browse homes</Button> : null} />}</>
}

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { propertiesApi } from '../../api/propertiesApi.js'
import { staysApi } from '../../api/staysApi.js'
import { useToast } from '../../context/ToastContext.jsx'
import { Button, ErrorState, Input, LoadingSkeleton, PageTitle } from '../../components/ui.jsx'
import { errorMessage, formatCurrency } from '../../lib/utils.js'
import { Icon } from '../../components/Icon.jsx'

export default function RequestStayPage() {
  const { propertyId } = useParams(); const navigate = useNavigate(); const { toast } = useToast(); const [property, setProperty] = useState(null); const [moveInDate, setMoveInDate] = useState(''); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  useEffect(() => { propertiesApi.get(propertyId).then(({ data }) => setProperty(data.data.property)).catch((err) => setError(errorMessage(err))).finally(() => setLoading(false)) }, [propertyId])
  const submit = async (event) => { event.preventDefault(); setError(''); setSaving(true); try { const { data } = await staysApi.create({ propertyId, moveInDate }); toast('Stay request sent to the landlord'); navigate(`/stays/${data.data.stay._id}`, { replace: true }) } catch (err) { setError(errorMessage(err)) } finally { setSaving(false) } }
  if (loading) return <><PageTitle title="Request this home" /><LoadingSkeleton rows={5} /></>
  if (error && !property) return <><PageTitle title="Request this home" /><ErrorState message={error} /></>
  return <><PageTitle eyebrow="Start a stay" title="Request this home" description="The landlord will review your request. Contact details unlock while the stay is open." /><div className="form-card"><div className="request-summary"><div className="property-placeholder" style={{ width: 74, height: 74, borderRadius: 10 }}><Icon name="home" size={28} /></div><div><h2>{property.title}</h2><p>{property.area} · {formatCurrency(property.rent)} / month</p></div></div><div className="divider" /><form onSubmit={submit}><Input label="Preferred move-in date" type="date" value={moveInDate} onChange={(event) => setMoveInDate(event.target.value)} min={new Date().toISOString().slice(0, 10)} required />{error && <ErrorState message={error} />}<div className="form-actions"><Link to={`/properties/${propertyId}`} className="btn btn-outline btn-md">Cancel</Link><Button type="submit" loading={saving}>Send request <Icon name="arrow" size={14} /></Button></div></form></div></>
}

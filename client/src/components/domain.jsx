import { Link } from 'react-router-dom'
import { Icon } from './Icon.jsx'
import { Avatar, Badge, Button, Rating } from './ui.jsx'
import { formatCurrency, formatDate, formatStatus } from '../lib/utils.js'

export function PropertyCard({ property, landlordView = false }) {
  const landlord = property.landlordId && typeof property.landlordId === 'object' ? property.landlordId : null
  return (
    <article className="card property-card">
      {property.imageUrl ? <img className="property-image" src={property.imageUrl} alt={property.title} /> : <div className="property-placeholder"><Icon name="home" size={34} /></div>}
      <div className="property-card-body">
        <div className="property-card-top"><div><h3>{property.title}</h3><div className="property-area"><Icon name="building" size={13} /> {property.area}</div></div><Badge tone={property.isAvailable ? 'success' : 'neutral'}>{property.isAvailable ? 'Available' : 'Occupied'}</Badge></div>
        <div className="property-price">{formatCurrency(property.rent)} <small>/ month</small></div>
        <div className="property-meta"><span><Icon name="rupee" size={13} /> {formatCurrency(property.deposit)} deposit</span><span><Icon name="check" size={13} /> {property.facilities?.length || 0} facilities</span></div>
        <div className="property-footer">
          {landlord ? <div className="landlord-line"><Avatar name={landlord.name} image={landlord.profilePicture} size="sm" /><div><strong>{landlord.name}</strong><span><Rating value={landlord.trustScore} count={landlord.reviewCount} /></span></div></div> : landlordView ? <span className="muted">Your listing</span> : <span className="muted">StayTrust listing</span>}
          <div className="property-card-actions"><Link className="btn btn-ghost btn-sm" to={`/properties/${property._id}`}>View <Icon name="arrow" size={14} /></Link>{landlordView && <Link className="btn btn-outline btn-sm" to={`/properties/${property._id}/manage`}>Manage</Link>}</div>
        </div>
      </div>
    </article>
  )
}

export function StayRow({ stay, currentUser, onAccept, onCancel, onMoveOut, busy }) {
  const isLandlord = currentUser?._id === stay.landlord?._id
  const isRequester = stay.moveOutRequestedBy === currentUser?._id || stay.moveOutRequestedBy?._id === currentUser?._id
  const canAccept = isLandlord && stay.status === 'requested'
  const canCancel = stay.status === 'requested'
  const canMoveOut = ['active', 'completion_pending'].includes(stay.status) && !(stay.status === 'completion_pending' && isRequester)
  return (
    <div className="card stay-row">
      <div className="property-placeholder" style={{ width: 54, height: 54, borderRadius: 9, flex: '0 0 auto' }}><Icon name="home" size={22} /></div>
      <div className="stay-row-main"><div className="stay-row-title"><strong>{stay.property?.title || 'Stay'}</strong><Badge tone={stay.status === 'active' ? 'success' : stay.status === 'cancelled' ? 'danger' : stay.status === 'completed' ? 'neutral' : 'warning'}>{formatStatus(stay.status)}</Badge></div><div className="stay-row-meta">{stay.property?.area} · Move-in {formatDate(stay.moveInDate)} · {isLandlord ? `Tenant: ${stay.tenant?.name}` : `Landlord: ${stay.landlord?.name}`}</div></div>
      <div className="stay-row-action"><div className="stay-row-meta">{stay.reviewStatus === 'pending' && <Badge tone="warning">Review due</Badge>}</div><Link className="btn btn-outline btn-sm" to={`/stays/${stay._id}`}>Details</Link>{canAccept && <Button size="sm" onClick={() => onAccept(stay)}>Accept</Button>}{canCancel && <Button variant="danger" size="sm" onClick={() => onCancel(stay)} loading={busy === stay._id}>Cancel</Button>}{canMoveOut && <Button variant="secondary" size="sm" onClick={() => onMoveOut(stay)} loading={busy === stay._id}>Move out</Button>}</div>
    </div>
  )
}

export function StayTimeline({ status }) {
  const steps = ['requested', 'active', 'completion_pending', 'completed']
  const index = steps.indexOf(status)
  return <div className="status-timeline">{steps.map((step, stepIndex) => <div className={`timeline-item ${stepIndex <= index ? 'done' : ''}`} key={step}>{formatStatus(step)}</div>)}</div>
}

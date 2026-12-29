import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { propertiesApi } from '../../api/propertiesApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { PropertyCard } from '../../components/domain.jsx'
import { Button, EmptyState, ErrorState, LoadingSkeleton, PageTitle } from '../../components/ui.jsx'
import { errorMessage } from '../../lib/utils.js'
import { Icon } from '../../components/Icon.jsx'

export default function MyPropertiesPage() {
  const { user } = useAuth(); const [properties, setProperties] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const load = async () => { setLoading(true); try { const { data } = await propertiesApi.list(); setProperties(data.data.properties.filter((property) => (property.landlordId?._id || property.landlordId) === user._id)) } catch (err) { setError(errorMessage(err)) } finally { setLoading(false) } }
  useEffect(() => { load() }, [user._id])
  return <><PageTitle eyebrow="Landlord workspace" title="My properties" description="Keep your listings accurate and ready for the right tenant." action={<Link to="/properties/new"><Button><Icon name="plus" size={15} /> Add property</Button></Link>} />{error ? <ErrorState message={error} onRetry={load} /> : loading ? <LoadingSkeleton rows={5} /> : properties.length ? <div className="card-grid">{properties.map((property) => <PropertyCard property={property} landlordView key={property._id} />)}</div> : <EmptyState icon="building" title="No properties yet" description="Add your first property to start building trust with tenants." action={<Link to="/properties/new"><Button size="sm">Add property</Button></Link>} />}</>
}

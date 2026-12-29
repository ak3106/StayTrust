import { Link } from 'react-router-dom'
import { Icon } from '../../components/Icon.jsx'

export default function AuthFrame({ title, intro, children, footer, demo }) {
  return (
    <div className="auth-page">
      <section className="auth-art">
        <Link to="/properties" className="brand"><span className="brand-mark">S</span><span>StayTrust</span></Link>
        <div className="auth-copy"><div className="eyebrow" style={{ color: '#8ce1bf' }}>A better way to rent</div><h1>Find a place you can trust.</h1><p>StayTrust makes rental relationships safer with verified stays, transparent homes, and fair two-way reviews.</p></div>
        <div className="auth-stat-row"><div className="auth-stat"><strong>2-way</strong><span>trust signals</span></div><div className="auth-stat"><strong>100%</strong><span>stay verified</span></div><div className="auth-stat"><strong>Indore</strong><span>built for locals</span></div></div>
      </section>
      <section className="auth-form-side"><div className="auth-form"><div className="eyebrow">Welcome to StayTrust</div><h2>{title}</h2><p className="auth-form-intro">{intro}</p>{children}{demo}<div className="auth-form-footer">{footer}</div></div></section>
    </div>
  )
}

export function AuthError({ message }) {
  if (!message) return null
  return <div className="error-state" style={{ marginBottom: 5 }}><Icon name="alert" size={17} /><span>{message}</span></div>
}

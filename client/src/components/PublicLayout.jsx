import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Avatar, Button } from './ui.jsx'

export default function PublicLayout({ children }) {
  const { user } = useAuth()
  return <div className="public-page"><header className="public-header"><Link to="/" className="brand public-brand"><span className="brand-mark">S</span><span>StayTrust</span></Link><nav className="public-nav"><NavLink to="/properties">Explore homes</NavLink>{user ? <><NavLink to="/dashboard">Dashboard</NavLink><Link to="/profile" className="public-account"><Avatar name={user.name} image={user.profilePicture} size="sm" />{user.name}</Link></> : <Link to="/login"><Button size="sm">Sign in</Button></Link>}</nav></header><main>{children}</main><footer className="public-footer"><div><Link to="/" className="brand"><span className="brand-mark">S</span><span>StayTrust</span></Link><p>A two-way rental trust platform for clearer, more accountable stays.</p></div><div className="footer-links"><Link to="/properties">Explore homes</Link><Link to="/register">Create an account</Link><Link to="/login">Sign in</Link></div><small>© {new Date().getFullYear()} StayTrust · Transparent renting for everyone.</small></footer></div>
}

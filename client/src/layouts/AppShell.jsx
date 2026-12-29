import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Icon } from '../components/Icon.jsx'
import { Avatar } from '../components/ui.jsx'

const mainLinks = [
  { to: '/dashboard', label: 'Overview', icon: 'grid' },
  { to: '/properties', label: 'Find a home', icon: 'home', tenant: true },
  { to: '/properties/mine', label: 'My properties', icon: 'building', landlord: true },
  { to: '/bookings', label: 'Bookings', icon: 'calendar' },
  { to: '/stays', label: 'Rental history', icon: 'check' },
  { to: '/complaints', label: 'Maintenance', icon: 'alert' },
  { to: '/inspections', label: 'Inspections', icon: 'clipboard' },
  { to: '/deposits', label: 'Deposits', icon: 'rupee' },
  { to: '/notifications', label: 'Notifications', icon: 'bell' },
  { to: '/saved', label: 'Saved homes', icon: 'heart', tenant: true },
  { to: '/preferences', label: 'Roommate fit', icon: 'users', tenant: true },
]

function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth()
  const links = mainLinks.filter((link) => !link.tenant && !link.landlord || link[user?.role])
  return (
    <aside className={`sidebar ${mobileOpen ? 'mobile-sidebar-open' : ''}`}>
      <NavLink to="/dashboard" className="brand"><span className="brand-mark">S</span><span>StayTrust</span></NavLink>
      <button type="button" className="mobile-sidebar-close" onClick={onClose} aria-label="Close menu"><Icon name="close" size={19} /></button>
      <div className="brand-subtitle">verified living</div>
      <div className="nav-section">Workspace</div>
      <nav className="nav-list">
        {links.map((link) => <NavLink key={link.to} to={link.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon name={link.icon} size={17} /><span>{link.label}</span></NavLink>)}
      </nav>
      <div className="nav-section" style={{ marginTop: 27 }}>Account</div>
      <nav className="nav-list">
        <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon name="user" size={17} /><span>My profile</span></NavLink>
        <NavLink to="/settings/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon name="edit" size={17} /><span>Profile settings</span></NavLink>
        <NavLink to="/passport" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon name="shield" size={17} /><span>Rental Passport</span></NavLink>
      </nav>
      <div className="sidebar-bottom">
        <div className="user-mini"><Avatar name={user?.name} image={user?.profilePicture} size="sm" /><div><strong>{user?.name}</strong><span>{user?.role}</span></div></div>
        <button className="sidebar-logout" onClick={logout}><Icon name="logout" size={16} /> Sign out</button>
      </div>
    </aside>
  )
}

function Header({ onMenu }) {
  const { user } = useAuth()
  const location = useLocation()
  const path = location.pathname
  const label = path.startsWith('/properties') ? 'Properties' : path.startsWith('/stays') ? 'Stays' : path.startsWith('/profile') ? 'Profile' : 'Overview'
  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onMenu} aria-label="Open menu"><Icon name="menu" size={20} /></button>
      <div className="breadcrumb">Workspace <span> / </span> <strong>{label}</strong></div>
      <NavLink to="/profile" className="topbar-user"><div className="topbar-user-info"><strong>{user?.name}</strong><span>{user?.role}</span></div><Avatar name={user?.name} image={user?.profilePicture} size="sm" /></NavLink>
    </header>
  )
}

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  return <div className="app-shell"><Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} /><div className="main-shell"><Header onMenu={() => setMobileOpen(true)} /><main className="content"><Outlet /></main></div></div>
}

import { Icon } from './Icon.jsx'

export function Button({ children, variant = 'primary', size = 'md', loading = false, disabled = false, className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} btn-${size} ${className}`} disabled={loading || disabled} {...props}>
      {loading && <span className="spinner spinner-sm" />}
      {children}
    </button>
  )
}

export function Input({ label, hint, error, className = '', ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}{props.required && <em>*</em>}</span>}
      <input className={`input ${error ? 'input-error' : ''}`} {...props} />
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}{props.required && <em>*</em>}</span>}
      <select className={`input select ${error ? 'input-error' : ''}`} {...props}>{children}</select>
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}

export function Textarea({ label, hint, error, className = '', ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}{props.required && <em>*</em>}</span>}
      <textarea className={`input textarea ${error ? 'input-error' : ''}`} {...props} />
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

export function Avatar({ name, image, size = 'md' }) {
  const letters = name?.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'S'
  return <span className={`avatar avatar-${size}`}>{image ? <img src={image} alt="" /> : letters}</span>
}

export function Badge({ children, tone = 'neutral' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function Rating({ value = 0, count, showNumber = true }) {
  const hasScore = value !== null && value !== undefined && (count === undefined || count > 0)
  return (
    <span className="rating" aria-label={`${value} out of 5 stars`}>
      <Icon name="star" size={15} className={hasScore ? 'star-icon' : 'star-empty'} />
      {showNumber && <strong>{hasScore ? Number(value).toFixed(1) : '—'}</strong>}
      {count !== undefined && <span className="muted">({count})</span>}
    </span>
  )
}

export function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="page-title-row">
      <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action}
    </div>
  )
}

export function LoadingSkeleton({ rows = 4 }) {
  return <div className="skeleton-list">{Array.from({ length: rows }).map((_, index) => <div className="skeleton-line" key={index} />)}</div>
}

export function EmptyState({ icon = 'grid', title, description, action }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name={icon} size={22} /></div><h3>{title}</h3><p>{description}</p>{action}</div>
}

export function ErrorState({ message = 'We could not load this information.', onRetry }) {
  return <div className="error-state"><Icon name="alert" size={20} /><div><strong>Something went wrong</strong><p>{message}</p>{onRetry && <Button variant="ghost" size="sm" onClick={onRetry}>Try again</Button>}</div></div>
}

export function Divider() { return <div className="divider" /> }

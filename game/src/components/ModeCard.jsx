import Icon from './Icon'

export default function ModeCard({ icon, title, subtitle, onClick, tone = 'lime', tag }) {
  return (
    <button className={`mode-card tone-${tone}`} onClick={onClick}>
      <span className="mode-icon">
        <Icon name={icon} size={24} />
      </span>
      <span className="mode-text">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
      {tag && <span className="mode-tag">{tag}</span>}
      <span className="mode-arrow">→</span>
    </button>
  )
}

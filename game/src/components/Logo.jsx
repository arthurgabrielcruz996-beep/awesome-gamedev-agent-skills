export default function Logo({ compact = false }) {
  return (
    <div className={`logo ${compact ? 'compact' : ''}`}>
      <span className="logo-main">
        <b>ULTRA</b>
        <em>FC</em>
        <i>27</i>
      </span>
      {!compact && <span className="logo-tag">FUTEBOL TOTAL</span>}
    </div>
  )
}

export default function TeamBadge({ team, size = 44, colors, className = '' }) {
  const c = colors || team.colors
  return (
    <span
      className={`team-badge ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.3),
        background: `linear-gradient(140deg, ${c.primary} 0%, ${c.primary} 48%, ${c.secondary} 48%, ${c.secondary} 100%)`,
        color: c.accent,
        borderColor: `${c.accent}66`,
        boxShadow: `0 8px 20px ${c.primary}55`,
      }}
      title={team.name}
    >
      {team.short}
    </span>
  )
}

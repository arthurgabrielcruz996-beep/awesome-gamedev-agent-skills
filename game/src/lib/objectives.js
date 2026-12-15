export function evaluateObjectives(objectives, result) {
  if (!objectives || !objectives.length) return []
  const home = result.home.score
  const away = result.away.score
  const stats = result.home.stats || {}
  return objectives.map((o) => {
    let done = false
    switch (o.type) {
      case 'win':
        done = home > away
        break
      case 'goals':
        done = (stats.userGoals || 0) >= o.count
        break
      case 'shotGoals':
        done = ((stats.userGoalsByType || {})[o.shot] || 0) >= o.count
        break
      case 'margin':
        done = home - away >= o.count
        break
      case 'cleanSheet':
        done = away === 0
        break
      case 'shotsOnTarget':
        done = (stats.onTarget || 0) >= o.count
        break
      default:
        done = false
    }
    return { ...o, done }
  })
}

export function starsFor(evaluation) {
  const completed = evaluation.filter((o) => o.done).length
  return Math.min(3, 1 + completed)
}

export function isObjectiveDone(o, hud) {
  if (!hud) return false
  const home = hud.score ? hud.score[0] : 0
  const away = hud.score ? hud.score[1] : 0
  const stats = hud.stats || {}
  switch (o.type) {
    case 'win':
      return home > away
    case 'goals':
      return (stats.userGoals || 0) >= o.count
    case 'shotGoals':
      return ((stats.userGoalsByType || {})[o.shot] || 0) >= o.count
    case 'margin':
      return home - away >= o.count
    case 'cleanSheet':
      return away === 0
    case 'shotsOnTarget':
      return (stats.onTarget || 0) >= o.count
    default:
      return false
  }
}

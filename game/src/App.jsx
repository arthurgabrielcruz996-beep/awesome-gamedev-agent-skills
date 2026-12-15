import { useEffect, useState } from 'react'
import MainMenu from './screens/MainMenu'
import TeamSelect from './screens/TeamSelect'
import MatchScreen from './screens/MatchScreen'
import CareerNew from './screens/CareerNew'
import CareerScreen from './screens/CareerScreen'
import StoryScreen from './screens/StoryScreen'
import TrainingScreen from './screens/TrainingScreen'
import ControlsHelp from './components/ControlsHelp'
import { load, save } from './lib/storage'
import { getTeam, pickKits } from './data/teams'
import {
  createCareer,
  completeRound,
  simulateRound,
  nextFixture,
  startNewSeason,
  positionIndex,
} from './lib/career'
import { STORY, applyStoryResult } from './data/story'
import { evaluateObjectives, starsFor } from './lib/objectives'
import { audio } from './game/audio'
import { narrator } from './game/narration'

const DEFAULT_SETTINGS = { difficulty: 'profissional', sound: true }

export default function App() {
  const [screen, setScreen] = useState('menu')
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load('settings', {}) }))
  const [career, setCareer] = useState(() => load('career', null))
  const [story, setStory] = useState(() => load('story', { stars: {}, unlocked: 1 }))
  const [matchConfig, setMatchConfig] = useState(null)
  const [returnTo, setReturnTo] = useState('menu')
  const [showControls, setShowControls] = useState(false)

  useEffect(() => {
    save('settings', settings)
    audio.setEnabled(settings.sound)
    narrator.setEnabled(settings.sound)
  }, [settings])

  useEffect(() => {
    const unlock = () => {
      audio.init()
      narrator.init()
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const startMatch = (cfg, back) => {
    audio.init()
    narrator.init()
    setMatchConfig({ ...cfg, id: Date.now() })
    setReturnTo(back)
    setScreen('match')
  }

  const quickMatch = (homeId, awayId, difficulty) => {
    const home = getTeam(homeId)
    const away = getTeam(awayId)
    const { homeColors, awayColors } = pickKits(home, away)
    startMatch(
      {
        mode: 'quick',
        homeTeam: home,
        awayTeam: away,
        homeColors,
        awayColors,
        difficulty,
        halfSeconds: 150,
        avatarIndex: 9,
        lockAvatar: false,
        onResult: (r) => ({
          message: `${r.home.score} × ${r.away.score} — ${r.home.score > r.away.score ? 'vitória' : r.home.score < r.away.score ? 'derrota' : 'empate'} em ${r.home.name}`,
        }),
      },
      'menu'
    )
  }

  const startCareer = (data) => {
    const c = createCareer(data)
    setCareer(c)
    save('career', c)
    setScreen('career')
  }

  const playCareer = () => {
    if (!career) return
    const fx = nextFixture(career)
    if (!fx) return
    const oppId = fx.home === career.clubId ? fx.away : fx.home
    const home = getTeam(career.clubId)
    const away = getTeam(oppId)
    const { homeColors, awayColors } = pickKits(home, away)
    const avatarIdx = positionIndex(career.player.position)
    const homeTeam = {
      ...home,
      squad: home.squad.map((p, i) => (i === avatarIdx ? { ...p, name: career.player.name } : p)),
    }
    startMatch(
      {
        mode: 'career',
        homeTeam,
        awayTeam: away,
        homeColors,
        awayColors,
        difficulty: settings.difficulty,
        halfSeconds: 150,
        avatarIndex: avatarIdx,
        lockAvatar: true,
        meta: { opponentId: oppId, round: career.round, season: career.season },
        onResult: (r) => {
          const res = completeRound(career, {
            homeScore: r.home.score,
            awayScore: r.away.score,
            userGoals: r.home.stats.userGoals,
            userAssists: r.home.stats.userAssists,
          })
          setCareer(res.career)
          save('career', res.career)
          const resultLabel = r.home.score > r.away.score ? 'Vitória' : r.home.score === r.away.score ? 'Empate' : 'Derrota'
          return {
            message: `${resultLabel} · Nota ${res.rating} · +${res.xp} XP`,
            xp: res.xp,
            rating: res.rating,
          }
        },
      },
      'career'
    )
  }

  const simulateCareer = () => {
    if (!career) return null
    const res = simulateRound(career)
    setCareer(res.career)
    save('career', res.career)
    return res
  }

  const playChapter = (chapter) => {
    const home = getTeam(STORY.club)
    const away = getTeam(chapter.opponent)
    const { homeColors, awayColors } = pickKits(home, away)
    const homeTeam = {
      ...home,
      squad: home.squad.map((p, i) => (i === 9 ? { ...p, name: 'Você' } : p)),
    }
    startMatch(
      {
        mode: 'story',
        homeTeam,
        awayTeam: away,
        homeColors,
        awayColors,
        difficulty: chapter.difficulty || settings.difficulty,
        halfSeconds: chapter.halfSeconds || 120,
        avatarIndex: 9,
        lockAvatar: true,
        startScore: chapter.startScore,
        objectives: chapter.objectives,
        meta: { chapterId: chapter.id },
        onResult: (r) => {
          const evaluation = evaluateObjectives(chapter.objectives, r)
          const updated = applyStoryResult(story, chapter, evaluation)
          setStory(updated)
          save('story', updated)
          const stars = starsFor(evaluation)
          return {
            stars,
            message:
              stars >= 3
                ? 'Capítulo perfeito! Todos os objetivos cumpridos.'
                : stars === 2
                  ? 'Boa atuação! Você cumpriu parte dos objetivos.'
                  : 'Capítulo concluído. Dá para fazer melhor.',
          }
        },
      },
      'story'
    )
  }

  const startTraining = () => {
    const home = getTeam('rio-rubro')
    const away = getTeam('real-castilla')
    const { homeColors, awayColors } = pickKits(home, away)
    startMatch(
      {
        mode: 'training',
        homeTeam: home,
        awayTeam: away,
        homeColors,
        awayColors,
        difficulty: 'profissional',
        avatarIndex: 9,
        lockAvatar: true,
        training: { duration: 90 },
        onResult: (r) => {
          const best = Math.max(load('trainingBest', 0), r.trainingScore)
          save('trainingBest', best)
          return {
            best,
            message: r.trainingScore >= best && r.trainingScore > 0 ? 'Novo recorde!' : 'Continue treinando.',
          }
        },
      },
      'training'
    )
  }

  if (screen === 'match' && matchConfig) {
    return (
      <MatchScreen
        key={matchConfig.id}
        config={matchConfig}
        onExit={() => {
          setScreen(returnTo)
          setMatchConfig(null)
        }}
      />
    )
  }

  if (screen === 'quick') {
    return (
      <TeamSelect
        defaultDifficulty={settings.difficulty}
        onBack={() => setScreen('menu')}
        onStart={(h, a, d) => quickMatch(h, a, d)}
      />
    )
  }

  if (screen === 'career') {
    if (!career) {
      return <CareerNew onStart={startCareer} onBack={() => setScreen('menu')} />
    }
    return (
      <CareerScreen
        career={career}
        onPlay={playCareer}
        onSimulate={simulateCareer}
        onBack={() => setScreen('menu')}
        onNewSeason={(clubId) => {
          const c = startNewSeason(career, clubId)
          setCareer(c)
          save('career', c)
        }}
        onReset={() => {
          if (window.confirm('Apagar a carreira atual e começar do zero?')) {
            setCareer(null)
            save('career', null)
          }
        }}
      />
    )
  }

  if (screen === 'story') {
    return <StoryScreen story={story} onPlay={playChapter} onBack={() => setScreen('menu')} />
  }

  if (screen === 'training') {
    return (
      <TrainingScreen
        best={load('trainingBest', 0)}
        onStart={startTraining}
        onBack={() => setScreen('menu')}
      />
    )
  }

  return (
    <>
      <MainMenu
        settings={settings}
        setSettings={setSettings}
        career={career}
        story={story}
        onQuick={() => setScreen('quick')}
        onCareer={() => setScreen('career')}
        onStory={() => setScreen('story')}
        onTraining={() => setScreen('training')}
        onControls={() => setShowControls(true)}
      />
      {showControls && <ControlsHelp onClose={() => setShowControls(false)} />}
    </>
  )
}

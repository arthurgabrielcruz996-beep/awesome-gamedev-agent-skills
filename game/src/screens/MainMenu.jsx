import AttractBackground from '../components/AttractBackground'
import Logo from '../components/Logo'
import ModeCard from '../components/ModeCard'
import Icon, { MuteIcon } from '../components/Icon'
import { getTeam } from '../data/teams'
import { STORY } from '../data/story'
import { isTouchDevice } from '../lib/utils'

const DIFFS = [
  ['amador', 'Amador'],
  ['profissional', 'Profissional'],
  ['lenda', 'Lenda'],
]

export default function MainMenu({ settings, setSettings, career, story, onQuick, onCareer, onStory, onTraining, onControls }) {
  const club = career ? getTeam(career.clubId) : null
  const unlocked = Math.min(story?.unlocked || 1, STORY.chapters.length)
  const chapter = STORY.chapters[unlocked - 1]

  return (
    <div className="screen menu-screen">
      <AttractBackground />
      <div className="menu-shade" />
      <div className="menu-wrap">
        <header className="menu-head">
          <Logo />
          <p className="tagline">Futebol 3D com chutes especiais, fintas e carreira.</p>
          <div className="hero-chips">
            <span>4 chutes especiais</span>
            <span>3 fintas</span>
            <span>Carreira</span>
            <span>História</span>
          </div>
        </header>

        <div className="mode-grid">
          <ModeCard
            icon="play"
            tone="lime"
            title="Partida Rápida"
            subtitle="Escolha os clubes e entre em campo"
            onClick={onQuick}
          />
          <ModeCard
            icon="trophy"
            tone="gold"
            title="Modo Carreira"
            subtitle={club ? `${club.name} · Temporada ${career.season}` : 'Crie seu craque e suba na carreira'}
            onClick={onCareer}
            tag={club ? 'CONTINUAR' : null}
          />
          <ModeCard
            icon="book"
            tone="cyan"
            title="Modo História"
            subtitle={chapter ? `Cap. ${unlocked} · ${chapter.title}` : 'A Ascensão'}
            onClick={onStory}
            tag={unlocked > 1 ? 'CONTINUAR' : null}
          />
          <ModeCard
            icon="target"
            tone="pink"
            title="Treino"
            subtitle="Finalização, alvos e fintas livres"
            onClick={onTraining}
          />
        </div>

        <div className="menu-foot">
          <div className="diff-picker">
            <small>DIFICULDADE</small>
            {DIFFS.map(([id, label]) => (
              <button
                key={id}
                className={settings.difficulty === id ? 'pill active' : 'pill'}
                onClick={() => setSettings({ ...settings, difficulty: id })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="foot-actions">
            <button className="btn ghost" onClick={() => setSettings({ ...settings, sound: !settings.sound })}>
              {settings.sound ? <Icon name="sound" size={16} /> : <MuteIcon size={16} />}
              {settings.sound ? 'Som ligado' : 'Som desligado'}
            </button>
            <button className="btn ghost" onClick={onControls}>Controles</button>
          </div>
        </div>

        <p className="menu-note">
          {isTouchDevice() ? 'Jogo 3D · toque na tela para jogar' : 'Jogo 3D no navegador · teclado necessário'}
        </p>
      </div>
    </div>
  )
}

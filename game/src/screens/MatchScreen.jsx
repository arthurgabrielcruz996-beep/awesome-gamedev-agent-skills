import { useCallback, useEffect, useRef, useState } from 'react'
import { createMatch } from '../game/match'
import HUD from '../components/HUD'
import PostMatch from '../components/PostMatch'
import PauseOverlay from '../components/PauseOverlay'
import ControlsHelp from '../components/ControlsHelp'
import TouchPad from '../components/TouchPad'

const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)

export default function MatchScreen({ config, onExit }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const [hud, setHud] = useState(null)
  const [result, setResult] = useState(null)
  const [paused, setPaused] = useState(false)
  const [showControls, setShowControls] = useState(false)
  const [runId, setRunId] = useState(0)

  useEffect(() => {
    const engine = createMatch({
      canvas: canvasRef.current,
      config,
      onHud: setHud,
      onEnd: (r) => {
        let summary = null
        try {
          summary = config.onResult ? config.onResult(r) : null
        } catch (err) {
          console.error(err)
        }
        setResult({ ...r, summary })
        engineRef.current?.setPaused(true)
      },
    })
    engineRef.current = engine
    engine.start()
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [runId])

  const togglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev
      engineRef.current?.setPaused(next)
      return next
    })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault()
        if (showControls) setShowControls(false)
        else if (!result) togglePause()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePause, result, showControls])

  const restart = () => {
    setResult(null)
    setPaused(false)
    setRunId((r) => r + 1)
  }

  return (
    <div className={`match-screen ${isTouchDevice() ? 'is-touch' : ''}`}>
      <canvas ref={canvasRef} className="match-canvas" />
      {hud && <HUD hud={hud} config={config} />}
      {hud && !paused && !result && isTouchDevice() && (
        <TouchPad onPause={togglePause} />
      )}
      {paused && !result && (
        <PauseOverlay
          onResume={() => {
            engineRef.current?.setPaused(false)
            setPaused(false)
          }}
          onRestart={restart}
          onExit={onExit}
          onControls={() => setShowControls(true)}
        />
      )}
      {showControls && <ControlsHelp onClose={() => setShowControls(false)} />}
      {result && (
        <PostMatch
          result={result}
          summary={result.summary}
          objectives={config.objectives}
          onContinue={onExit}
          onReplay={restart}
          onExit={onExit}
        />
      )}
    </div>
  )
}

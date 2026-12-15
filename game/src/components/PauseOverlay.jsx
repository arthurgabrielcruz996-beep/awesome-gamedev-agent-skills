export default function PauseOverlay({ onResume, onRestart, onExit, onControls }) {
  return (
    <div className="overlay pause-overlay">
      <div className="panel pause-panel">
        <h2>Pausa</h2>
        <p className="panel-sub">Respira. O jogo espera por você.</p>
        <div className="pause-actions">
          <button className="btn primary wide" onClick={onResume}>Continuar</button>
          <button className="btn ghost wide" onClick={onControls}>Controles</button>
          <button className="btn ghost wide" onClick={onRestart}>Reiniciar partida</button>
          <button className="btn ghost wide danger" onClick={onExit}>Sair da partida</button>
        </div>
      </div>
    </div>
  )
}

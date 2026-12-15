import { useEffect, useRef } from 'react'
import { createAttract } from '../game/attract'

export default function AttractBackground() {
  const ref = useRef(null)
  useEffect(() => {
    const scene = createAttract(ref.current)
    return () => scene.dispose()
  }, [])
  return <canvas ref={ref} className="attract-canvas" aria-hidden="true" />
}

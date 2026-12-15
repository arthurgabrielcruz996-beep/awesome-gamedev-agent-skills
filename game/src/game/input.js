const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']

export function createInput(target = window) {
  const keys = new Set()
  const pressed = new Set()

  const onDown = (e) => {
    if (BLOCK.includes(e.code)) e.preventDefault()
    if (!keys.has(e.code)) pressed.add(e.code)
    keys.add(e.code)
  }
  const onUp = (e) => {
    keys.delete(e.code)
  }
  const onBlur = () => {
    keys.clear()
    pressed.clear()
  }

  target.addEventListener('keydown', onDown)
  target.addEventListener('keyup', onUp)
  target.addEventListener('blur', onBlur)

  return {
    isDown: (code) => keys.has(code),
    wasPressed: (code) => {
      if (pressed.has(code)) {
        pressed.delete(code)
        return true
      }
      return false
    },
    endFrame: () => pressed.clear(),
    // Virtual (touch) input: mirrors the keyboard state the engine already reads.
    set: (code, down) => {
      if (down) {
        if (!keys.has(code)) pressed.add(code)
        keys.add(code)
      } else {
        keys.delete(code)
      }
    },
    tap: (code) => pressed.add(code),
    releaseAll: () => {
      keys.clear()
      pressed.clear()
    },
    dispose: () => {
      target.removeEventListener('keydown', onDown)
      target.removeEventListener('keyup', onUp)
      target.removeEventListener('blur', onBlur)
    },
  }
}

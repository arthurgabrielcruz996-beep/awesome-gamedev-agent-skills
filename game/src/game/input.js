const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']

// Virtual (on-screen) keys, used by the touch controls on phones/tablets and in
// the Android build. They feed the exact same key codes as the keyboard, so the
// match logic does not need to know where a command came from.
const virtual = new Set()
const virtualPressed = new Set()

export function pressVirtual(code) {
  if (!virtual.has(code)) virtualPressed.add(code)
  virtual.add(code)
}

export function releaseVirtual(code) {
  virtual.delete(code)
}

export function tapVirtual(code) {
  virtualPressed.add(code)
}

export function clearVirtual() {
  virtual.clear()
  virtualPressed.clear()
}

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
    clearVirtual()
  }

  target.addEventListener('keydown', onDown)
  target.addEventListener('keyup', onUp)
  target.addEventListener('blur', onBlur)

  return {
    isDown: (code) => keys.has(code) || virtual.has(code),
    wasPressed: (code) => {
      if (pressed.delete(code)) return true
      if (virtualPressed.delete(code)) return true
      return false
    },
    endFrame: () => {
      pressed.clear()
      virtualPressed.clear()
    },
    dispose: () => {
      target.removeEventListener('keydown', onDown)
      target.removeEventListener('keyup', onUp)
      target.removeEventListener('blur', onBlur)
      clearVirtual()
    },
  }
}

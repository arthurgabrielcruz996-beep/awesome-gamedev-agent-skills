import * as THREE from 'three'
import { FIELD } from './constants'

function canvas2d(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function makeGrassTexture() {
  const [c, ctx] = canvas2d(1024, 1024)
  const stripes = 9
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2c7a35' : '#34873d'
    ctx.fillRect((i * 1024) / stripes, 0, 1024 / stripes + 1, 1024)
  }
  for (let i = 0; i < 30000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)'
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeLinesTexture() {
  const S = 2048 / FIELD.length
  const W = 2048
  const H = Math.round(FIELD.width * S)
  const [c, ctx] = canvas2d(W, H)
  const px = (x) => (x + FIELD.halfL) * S
  const py = (z) => (z + FIELD.halfW) * S
  ctx.clearRect(0, 0, W, H)
  ctx.strokeStyle = 'rgba(244,250,244,0.92)'
  ctx.fillStyle = 'rgba(244,250,244,0.92)'
  ctx.lineWidth = 0.12 * S
  ctx.lineCap = 'round'

  const line = (x1, z1, x2, z2) => {
    ctx.beginPath()
    ctx.moveTo(px(x1), py(z1))
    ctx.lineTo(px(x2), py(z2))
    ctx.stroke()
  }
  const rect = (x1, z1, x2, z2) => {
    ctx.beginPath()
    ctx.rect(px(x1), py(z1), (x2 - x1) * S, (z2 - z1) * S)
    ctx.stroke()
  }
  const circle = (x, z, r) => {
    ctx.beginPath()
    ctx.arc(px(x), py(z), r * S, 0, Math.PI * 2)
    ctx.stroke()
  }
  const spot = (x, z, r = 0.18) => {
    ctx.beginPath()
    ctx.arc(px(x), py(z), r * S, 0, Math.PI * 2)
    ctx.fill()
  }

  rect(-FIELD.halfL, -FIELD.halfW, FIELD.halfL, FIELD.halfW)
  line(0, -FIELD.halfW, 0, FIELD.halfW)
  circle(0, 0, FIELD.circleR)
  spot(0, 0)

  for (const sign of [-1, 1]) {
    rect(sign * FIELD.halfL, -FIELD.penaltyW / 2, sign * (FIELD.halfL - FIELD.penaltyDepth), FIELD.penaltyW / 2)
    rect(sign * FIELD.halfL, -FIELD.sixW / 2, sign * (FIELD.halfL - FIELD.sixDepth), FIELD.sixW / 2)
    const spotX = sign * (FIELD.halfL - 11)
    spot(spotX, 0)
    const start = sign < 0 ? -0.94 : Math.PI - 0.94
    const end = sign < 0 ? 0.94 : Math.PI + 0.94
    ctx.beginPath()
    ctx.arc(px(spotX), py(0), FIELD.circleR * S, start, end)
    ctx.stroke()
  }

  // arcos de canto
  const corners = [
    [-FIELD.halfL, -FIELD.halfW, 0, Math.PI / 2],
    [FIELD.halfL, -FIELD.halfW, Math.PI / 2, Math.PI],
    [FIELD.halfL, FIELD.halfW, Math.PI, Math.PI * 1.5],
    [-FIELD.halfL, FIELD.halfW, Math.PI * 1.5, Math.PI * 2],
  ]
  for (const [x, z, a0, a1] of corners) {
    ctx.beginPath()
    ctx.arc(px(x), py(z), 1 * S, a0, a1)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeCrowdTexture() {
  const [c, ctx] = canvas2d(1024, 512)
  ctx.fillStyle = '#0a1120'
  ctx.fillRect(0, 0, 1024, 512)
  const colors = ['#e8e8e8', '#c8102e', '#1e5aa8', '#f2c230', '#2f9e44', '#8e44ad', '#f07c22', '#ffffff', '#15161c', '#3fe0ff']
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0]
    ctx.globalAlpha = 0.3 + Math.random() * 0.7
    const s = 3 + Math.random() * 3
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, s, s)
  }
  ctx.globalAlpha = 0.22
  ctx.fillStyle = '#050a14'
  for (let y = 0; y < 512; y += 18) ctx.fillRect(0, y, 1024, 5)
  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

function makeAdTexture() {
  const [c, ctx] = canvas2d(1024, 128)
  const grad = ctx.createLinearGradient(0, 0, 1024, 0)
  grad.addColorStop(0, '#0a1424')
  grad.addColorStop(0.5, '#0f2138')
  grad.addColorStop(1, '#0a1424')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 128)
  ctx.fillStyle = '#c8ff3d'
  ctx.font = '900 64px system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('ULTRA FC 27', 40, 68)
  ctx.fillStyle = '#3fe0ff'
  ctx.font = '800 46px system-ui, sans-serif'
  ctx.fillText('GOLAÇO', 430, 68)
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 46px system-ui, sans-serif'
  ctx.fillText('ELITE', 700, 68)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(1.6, 1)
  return tex
}

function makeNetTexture() {
  const [c, ctx] = canvas2d(128, 128)
  ctx.clearRect(0, 0, 128, 128)
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = 1.1
  for (let i = 0; i <= 128; i += 9) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(7, 3)
  return tex
}

function addGoal(parent, goalX, sign, netTex) {
  const group = new THREE.Group()
  const postMat = new THREE.MeshStandardMaterial({ color: '#f7fbff', roughness: 0.35, metalness: 0.1 })
  const r = 0.07
  const postGeo = new THREE.CylinderGeometry(r, r, FIELD.goalH, 10)
  for (const zs of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, postMat)
    post.position.set(goalX, FIELD.goalH / 2, zs * FIELD.goalW / 2)
    post.castShadow = true
    group.add(post)
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, FIELD.goalW + r * 2, 10), postMat)
  bar.rotation.x = Math.PI / 2
  bar.position.set(goalX, FIELD.goalH, 0)
  bar.castShadow = true
  group.add(bar)

  const backX = goalX + sign * FIELD.goalDepth
  const backH = 1.5
  const backPostGeo = new THREE.CylinderGeometry(r * 0.8, r * 0.8, backH, 8)
  for (const zs of [-1, 1]) {
    const p = new THREE.Mesh(backPostGeo, postMat)
    p.position.set(backX, backH / 2, zs * FIELD.goalW / 2)
    group.add(p)
  }
  const backBar = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, FIELD.goalW, 8), postMat)
  backBar.rotation.x = Math.PI / 2
  backBar.position.set(backX, backH, 0)
  group.add(backBar)

  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const back = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.goalW, backH), netMat)
  back.rotation.y = sign * Math.PI / 2
  back.position.set(backX, backH / 2, 0)
  group.add(back)

  const top = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.goalW, FIELD.goalDepth), netMat)
  top.rotation.x = -Math.PI / 2
  top.position.set(goalX + sign * FIELD.goalDepth / 2, FIELD.goalH, 0)
  group.add(top)

  for (const zs of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.goalDepth, FIELD.goalH), netMat)
    side.rotation.y = Math.PI / 2
    side.position.set(goalX + sign * FIELD.goalDepth / 2, FIELD.goalH / 2, zs * FIELD.goalW / 2)
    group.add(side)
  }

  parent.add(group)
}

function addStand(parent, { x, z, rotY, width, crowdTex }) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = rotY
  const dark = new THREE.MeshStandardMaterial({ color: '#0b1424', roughness: 0.95 })
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 2.6, 16), dark)
  base.position.set(0, 1.3, -6)
  g.add(base)

  const crowd = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 13),
    new THREE.MeshBasicMaterial({ map: crowdTex })
  )
  crowd.position.set(0, 9.6, -10)
  crowd.rotation.x = -0.36
  g.add(crowd)

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 6, 0.6, 20), dark)
  roof.position.set(0, 17.6, -8)
  g.add(roof)

  const supMat = new THREE.MeshStandardMaterial({ color: '#1a2638', roughness: 0.6, metalness: 0.4 })
  const supGeo = new THREE.CylinderGeometry(0.28, 0.28, 17, 6)
  for (let i = -1; i <= 1; i++) {
    const s = new THREE.Mesh(supGeo, supMat)
    s.position.set(i * width * 0.4, 8.5, -1.6)
    g.add(s)
  }

  const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 2.6, 0.5), new THREE.MeshStandardMaterial({ color: '#101b2c', roughness: 0.9 }))
  wall.position.set(0, 1.3, 1.7)
  g.add(wall)

  parent.add(g)
}

export function buildStadium(scene) {
  const group = new THREE.Group()
  scene.add(group)

  scene.fog = new THREE.Fog('#070d18', 150, 340)

  const skyGeo = new THREE.SphereGeometry(320, 24, 16)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#04070f') },
      bottom: { value: new THREE.Color('#0d1a2f') },
    },
    vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vPos; void main(){ float h = clamp(normalize(vPos).y*0.5+0.5, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)), 1.0); }',
  })
  scene.add(new THREE.Mesh(skyGeo, skyMat))

  const starGeo = new THREE.BufferGeometry()
  const starPos = new Float32Array(700 * 3)
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2
    const y = 25 + Math.random() * 160
    const r = Math.sqrt(Math.max(0, 300 * 300 - y * y))
    starPos[i * 3] = Math.cos(a) * r
    starPos[i * 3 + 1] = y
    starPos[i * 3 + 2] = Math.sin(a) * r
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#cfe4ff', size: 1.4, transparent: true, opacity: 0.75, sizeAttenuation: true })
  )
  scene.add(stars)

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(FIELD.length + 24, FIELD.width + 22),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 })
  )
  grass.rotation.x = -Math.PI / 2
  grass.receiveShadow = true
  group.add(grass)

  const lines = new THREE.Mesh(
    new THREE.PlaneGeometry(FIELD.length, FIELD.width),
    new THREE.MeshBasicMaterial({ map: makeLinesTexture(), transparent: true, depthWrite: false })
  )
  lines.rotation.x = -Math.PI / 2
  lines.position.y = 0.02
  group.add(lines)

  const netTex = makeNetTexture()
  addGoal(group, -FIELD.halfL, -1, netTex)
  addGoal(group, FIELD.halfL, 1, netTex)

  const crowdTex = makeCrowdTexture()
  addStand(group, { x: 0, z: -(FIELD.halfW + 13), rotY: 0, width: FIELD.length + 26, crowdTex })
  addStand(group, { x: 0, z: FIELD.halfW + 13, rotY: Math.PI, width: FIELD.length + 26, crowdTex })
  addStand(group, { x: -(FIELD.halfL + 15), z: 0, rotY: Math.PI / 2, width: FIELD.width + 26, crowdTex })
  addStand(group, { x: FIELD.halfL + 15, z: 0, rotY: -Math.PI / 2, width: FIELD.width + 26, crowdTex })

  const adTex = makeAdTexture()
  const adMat = new THREE.MeshStandardMaterial({
    map: adTex,
    emissive: '#ffffff',
    emissiveMap: adTex,
    emissiveIntensity: 0.55,
    roughness: 0.6,
  })
  for (let i = 0; i < 10; i++) {
    const x = -45 + i * 10
    for (const zs of [-1, 1]) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.9), adMat)
      board.position.set(x, 0.5, zs * (FIELD.halfW + 1.6))
      board.rotation.y = zs > 0 ? Math.PI : 0
      group.add(board)
    }
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: '#1b2438', roughness: 0.5, metalness: 0.6 })
  const lampMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf4ff', emissiveIntensity: 3 })
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * (FIELD.halfL + 22)
      const tz = sz * (FIELD.halfW + 20)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 32, 8), poleMat)
      pole.position.set(tx, 16, tz)
      group.add(pole)
      const head = new THREE.Mesh(new THREE.BoxGeometry(7, 2.8, 0.6), lampMat)
      head.position.set(tx, 32.5, tz)
      head.lookAt(0, 0, 0)
      group.add(head)
      const spot = new THREE.SpotLight('#eaf4ff', 900, 230, 0.6, 0.5, 1.4)
      spot.position.set(tx, 33, tz)
      spot.target.position.set(0, 0, 0)
      scene.add(spot.target)
      scene.add(spot)
    }
  }

  const hemi = new THREE.HemisphereLight('#a9c8ff', '#14240f', 0.55)
  scene.add(hemi)
  scene.add(new THREE.AmbientLight('#8fb0e0', 0.18))

  const key = new THREE.DirectionalLight('#fff3dd', 2.1)
  key.position.set(38, 66, 26)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.left = -70
  key.shadow.camera.right = 70
  key.shadow.camera.top = 50
  key.shadow.camera.bottom = -50
  key.shadow.camera.near = 1
  key.shadow.camera.far = 180
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  scene.add(key)
  scene.add(key.target)

  const fill = new THREE.DirectionalLight('#9fc4ff', 0.45)
  fill.position.set(-40, 40, -30)
  scene.add(fill)

  return group
}

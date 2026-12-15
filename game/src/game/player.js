import * as THREE from 'three'

const SKINS = ['#f0c9a4', '#d9a377', '#a9714b', '#8a5a3b', '#6b4226', '#f4d5b5']

const GEO = {
  torso: new THREE.CapsuleGeometry(0.26, 0.46, 4, 10),
  head: new THREE.SphereGeometry(0.15, 12, 10),
  hair: new THREE.SphereGeometry(0.158, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
  shorts: new THREE.BoxGeometry(0.5, 0.3, 0.36),
  leg: new THREE.BoxGeometry(0.17, 0.6, 0.19).translate(0, -0.3, 0),
  arm: new THREE.BoxGeometry(0.12, 0.48, 0.14).translate(0, -0.24, 0),
  boot: new THREE.BoxGeometry(0.19, 0.12, 0.3),
}

const MAT_CACHE = new Map()

function mat(color, extra = {}) {
  const key = color + (extra.roughness ?? '') + (extra.emissive ?? '')
  if (!MAT_CACHE.has(key)) {
    MAT_CACHE.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        roughness: extra.roughness ?? 0.72,
        metalness: 0.04,
        emissive: extra.emissive ?? '#000000',
        emissiveIntensity: extra.emissiveIntensity ?? 0,
      })
    )
  }
  return MAT_CACHE.get(key)
}

function mesh(geo, material, cast = true) {
  const m = new THREE.Mesh(geo, material)
  m.castShadow = cast
  return m
}

export function createPlayerObject({ colors, isGK, index }) {
  const group = new THREE.Group()
  const jersey = isGK ? colors.gk : colors.primary
  const shortsColor = isGK ? '#1b1f2a' : colors.shorts || colors.secondary
  const socksColor = isGK ? colors.gk : colors.socks || colors.primary
  const skin = SKINS[index % SKINS.length]

  const shorts = mesh(GEO.shorts, mat(shortsColor))
  shorts.position.y = 0.72
  group.add(shorts)

  const torso = mesh(GEO.torso, mat(jersey))
  torso.position.y = 1.1
  group.add(torso)

  const head = mesh(GEO.head, mat(skin, { roughness: 0.9 }))
  head.position.y = 1.58
  group.add(head)

  const hair = mesh(GEO.hair, mat('#20140e', { roughness: 0.95 }))
  hair.position.y = 1.6
  hair.rotation.x = -0.12
  group.add(hair)

  const legL = mesh(GEO.leg, mat(socksColor))
  legL.position.set(-0.12, 0.62, 0)
  const bootL = mesh(GEO.boot, mat('#141821'))
  bootL.position.set(0, -0.6, 0.06)
  legL.add(bootL)
  group.add(legL)

  const legR = mesh(GEO.leg, mat(socksColor))
  legR.position.set(0.12, 0.62, 0)
  const bootR = mesh(GEO.boot, mat('#141821'))
  bootR.position.set(0, -0.6, 0.06)
  legR.add(bootR)
  group.add(legR)

  const armL = mesh(GEO.arm, mat(skin, { roughness: 0.9 }))
  armL.position.set(-0.37, 1.38, 0)
  armL.rotation.z = 0.14
  group.add(armL)

  const armR = mesh(GEO.arm, mat(skin, { roughness: 0.9 }))
  armR.position.set(0.37, 1.38, 0)
  armR.rotation.z = -0.14
  group.add(armR)

  return { group, legL, legR, armL, armR, torso, head }
}

export function animatePlayer(p, dt) {
  const speed = Math.hypot(p.vel.x, p.vel.z)
  const swingAmt = Math.min(speed / 6.5, 1.25)
  p.phase += dt * (4 + speed * 1.6)
  const swing = Math.sin(p.phase) * 0.95 * swingAmt
  p.legL.rotation.x = swing
  p.legR.rotation.x = -swing
  p.armL.rotation.x = -swing * 0.8
  p.armR.rotation.x = swing * 0.8

  const bob = Math.abs(Math.sin(p.phase)) * 0.035 * swingAmt
  const dive = p.diveAmt || 0
  p.group.position.set(p.pos.x, bob + dive * 0.45, p.pos.z)
  p.group.rotation.y = Math.atan2(p.facing.x, p.facing.z)
  p.group.rotation.z = -(p.diveSide || 1) * dive * 1.05
  if (p.isGK) {
    p.armL.rotation.z = 0.14 + dive * 0.9
    p.armR.rotation.z = -0.14 - dive * 0.9
  }
  p.diveAmt = Math.max(0, dive - dt * 1.6)
}

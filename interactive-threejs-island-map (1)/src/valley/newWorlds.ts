import { Model, TAU, bright, type Motion, type Paint } from './model'
import { Motes } from './lights'
import { cluster } from './props'

const ink = 0x351736

function head(p: Model, color: Paint, motion: Motion[], seed = 0, eye: Paint = ink) {
  const h = p.part(0, 0.62, 0)
  h.userData.scenery = true
  h.box(0, 0, 0, 0.99, 0.89, 0.84, color, 0.19)
  for (const s of [-1, 1]) {
    h.box(s * 0.34, 0.42, -0.05, 0.24, 0.24, 0.2, color, 0.08)
    h.orb(s * 0.212, 0.029, 0.42, 0.083, eye, 12).scale.set(0.93, 1.354, 0.51)
    h.orb(s * 0.212 - 0.021, 0.073, 0.455, 0.028, bright(0xffffff), 8)
    h.orb(s * 0.264, -0.118, 0.41, 0.071, 0xff7489, 8).scale.set(1.12, 0.63, 0.32)
  }
  h.orb(0, -0.089, 0.42, 0.154, 0xffefcb, 14).scale.set(1.055, 0.9, 0.33)
  h.orb(0, -0.055, 0.47, 0.048, ink, 9).scale.set(1.2, 0.75, 0.7)
  h.pipe([[-0.058, -0.117, 0.469], [0, -0.153, 0.47], [0.058, -0.117, 0.469]], 0.014, ink)
  h.pack()
  motion.push(t => {
    h.rotation.x = -0.17 + Math.sin(t * 2 + seed) * 0.05
    h.rotation.y = Math.sin(t * 0.94 + seed) * 0.148
    h.position.y = 0.615 + 0.027 * Math.cos(t * 3.4 + seed)
  })
  return h
}

function key(p: Model, color: Paint = 0xffc94d) {
  p.ring(0, 0, 0, 0.22, 0.06, color, 20)
  p.cyl(0.35, 0, 0, 0.05, 0.05, 0.55, color, 8).rotation.z = Math.PI / 2
  p.box(0.55, -0.12, 0, 0.08, 0.18, 0.08, color)
  p.box(0.42, -0.12, 0, 0.08, 0.14, 0.08, color)
  p.pack()
  return p
}

function palm(p: Model) {
  p.shade(0, 0, 1.8, 1.7)
  for (let j = 0; j < 6; j++) p.cyl(j * j * 0.006, 0.12 + j * 0.21, 0, 0.13 - j * 0.003, 0.11 - j * 0.004, 0.24, [0x692929, 0xd77926], 7).rotation.z = -j * 0.04
  for (let i = 0; i < 8; i++) {
    const leaf = p.part(0.24, 1.45, 0, 1, i * TAU / 8)
    leaf.rotation.order = 'YXZ'
    leaf.rotation.x = i % 2 ? -0.34 : 0.2
    leaf.ball(0, 0.1, 0.3, 0.38, [0x17774b, 0x78c32b], 1).scale.set(0.52, 0.26, 1)
    leaf.ball(0, -0.01, 0.68, 0.32, 0x28a949, 0).scale.set(0.48, 0.2, 1.25)
  }
  for (let i = 0; i < 3; i++) p.orb(0.18 + i * 0.14, 1.38 - (i % 2) * 0.09, 0.12, 0.13, 0x844221, 8)
}

export function madness(p: Model, motion: Motion[], motes: Motes) {
  const wall = 0x5b2d8f, dark = 0x2a1745
  p.shade(0, 0, 5.8, 4.6)
  const walls: [number, number, number, number, number][] = [
    [-1.9, 0.35, -1.25, 2.7, 0.55], [0.1, 0.35, -1.55, 2.2, 0.55], [2.0, 0.35, -1.2, 1.8, 0.55],
    [-2.3, 0.35, -0.25, 0.55, 2.1], [-0.8, 0.35, -0.35, 1.7, 0.55], [1.1, 0.35, -0.45, 1.9, 0.55],
    [-1.6, 0.35, 0.75, 2.2, 0.55], [0.9, 0.35, 0.85, 2.4, 0.55], [-2.4, 0.35, 1.65, 1.6, 0.55],
    [2.2, 0.35, 1.6, 1.5, 0.55],
  ]
  walls.forEach(([x, y, z, w, d]) => {
    p.box(x, y, z, w, 0.7, d, [dark, wall], 0.05)
    p.box(x, y + 0.39, z, w * 0.9, 0.08, d * 0.9, [0x8a3d1a, 0xff8a3d])
  })
  p.pipe([[-2.7, 0.02, -1.7], [-1.2, 0.02, -0.9], [0, 0.02, -1.5], [1.4, 0.02, -0.7], [2.7, 0.02, -1.3]], 0.05, bright(0xff6a00))
  p.pipe([[-2.5, 0.02, 1.5], [-0.8, 0.02, 0.9], [0.8, 0.02, 1.6], [2.5, 0.02, 1.0]], 0.045, bright(0xffb020))

  const portal = p.part(-1.95, 1.25, -1.35, 1.02, 0.2)
  portal.rotation.x = -0.15
  portal.ring(0, 0, 0, 1.0, 0.18, 0x3b1d5a, 36)
  portal.disc(0, 0, 0.02, 0.82, 0.08, bright(0xb14dff), 36)
  portal.ring(0, 0, 0.08, 0.62, 0.05, bright(0xffd1ff), 36)
  portal.glow(0, 0, 0.2, 2.6, 0xb14dff, 0.7)
  portal.pack()
  motion.push(t => { portal.rotation.z = Math.sin(t * 0.7) * 0.08 })

  const trap = p.part(1.95, 0, 1.15, 0.9, -0.2)
  trap.box(0, 0.08, 0, 1.1, 0.16, 1.1, 0x4a4a5a, 0.04)
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) trap.cyl(x * 0.3, 0.35, z * 0.3, 0.02, 0.09, 0.45, 0xd9d9e6, 6)
  trap.pack()
  const k = key(p.part(2.25, 0.55, 0.25, 0.8, 0.4))
  motion.push(t => { k.rotation.y = 0.4 + Math.sin(t * 1.4) * 0.2 })
  cluster(p.part(-2.45, 0, 0.8, 1.2, 0.3), 1)
  cluster(p.part(2.55, 0, -1.0, 0.9, -0.4), 2)

  const imp = p.part(-1.2, 0, 0.9, 0.62, 0.3)
  imp.box(0, 0.42, 0, 0.62, 0.55, 0.55, [0x6b2d8f, 0xb14dff], 0.12)
  for (const s of [-1, 1]) {
    imp.cyl(s * 0.18, 0.78, 0, 0.02, 0.12, 0.28, 0xffd166, 5)
    imp.orb(s * 0.14, 0.48, 0.29, 0.06, bright(0xffd166), 8)
  }
  imp.pack()
  motion.push(t => { imp.position.y = 0.04 * Math.sin(t * 3.1) })

  const eye = p.part(2.0, 1.35, -0.4, 0.8)
  eye.orb(0, 0, 0, 0.42, 0xfff4ff, 18)
  eye.orb(0, 0, 0.34, 0.18, 0x7b2d8f, 14)
  eye.orb(0, 0, 0.47, 0.08, 0x1a0b2e, 10)
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6
    eye.stick([Math.sin(a) * 0.3, Math.cos(a) * 0.3, -0.1], [Math.sin(a) * 0.55, Math.cos(a) * 0.55, -0.35], 0.035, 0x7b2d8f, 0.015, 5)
  }
  eye.pack()
  motion.push(t => { eye.position.y = 1.35 + Math.sin(t * 2.2) * 0.12; eye.rotation.y = Math.sin(t * 1.1) * 0.3 })

  const jester = p.part(0.1, 0, 1.05, 0.95, -0.1)
  head(jester, [0x7b2d8f, 0xff8ad8], motion, 5)
  for (const s of [-1, 1]) {
    const horn = jester.part(s * 0.28, 1.05, 0, 1, s * 0.45)
    horn.cyl(0, 0.22, 0, 0.02, 0.16, 0.55, s < 0 ? 0xff8ad8 : 0x7b2d8f, 8)
    horn.orb(0, 0.52, 0, 0.09, 0xffc94d, 8)
  }
  jester.ring(0, 0.42, 0.05, 0.48, 0.08, 0xffc94d, 20).rotation.x = Math.PI / 2
  jester.stick([0.55, 0.1, 0.2], [0.72, 1.15, 0.28], 0.035, 0x8a5a2b)
  jester.cyl(0.72, 1.22, 0.28, 0.02, 0.16, 0.28, bright(0xb14dff), 4).rotation.z = Math.PI / 4
  jester.glow(0.72, 1.22, 0.28, 0.9, 0xb14dff, 0.7)
  for (let i = 0; i < 18; i++) motes.add(Math.sin(i * 2.4) * 2.6, 0.2 + (i % 4) * 0.3, Math.cos(i * 2.4) * 1.8, 0xd9a7ff, 0.12 + (i % 3) * 0.05, 1.2)
}

export function secrets(p: Model, motion: Motion[], motes: Motes) {
  const sand = 0xe8c47a, stone = 0xb98a4a, dark = 0x5a3a22
  p.shade(0, 0, 5.6, 4.4)
  const gate = p.part(0, 0, -1.35, 1.05, 0)
  for (const s of [-1, 1]) {
    gate.cyl(s * 1.15, 0.85, 0, 0.28, 0.34, 1.7, [stone, sand], 10)
    gate.cyl(s * 1.15, 1.78, 0, 0.36, 0.36, 0.18, 0xffd166, 10)
    gate.box(s * 1.15, 0.12, 0.28, 0.62, 0.24, 0.62, stone, 0.04)
  }
  gate.box(0, 1.95, 0, 2.9, 0.34, 0.5, [stone, sand], 0.05)
  gate.box(0, 0.85, -0.05, 1.15, 1.7, 0.18, dark, 0.04)
  gate.box(0, 0.08, 0.45, 1.5, 0.16, 0.5, sand, 0.03)
  gate.box(0, 1.35, 0.08, 0.5, 0.28, 0.06, bright(0xffd166), 0.02)
  gate.pack()
  const pyramid = p.part(2.25, 0, -1.35, 0.95, -0.3)
  for (let i = 0; i < 6; i++) {
    const r = (7 - i) * 0.16
    pyramid.cyl(0, 0.1 + i * 0.2, 0, r - 0.12, r, 0.22, i % 2 ? 0xffc95e : 0xe8a83c, 4).rotation.y = Math.PI / 4
  }
  pyramid.cyl(0, 1.32, 0, 0, 0.22, 0.24, 0xffe08a, 4).rotation.y = Math.PI / 4
  pyramid.pack()
  palm(p.part(-2.35, 0, -0.95, 0.85, 0.4))
  palm(p.part(2.55, 0, 0.65, 0.65, -0.5))

  const tablet = p.part(-1.95, 0, 0.55, 0.85, 0.25)
  tablet.box(0, 0.55, 0, 0.85, 1.1, 0.18, [stone, sand], 0.04)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tablet.box(-0.22 + j * 0.22, 0.82 - i * 0.28, 0.11, 0.12, 0.12, 0.04, dark, 0.02)
  tablet.pack()
  const scarab = p.part(1.85, 0.25, 0.75, 0.85, -0.3)
  scarab.orb(0, 0, 0, 0.28, [0x0f766e, 0x2dd4bf], 14).scale.set(1, 0.72, 1.25)
  for (const s of [-1, 1]) {
    scarab.box(s * 0.28, 0.08, 0, 0.42, 0.06, 0.5, 0xffc94d, 0.04).rotation.z = s * 0.25
    for (let i = -1; i <= 1; i++) scarab.stick([s * 0.18, -0.05, i * 0.18], [s * 0.42, -0.22, i * 0.24], 0.025, 0x0f766e, 0.012, 4)
  }
  scarab.pack()
  const k = key(p.part(-0.9, 0.5, 1.35, 0.75, 0.5))
  motion.push(t => { k.rotation.y = 0.5 + Math.sin(t * 1.3) * 0.18 })
  const urn = p.part(2.25, 0, 1.35, 0.8, 0.2)
  urn.cyl(0, 0.32, 0, 0.28, 0.36, 0.64, [stone, sand], 12)
  urn.cyl(0, 0.68, 0, 0.24, 0.28, 0.12, 0xffd166, 12)
  urn.ring(0, 0.45, 0, 0.38, 0.04, 0xffd166, 16).rotation.x = Math.PI / 2
  urn.pack()

  const beetle = p.part(-2.35, 0, -0.25, 0.7, 0.5)
  beetle.orb(0, 0.22, 0, 0.3, [0x0f766e, 0x2dd4bf], 14).scale.set(1, 0.7, 1.25)
  beetle.orb(0, 0.32, 0.32, 0.14, 0x134e4a, 10)
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) beetle.stick([s * 0.18, 0.18, i * 0.18], [s * 0.42, 0.02, i * 0.24], 0.025, 0x134e4a, 0.012, 4)
  beetle.pack()
  motion.push(t => { beetle.position.y = 0.03 * Math.sin(t * 4) })

  const pup = p.part(1.55, 0, -0.35, 0.65, -0.4)
  pup.box(0, 0.38, 0, 0.55, 0.5, 0.55, [0x1f2937, 0x374151], 0.12)
  for (const s of [-1, 1]) {
    pup.box(s * 0.18, 0.72, 0, 0.12, 0.28, 0.08, 0x111827, 0.03).rotation.z = s * 0.25
    pup.orb(s * 0.13, 0.42, 0.29, 0.05, bright(0xffd166), 8)
  }
  pup.ring(0, 0.18, 0.05, 0.28, 0.05, 0xffc94d, 16).rotation.x = Math.PI / 2
  pup.pack()

  const sphinx = p.part(-0.85, 0, 1.05, 0.9, -0.08)
  sphinx.box(0, 0.32, 0, 1.55, 0.62, 0.85, [0xd9a441, 0xffe08a], 0.08)
  for (const s of [-1, 1]) sphinx.box(s * 0.52, 0.12, 0.48, 0.42, 0.24, 0.34, 0xe8c47a, 0.06)
  sphinx.pipe([[0.72, 0.45, -0.3], [0.95, 0.55, -0.65], [0.82, 0.85, -0.85]], 0.06, 0xd9a441)
  const sh = head(sphinx, [0xd9a441, 0xffe08a], motion, 6, bright(0x7dd3fc))
  for (let i = 0; i < 5; i++) {
    const a = -0.7 + i * 0.35
    sh.box(Math.sin(a) * 0.55, 0.28 + Math.cos(a) * 0.08, -0.08, 0.16, 0.72, 0.2, i % 2 ? 0x2563eb : 0xffd166, 0.03).rotation.z = -a * 0.5
  }
  sh.box(0, 0.58, 0.02, 0.24, 0.18, 0.1, 0xffc94d, 0.03)
  for (let i = 0; i < 14; i++) motes.add(Math.sin(i * 2.1) * 2.5, 0.15 + (i % 3) * 0.25, Math.cos(i * 2.1) * 1.7, 0xffd166, 0.11 + (i % 3) * 0.04, 1.1)
}

function gumdrop(p: Model, tint: [number, number]) {
  p.shade(0, 0, 2.0, 1.8)
  p.cyl(0, 0.3, 0, 0.46, 0.56, 0.6, tint, 16)
  p.orb(0, 0.53, 0, 0.47, tint[1]).scale.y = 0.82
  p.orb(-0.14, 0.76, 0.32, 0.08, bright(0xfff6f7), 8)
}

export function jellyHills(p: Model, motion: Motion[], motes: Motes) {
  p.shade(0, 0, 5.8, 4.6)
  gumdrop(p.part(-2.35, 0, -0.85, 1.05, 0.2), [0xff5f9e, 0xffb3d9])
  gumdrop(p.part(2.35, 0, -0.75, 0.9, -0.3), [0x7be0ff, 0xd8fbff])
  gumdrop(p.part(-2.0, 0, 0.95, 0.75, -0.2), [0xb84fd0, 0xe9b8ff])
  gumdrop(p.part(2.05, 0, 0.95, 0.8, 0.4), [0xffb020, 0xffe08a])
  const tree = p.part(-1.95, 0, -1.35, 1.0, 0.3)
  tree.cyl(0, 0.55, 0, 0.14, 0.22, 1.1, [0x8a4b2a, 0xff8fc7], 8)
  tree.ball(0, 1.45, 0, 0.72, [0xff5f9e, 0xffb3d9], 2)
  tree.ball(-0.45, 1.2, 0.2, 0.5, [0xff8fc7, 0xffd1ec], 1)
  tree.ball(0.48, 1.25, -0.1, 0.52, [0xff5f9e, 0xffc7e8], 1)
  tree.pack()
  const mound = p.part(1.95, 0, -1.35, 1.0, -0.2)
  mound.cyl(0, 0.28, 0, 0.55, 0.72, 0.56, [0xff5f9e, 0xffb3d9], 16)
  mound.orb(0, 0.52, 0, 0.56, 0xff8fc7).scale.y = 0.72
  mound.pack()
  cluster(p.part(-2.5, 0, 0.25, 1.0, 0.4), 2)
  cluster(p.part(2.5, 0, 0.25, 0.85, -0.3), 0)
  const cup = p.part(1.65, 0, 1.35, 0.85, 0.3)
  cup.cyl(0, 0.32, 0, 0.28, 0.34, 0.64, [0xffffff, 0xff8fc7], 14)
  cup.cyl(0, 0.66, 0, 0.3, 0.3, 0.06, 0xff5f9e, 14)
  cup.stick([0.08, 0.66, 0], [0.28, 1.05, 0], 0.035, 0xff5f9e)
  cup.orb(0.28, 1.08, 0, 0.09, 0xff5f9e, 8)
  cup.pack()
  for (const [x, z, c] of [[-1.35, 0.55, 0xff5f9e], [1.35, 0.55, 0x7be0ff], [-0.7, -1.55, 0xffb020], [0.75, -1.55, 0xb84fd0]]) {
    const l = p.part(x, 0, z, 0.8, x)
    l.cyl(0, 0.75, 0, 0.045, 0.045, 1.5, 0xfff6e6, 8)
    l.disc(0, 1.55, 0, 0.42, 0.16, c, 20)
    l.ring(0, 1.55, 0.02, 0.38, 0.06, 0xfff6e6, 20)
    l.pack()
  }

  const slime = p.part(-1.55, 0, 1.15, 0.65, 0.3)
  head(slime, [0x38bdf8, 0xbae6fd], motion, 7)
  slime.pack()
  const sprite = p.part(1.55, 0, 1.15, 0.55, -0.3)
  head(sprite, [0xb84fd0, 0xe9b8ff], motion, 8)
  sprite.pack()
  motion.push(t => { slime.position.y = 0.04 * Math.sin(t * 3.2); sprite.position.y = 0.05 * Math.sin(t * 3.8 + 1) })

  const king = p.part(0.05, 0, 1.0, 0.95, -0.05)
  head(king, [0xff6fb5, 0xffd1ec], motion, 9)
  king.cyl(0, 1.05, 0.05, 0.24, 0.22, 0.14, 0xffc94d, 12)
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5
    king.cyl(Math.sin(a) * 0.2, 1.19, Math.cos(a) * 0.2, 0.02, 0.08, 0.2, 0xffc94d, 4)
    king.orb(Math.sin(a) * 0.2, 1.31, Math.cos(a) * 0.2, 0.04, 0xff5f9e, 6)
  }
  king.stick([0.55, 0.1, 0.2], [0.72, 1.05, 0.28], 0.035, 0xfff6e6)
  king.disc(0.72, 1.18, 0.28, 0.24, 0.1, 0xff5f9e, 16)
  king.ring(0.72, 1.18, 0.32, 0.2, 0.035, 0xfff6e6, 16)
  king.glow(0.72, 1.18, 0.35, 0.8, 0xff8fc7, 0.6)
  for (let i = 0; i < 20; i++) motes.add(Math.sin(i * 2.2) * 2.6, 0.15 + (i % 4) * 0.22, Math.cos(i * 2.2) * 1.8, i % 2 ? 0xffd1ec : 0x7be0ff, 0.1 + (i % 3) * 0.04, 1.1)
}

export function lockedKingdom(p: Model, motion: Motion[], motes: Motes) {
  const stone = 0x8a94b8, dark = 0x2a3350, trim = 0xffb347
  p.shade(0, 0, 5.8, 4.6)
  const gate = p.part(0, 0, -1.25, 1.05, 0)
  gate.box(0, 0.95, 0, 3.1, 1.9, 0.55, [dark, stone], 0.06)
  for (let i = -3; i <= 3; i++) gate.box(i * 0.42, 2.02, 0, 0.24, 0.34, 0.58, stone, 0.03)
  gate.box(0, 0.75, 0.3, 1.05, 1.5, 0.16, 0x1f2937, 0.05)
  gate.disc(0, 1.5, 0.3, 0.52, 0.16, 0x1f2937, 20)
  for (const s of [-1, 1]) {
    gate.cyl(s * 1.55, 1.25, 0, 0.42, 0.5, 2.5, [dark, stone], 12)
    gate.cyl(s * 1.55, 2.75, 0, 0.05, 0.52, 0.8, [0x4c1d95, 0x8b5cf6], 12)
    gate.cyl(s * 1.55, 3.3, 0, 0.02, 0.02, 0.5, trim, 6)
    gate.cyl(s * 1.85, 3.42, 0, 0.02, 0.18, 0.34, 0x8b5cf6, 4).rotation.z = Math.PI / 2
  }
  gate.pack()
  for (const [x, z] of [[-1.15, -0.75], [1.15, -0.75], [-1.15, 0.65], [1.15, 0.65]]) {
    const torch = p.part(x, 0, z, 0.8, 0)
    torch.stick([0, 0, 0], [0, 0.85, 0], 0.045, 0x5a3a22)
    torch.orb(0, 0.98, 0, 0.16, bright(0xff9a1a), 10)
    torch.glow(0, 0.98, 0, 0.85, 0xff9a1a, 0.75)
    torch.pack()
  }
  const padlock = p.part(-2.05, 0.45, 0.75, 0.85, 0.3)
  padlock.box(0, 0, 0, 0.55, 0.5, 0.22, [0x4b5563, 0x9ca3af], 0.05)
  padlock.ring(0, 0.38, 0, 0.2, 0.05, 0xd1d5db, 16).rotation.x = Math.PI / 2
  padlock.box(0, -0.02, 0.13, 0.08, 0.18, 0.04, 0x111827, 0.02)
  padlock.pack()
  const k = key(p.part(2.05, 0.5, 0.75, 0.8, -0.3), 0xb45309)
  motion.push(t => { k.rotation.y = -0.3 + Math.sin(t * 1.2) * 0.18 })
  const chest = p.part(2.15, 0, -0.55, 0.9, -0.3)
  chest.box(0, 0.32, 0, 0.95, 0.64, 0.7, [0x7c4a21, 0xb45309], 0.05)
  chest.box(0, 0.72, 0, 0.95, 0.22, 0.7, [0x92400e, 0xf59e0b], 0.08)
  chest.box(0, 0.32, 0.36, 0.18, 0.28, 0.06, trim, 0.02)
  chest.box(0, 0.72, 0.36, 0.18, 0.14, 0.06, trim, 0.02)
  chest.pack()

  const bat = p.part(-1.95, 1.35, -0.55, 0.8, 0.4)
  bat.orb(0, 0, 0, 0.28, [0x4c1d95, 0x8b5cf6], 12)
  for (const s of [-1, 1]) {
    const wing = bat.part(s * 0.25, 0.05, 0, 1, 0)
    wing.box(s * 0.35, 0, 0, 0.7, 0.08, 0.35, 0x6d28d9, 0.03)
    wing.pack()
    motion.push(t => { wing.rotation.z = s * (0.25 + Math.sin(t * 6) * 0.35) })
  }
  bat.orb(-0.1, 0.08, 0.24, 0.05, bright(0xffd166), 8)
  bat.orb(0.1, 0.08, 0.24, 0.05, bright(0xffd166), 8)
  bat.pack()
  motion.push(t => { bat.position.y = 1.35 + Math.sin(t * 2.4) * 0.12 })

  const skull = p.part(1.95, 0, 0.15, 0.7, -0.4)
  skull.orb(0, 0.42, 0, 0.34, 0xf8fafc, 14).scale.set(1, 0.9, 1.05)
  skull.box(0, 0.18, 0.18, 0.42, 0.28, 0.28, 0xe2e8f0, 0.08)
  skull.orb(-0.13, 0.48, 0.3, 0.08, 0x111827, 10)
  skull.orb(0.13, 0.48, 0.3, 0.08, 0x111827, 10)
  skull.box(0, 0.72, 0, 0.62, 0.16, 0.62, 0x1f2937, 0.04).rotation.z = 0.12
  skull.pack()

  const knight = p.part(0.05, 0, 1.05, 0.95, -0.05)
  head(knight, [0xe8ecf5, 0xffffff], motion, 10, 0x111827)
  knight.box(0, 1.02, 0.02, 1.08, 0.28, 0.92, [0x9ca3af, 0xd1d5db], 0.08)
  knight.box(0, 0.62, 0.42, 0.78, 0.18, 0.08, 0x374151, 0.03)
  knight.stick([0.62, 0.1, 0.2], [0.85, 1.05, 0.3], 0.035, 0xd1d5db)
  knight.box(0.85, 1.12, 0.3, 0.08, 0.42, 0.18, 0xd1d5db, 0.02)
  knight.box(-0.62, 0.45, 0.25, 0.12, 0.62, 0.55, [0x4c1d95, 0x8b5cf6], 0.04)
  knight.box(-0.62, 0.45, 0.54, 0.08, 0.34, 0.04, 0xf8fafc, 0.02)
  for (let i = 0; i < 16; i++) motes.add(Math.sin(i * 2.3) * 2.6, 0.2 + (i % 4) * 0.25, Math.cos(i * 2.3) * 1.8, i % 2 ? 0xffb347 : 0x9db4ff, 0.11 + (i % 3) * 0.04, 1.2)
}

export function skySanctuary(p: Model, motion: Motion[], motes: Motes) {
  const gold = 0xffc94d, paleGold = 0xffe6a3, aqua = 0x55eaff, blue = 0x2785c4
  p.shade(0, 0, 5.8, 4.6)

  p.box(0, 0.12, -0.15, 2.75, 0.28, 2.52, [0x9b6b42, paleGold], 0.12)
  p.box(0, 0.31, -0.15, 2.36, 0.16, 2.14, [gold, paleGold], 0.08)
  p.box(0, 0.46, -0.22, 1.61, 0.16, 1.34, [0xffe08a, paleGold], 0.08)

  for (const x of [-0.73, 0.73]) for (const z of [-0.77, 0.48]) {
    p.box(x, 0.97, z, 0.24, 1.04, 0.24, [gold, paleGold], 0.045)
    p.box(x, 1.48, z, 0.34, 0.13, 0.34, aqua, 0.04)
    p.glow(x, 1.42, z, 0.66, aqua, 0.46)
  }
  p.box(0, 1.54, -0.15, 1.86, 0.18, 1.75, [gold, paleGold], 0.08)
  p.box(0, 1.66, -0.15, 1.18, 0.12, 1.12, [0xffefb0, paleGold], 0.08)
  p.box(0, 1.19, -0.29, 0.68, 0.94, 0.12, [0x34bfd7, 0x96f8ff], 0.055)
  p.box(0, 1.16, -0.18, 0.39, 0.62, 0.05, 0x2a7196, 0.035)
  p.glow(0, 1.22, -0.04, 1.35, aqua, 0.62)

  for (let i = 0; i < 6; i++) {
    const step = p.box(0, 0.12 + i * 0.13, 0.58 + i * 0.18, 1.15 - i * 0.1, 0.13, 0.22, i % 2 ? gold : paleGold, 0.035)
    step.rotation.x = -0.04
  }
  for (const side of [-1, 1]) {
    const waterfall = p.part(side * 1.13, -0.33, 0.1, 0.8, side * 0.11)
    waterfall.box(0, 0, 0, 0.18, 1.28, 0.12, [blue, aqua], 0.05)
    waterfall.glow(0, 0.02, 0.06, 0.64, aqua, 0.72)
    waterfall.pack()
    motion.push(t => { waterfall.position.y = -0.33 + Math.sin(t * 2.4 + side) * 0.055 })
  }

  const crystal = p.part(0, 2.15, -0.15, 0.72)
  crystal.cyl(0, 0, 0, 0.24, 0.42, 0.34, [0x55eaff, 0x9ef8ff], 6)
  crystal.cyl(0, 0.31, 0, 0.42, 0, 0.34, [0x2785c4, 0x55eaff], 6)
  crystal.glow(0, 0.1, 0, 1.45, aqua, 0.78)
  crystal.pack()
  motion.push(t => { crystal.rotation.y = t * 0.52; crystal.position.y = 2.15 + Math.sin(t * 1.8) * 0.09 })

  for (const [x, z] of [[-2.25, -0.85], [2.28, -0.78], [-2.0, 1.0], [2.02, 1.08]]) {
    const shard = p.part(x, 0.58, z, 0.48, x)
    shard.cyl(0, 0, 0, 0.13, 0.25, 0.22, [aqua, blue], 5)
    shard.cyl(0, 0.2, 0, 0.25, 0, 0.23, [blue, aqua], 5)
    shard.glow(0, 0.07, 0, 0.64, aqua, 0.42)
    shard.pack()
    motion.push(t => { shard.rotation.y = t * (x < 0 ? 0.35 : -0.35) })
  }

  for (let i = 0; i < 28; i++) {
    const a = i * 2.4
    motes.add(Math.sin(a) * 2.55, 0.18 + (i % 5) * 0.28, Math.cos(a) * 1.9,
      i % 3 ? aqua : paleGold, 0.09 + (i % 4) * 0.035, 1.3 + (i % 3) * 0.3)
  }
}

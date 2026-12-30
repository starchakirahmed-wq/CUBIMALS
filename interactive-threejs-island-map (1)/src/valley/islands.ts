import { Model, TAU, random, visibility, type Motion, type XYZ } from './model'
import { Motes, lights } from './lights'
import { terrain } from './terrain'
import { meadow } from './meadow'
import { desert } from './desert'
import { jelly } from './jelly'
import { space } from './space'
import { finale } from './finale'
import { madness, secrets, jellyHills, lockedKingdom, skySanctuary } from './newWorlds'

const build = [meadow, desert, jelly, space, finale, madness, secrets, jellyHills, lockedKingdom, skySanctuary]
const beacons: XYZ[] = [
  [1.105, 0, 1.574], [-0.345, 0, 1.594], [0.654, 0, 1.549], [0.544, 0, 1.568], [-0.632, 0, 1.439],
  [0.72, 0, 1.55], [-0.55, 0, 1.58], [0.62, 0, 1.55], [-0.68, 0, 1.5],
  [0.12, 0, 1.58],
]
const lanterns: XYZ[][] = [
  [[-2.386, 0, 1.324], [2.446, 0, 1.031], [0.018, 0, -1.826]],
  [[-2.556, 0, 0.793], [2.221, 0, 1.288], [-0.329, 0, -1.922]],
  [[-2.544, 0, 0.914], [2.487, 0, 0.957], [0, 0, -1.905]],
  [[-2.44, 0, 0.869], [2.336, 0, 1.066], [1.652, 0, -1.69]],
  [[-2.243, 0, 1.089], [2.375, 0, 1.008], [0, 0, -1.936]],
  [[-2.45, 0, 0.95], [2.45, 0, 0.95], [0, 0, -1.9]],
  [[-2.5, 0, 0.85], [2.45, 0, 1.0], [-0.2, 0, -1.9]],
  [[-2.5, 0, 0.9], [2.5, 0, 0.9], [0, 0, -1.9]],
  [[-2.45, 0, 0.95], [2.45, 0, 0.95], [0, 0, -1.9]],
  [[-2.45, 0, 0.95], [2.45, 0, 0.95], [0, 0, -1.9]],
]

function pier() {
  const p = new Model()
  p.userData.scenery = true
  for (const side of [-1, 1]) {
    const x = side * 0.402
    p.box(x * 0.748, -0.136, 1.234, 0.137, 0.166, 2.47, 0x6e3341, 0.024)
    for (const z of [0.168, 1.22, 2.272]) {
      p.cyl(x, -0.033, z, 0.083, 0.084, 0.653, [0x523146, 0xc87938], 8)
      p.cyl(x, 0.273, z, 0.097, 0.097, 0.106, 0xffc357, 8)
    }
    p.pipe([[x, 0.239, 0.168], [x, 0.137, 0.695], [x, 0.239, 1.22],
      [x, 0.132, 1.748], [x, 0.239, 2.272]], 0.022, 0xffd57d)
  }
  for (let i = 0; i < 8; i++) {
    p.box(0, -0.025, i * 0.31 + 0.155, 0.86, 0.112, 0.291, i % 2 ? 0xc47b40 : 0xe39551, 0.017)
  }
  return p.pack()
}

export function island(id: number) {
  const node = new Model()
  const motion: Motion[] = []
  const motes = new Motes()
  const rand = random(id * 386)
  terrain(node, id)
  build[id](node, motion, motes)
  const illuminate = lights(node, lanterns[id], beacons[id], motes)
  for (let i = 0; i < 27; i++) {
    const a = rand() * TAU, d = 0.608 + rand() * 0.51
    motes.add(Math.sin(a) * 3.424 * d, 0.049, Math.cos(a) * 2.521 * d,
      i % 3 ? 0xffd16d : 0xafffff, 0.084 + 0.211 * rand(), 0.717 + 2.026 * rand())
  }
  node.add(motes.build())
  node.pack()
  const landing = pier()
  node.add(landing)
  const activeGlow = node.glow(0, 0.74, -1.81, 10.9, 0xffab41, 0)
  const fade = visibility(node)
  let light = 0
  return {
    node,
    connect(dx: number, dz: number) {
      const length = Math.hypot(dx, dz)
      const edge = length / Math.hypot(dx / 3.216, dz / 2.335) - 0.115
      const gap = length - edge - 0.851
      landing.visible = gap > 0.265
      landing.position.set(edge * dx / length, -0.058, edge * dz / length)
      landing.rotation.y = Math.atan2(dx, dz)
      landing.scale.z = landing.visible ? gap / 2.48 : 0.001
    },
    tick(time: number, dt: number, selected: boolean, hovered: boolean, opacity: number) {
      if (!opacity && !node.visible) return
      const t = time + id * 4.317
      const level = selected ? 1 : hovered ? 0.41 : 0
      light += (level - light) * (1 - Math.exp(-6.9 * dt))
      activeGlow.material.opacity = 0.29 * light
      node.position.y = Math.sin(t * 0.96) * 0.068 + light * 0.106
      illuminate(t, light)
      motion.forEach(move => move(t))
      fade(opacity)
    },
  }
}
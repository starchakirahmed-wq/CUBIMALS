import { Facets, Model, TAU, bright, random, type XYZ } from './model'

const palette = [
  [0xb8ee51, 0x8cd93b, 0x41892a, 0x93583b, 0x583445, 0x343059],
  [0xffe995, 0xffc860, 0xe98a35, 0xbc6237, 0x793f42, 0x453156],
  [0xffb8df, 0xff84c6, 0xdb407f, 0xbe6096, 0x793b79, 0x4b3475],
  [0x9881e8, 0x62519c, 0x3c3375, 0x423678, 0x282758, 0x282450],
  [0xe4ffff, 0x8ceffc, 0x31aecf, 0x507fc5, 0x4a4d9c, 0x29225d],
  [0x4a2568, 0x7b3fa0, 0xff8a3d, 0x2a1b3d, 0x1f1430, 0x120b24],
  [0xffe9a8, 0xffc95e, 0xe89b3c, 0xb97a3a, 0x8a5a35, 0x4a2f2a],
  [0xffc7e8, 0xff8fc7, 0x7be0ff, 0xff5f9e, 0xb84fd0, 0x5b2a7a],
  [0x9fb4d8, 0x5f7fb8, 0xffb347, 0x3d4a6b, 0x2a3350, 0x141b33],
  [0xffe6a3, 0xffc84a, 0x43d9ec, 0x9b7ae8, 0x8c5a45, 0x29425d],
]

export function terrain(group: Model, id: number) {
  const rand = random(id + 102)
  const [center, edge, rim, soil, stone, bottom] = palette[id]
  const sides = 22
  const rock = new Facets()
  const edgePoints: XYZ[] = []

  for (let i = 0; i < sides; i++) {
    const a = i * TAU / sides
    const radius = 0.957 + rand() * 0.08
    const x = Math.sin(a), z = Math.cos(a)
    edgePoints.push([x * 3.31 * radius * (1 + Math.abs(z) * 0.11), 0, z * 2.41 * radius * (1 + Math.abs(x) * 0.12)])
  }
  function ring(size: number, y: number, roughness: number, variance: number) {
    return edgePoints.map(([x, , z]): XYZ => {
      const f = size + (rand() - 0.5) * roughness
      return [x * f, y + (rand() - 0.5) * variance, z * f]
    })
  }
  function band(low: XYZ[], high: XYZ[], tint: number, to: number, variation = 0.12) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const light = 1 + (rand() - 0.5) * variation
      rock.tri(low[i], low[j], high[i], tint, tint, to, light)
      rock.tri(low[j], high[j], high[i], tint, to, to, light + rand() * variation * 0.32)
    }
  }
  const top = ring(0.95, 0, 0, 0)
  const lip = ring(1.0, -0.105, 0, 0.03)
  const trim = ring(1.005, -0.3, 0.009, 0.07)
  const crease = ring(0.96, -0.41, 0.04, 0.105)
  const upper = ring(0.925, -0.86, 0.11, 0.34)
  const lower = ring(0.79, -1.49, 0.19, 0.53)
  const core = ring(0.42, -1.965, 0.24, 0.43)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    rock.tri([0, 0, 0], top[i], top[j], center, edge, edge, 0.985 + rand() * 0.03)
    rock.tri([0, -2.36, 0], core[j], core[i], bottom, bottom, bottom)
  }
  band(lip, top, edge, edge)
  band(trim, lip, rim, edge)
  band(crease, trim, rim, rim)
  band(upper, crease, soil, soil, 0.43)
  band(lower, upper, stone, soil, 0.57)
  band(core, lower, bottom, stone, 0.58)
  group.shape(rock.geometry(), null)

  edgePoints.forEach(([x, , z], i) => {
    if (id === 4 && z > 0 && Math.abs(x) < 1.18) return
    const size = 0.21 + rand() * 0.31
    const angle = Math.atan2(x, z)
    const chip = group.ball(x * 0.83, -1.06 - rand() * 0.44, z * 0.85, size, [bottom, soil], 0)
    chip.scale.set(0.68 + rand(), 1.28 + rand(), 1)
    chip.rotation.set(0.1, angle, rand() * 0.4 - 0.2)
    if (id === 2) {
      group.orb(x * 0.985, -0.26, z * 0.985, 0.185, [0xf16797, edge], 9).scale.y = 1 + rand() * 1.95
    }
    if (id === 3 || id === 4) {
      const col = id === 3 ? (i % 2 ? 0x884de9 : 0x5644a5) : (i % 2 ? 0x79eafa : 0xb483ff)
      group.cyl(x * 0.92, -0.6, z * 0.92, size * 0.54, 0, 0.63 + rand() * 0.86, [bottom, col], 5)
    }
    if (id === 0 && i % 4 !== 0) {
      const n = Math.floor(rand() * 4)
      for (let j = 0; j < n; j++) {
        const f = 0.995 - j * 0.018
        group.ball(x * f, -0.34 - j * 0.174, z * f, 0.19 - 0.027 * j, [0x267635, 0x81d439], 0)
      }
    }
    if (i % 3 === 0) {
      const pos: XYZ = [x * 1.046, -0.83 - rand() * 1.66, z * 1.08]
      const debris = group.box(...pos, size * 0.63, size * 0.8, size * 0.62, [stone, soil], 0.045)
      debris.rotation.set(rand(), angle, rand())
      group.ball(x * 1.13, pos[1] + 0.15, z * 1.14, 0.075, soil, 0)
    }
  })

  for (let i = 0; i < 54; i++) {
    const a = i * 2.4
    const f = Math.sqrt(rand())
    const x = 3 * f * Math.sin(a), z = 2.19 * f * Math.cos(a)
    const r = 0.04 + rand() * 0.108
    const dot = group.cyl(x, 0.004, z, r, r, 0.008, i % 5 ? edge : center, 6)
    dot.scale.z = 0.6
    dot.rotation.y = rand() * 1.6
  }
  if (id === 3) {
    for (const s of [0.87, 0.9]) group.pipe(top.map(([x, , z]) => [x * s, 0.014, z * s]), 0.016, bright(0x66ccff), true)
  }
}
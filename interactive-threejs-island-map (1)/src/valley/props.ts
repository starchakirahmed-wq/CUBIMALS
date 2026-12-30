import { Facets, Model, TAU, bright, type Paint, type XYZ } from './model'

export function tree(p: Model) {
  p.shade(0, 0, 2.35, 2.26)
  p.cyl(0, 0.51, 0, 0.121, 0.216, 1.11, [0x713239, 0xae5b29], 8)
  for (const s of [-1, 1]) p.stick([0, 0.55, 0], [s * 0.44, 1.16, -0.12], 0.084, 0x854222, 0.066)
  p.ball(0, 1.44, 0, 0.74, [0x18944d, 0xacee34], 2).scale.y = 1.17
  p.ball(-0.49, 1.23, 0.112, 0.51, [0x148552, 0x79d623])
  p.ball(0.5, 1.32, 0, 0.52, [0x39962f, 0xb8e332])
  p.ball(0.21, 1.145, 0.416, 0.41, [0x169955, 0xb3e629])
  p.ball(-0.219, 1.703, 0.44, 0.381, [0x5db51a, 0xbbe73e])
  p.ball(0.385, 1.642, 0.326, 0.464, [0x208334, 0xa1e137])
  p.ball(-0.286, 1.248, 0.482, 0.35, [0x059748, 0x8fd91c])
  for (const [x, y, z] of [[0.488, 1.52, 0.47], [-0.57, 1.166, 0.586], [0.182, 1.06, 0.798]]) {
    p.ball(x, y, z, 0.098, [0xe32516, 0xff793b])
  }
}

export function pine(p: Model) {
  p.shade(0, 0, 1.8, 1.75)
  p.cyl(0, 0.32, 0, 0.1, 0.126, 0.64, 0xa6572d, 6)
  for (let i = 0; i < 3; i++) {
    p.cyl(0, 0.773 + i * 0.37, 0, 0.03, 0.62 - i * 0.104, 0.94,
      i === 2 ? [0x1ba455, 0xade846] : [0x107658, 0x77e329], 8)
  }
}

export function plant(p: Model, color: Paint = [0x3b9f1f, 0xd9f83a]) {
  for (let i = -1; i <= 1; i++) {
    const leaf = p.ball(i * 0.136, i === 0 ? 0.226 : 0.149, i === 0 ? -0.09 : 0, 0.1, color, 0)
    leaf.scale.set(0.93, 2.68, 0.73)
    leaf.rotation.z = i * -0.91
  }
}

export function flower(p: Model, color: number) {
  p.stick([0, 0, 0], [0, 0.269, 0], 0.026, 0x51a820)
  const f = p.part(0, 0.26, 0)
  f.rotation.x = -0.88
  for (let i = 0; i < 5; i++) {
    const a = TAU / 5 * i
    f.orb(Math.cos(a) * 0.116, Math.sin(a) * 0.116, 0, 0.092, color, 6).scale.z = 0.52
  }
  f.orb(0, 0, 0.056, 0.091, 0xffa51b, 8)
}

export function gear(p: Model, teeth = 12, gold = true) {
  p.userData.scenery = true
  const body = gold ? 0xffad29 : 0x647088
  const trim = gold ? 0xffdb5d : 0xbbc0be
  p.ring(0, 0, 0, 0.724, 0.174, body)
  p.ring(0, 0, 0.124, 0.758, 0.052, trim)
  for (let i = 0; i < teeth; i++) {
    const a = i * TAU / teeth
    p.box(Math.sin(a) * 0.904, Math.cos(a) * 0.904, 0, 2.37 / teeth, 0.25, 0.23, body, 0.029).rotation.z = -a
  }
  for (let i = 0; i < 3; i++) p.box(0, 0, 0, 0.14, 1.39, 0.162, body, 0.019).rotation.z = i * TAU / 6
  p.disc(0, 0, 0, 0.262, 0.265, trim, 8)
  p.disc(0, 0, 0.15, 0.126, 0.102, 0x6e3954, 8)
  p.pack()
  return p
}

export function crate(p: Model) {
  p.shade(0, 0, 2.14, 2.07)
  p.box(0, 0.5, 0, 0.97, 0.97, 0.97, [0x893b21, 0xe18935], 0.04)
  const trim = 0xffaa58
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) {
      p.box(s * 0.431, 0.5, u * 0.43, 0.124, 1, 0.143, trim)
      p.box(0, 0.5 + s * 0.42, u * 0.433, 1, 0.13, 0.14, trim)
      p.box(u * 0.435, 0.5 + s * 0.42, 0, 0.14, 0.13, 1, trim)
    }
    p.box(0, 0.5, 0.46 * s, 1.121, 0.112, 0.1, trim).rotation.z = Math.PI / 4
  }
}

const gems = [
  [0x195be7, 0x21eaff, 0xddffff], [0x6323bb, 0xac70ff, 0xffc6ff],
  [0x7423d7, 0xff5cf1, 0xffedff], [0x17349e, 0x55acff, 0xecfeff],
]

export function crystal(p: Model, color: number, width = 0.22) {
  const [base, middle, tip] = gems[color]
  const mesh = new Facets()
  const point = (i: number, y: number, radius: number): XYZ => {
    const a = i * TAU / 5
    return [Math.cos(a) * radius, y, Math.sin(a) * radius]
  }
  for (let i = 0; i < 5; i++) {
    const a = point(i, 0, width * 0.76), b = point(i + 1, 0, width * 0.76)
    const c = point(i, 0.72, width), d = point(i + 1, 0.72, width)
    mesh.tri(a, c, b, base, middle, base)
    mesh.tri(c, d, b, middle, middle, base, 1.25)
    mesh.tri(c, [0, 1.03, 0], d, middle, tip, middle)
    if (i === 0 || i === 1) {
      p.stick(c, [0, 1.03, 0], 0.009, bright(tip), 0.004, 4)
      p.stick(a, c, 0.001, bright(middle), 0.009, 4)
    }
  }
  p.shape(mesh.geometry(), null)
}

export function cluster(p: Model, c: number) {
  p.shade(0, 0, 1.36, 1.24)
  crystal(p.part(), c)
  const l = p.part(-0.12, 0, 0.07, 0.68)
  l.rotation.z = 0.42
  crystal(l, (c + 1) % 4)
  const r = p.part(0.13, -0.05, 0.115, 0.63)
  r.rotation.z = -0.54
  crystal(r, (c + 3) % 4)
  p.glow(0, 0.48, 0.1, 1.26, gems[c][1], 0.45)
}
import { Model, TAU, bright, type Motion } from './model'

const fur: [number, number][] = [
  [0x70ad18, 0xd5ff45], [0xea7332, 0xffcf6e], [0xf44a96, 0xffb1df],
  [0x555be1, 0xb4bbff], [0x6de8ef, 0xf4ffff],
]

export function cubimal(base: Model, type: number, motion: Motion[]) {
  const face = base.part(0, 0.62, 0)
  face.userData.scenery = true
  const [dark] = fur[type]
  const pink = 0xff7489, cream = 0xffefcb, ink = 0x351736
  const ear = type === 2 ? 0.65 : 0.29
  const helmet = type === 3
  face.box(0, 0, 0, 0.99, 0.89, 0.84, fur[type], 0.19)
  if (helmet) {
    face.box(0, 0.025, -0.012, 1.14, 1.06, 0.93, [0x778bd3, 0xffffff], 0.24)
    face.box(0, 0, 0.29, 1.04, 0.845, 0.46, 0x282957, 0.206)
    face.box(0, -0.01, 0.285, 0.95, 0.774, 0.51, [0x6d43cf, 0x71d0ff], 0.24)
    face.stick([0.41, 0.32, 0], [0.6, 0.83, 0], 0.032, 0x5d5b92)
    face.orb(0.6, 0.83, 0, 0.105, bright(0x84fffc))
  }
  const f = helmet ? 0.54 : 0.42
  for (const s of [-1, 1]) {
    base.box(0.27 * s, 0.124, 0.14, 0.26, 0.25, 0.33, helmet ? 0xc5cbe8 : dark, 0.08)
    face.orb(s * 0.472, -0.236, 0.07, 0.126, helmet ? 0xf2efff : dark, 8).scale.y = 1.29
    if (helmet) {
      face.cyl(0.56 * s, 0.015, 0, 0.193, 0.193, 0.165, 0x61cbff).rotation.z = Math.PI / 2
    } else if (type === 1) {
      const side = face.part(s * 0.407, -0.018, 0.14)
      side.rotation.z = 0.13 * s
      for (let i = 0; i < 6; i++) side.box(0, i * 0.153 - 0.385, 0, 0.265, 0.158, 0.5, i % 2 ? 0x168598 : 0xffbe2a, 0.02)
      face.cyl(0.35 * s, 0.515, 0, 0.024, 0.256, 0.408, fur[type], 4).rotation.z = -0.24 * s
      face.cyl(0.35 * s, 0.485, 0.092, 0.012, 0.142, 0.24, pink, 4).rotation.z = -0.24 * s
    } else {
      const e = face.part(s * 0.338, 0.388 + ear * 0.32, -0.06)
      e.rotation.z = -s * (type === 2 ? 0.2 : 0.28)
      e.box(0, 0, 0, 0.275, ear, 0.218, fur[type], 0.097)
      e.box(0, 0, 0.09, 0.157, ear - 0.122, 0.074, type === 2 ? pink : cream, 0.06)
    }
    face.orb(s * 0.212, 0.029, f - 0.002, 0.083, ink, 12).scale.set(0.93, 1.354, 0.51)
    face.orb(s * 0.212 - 0.021, 0.073, f + 0.035, 0.028, bright(0xffffff), 8)
    face.orb(s * 0.212 + 0.018, -0.011, f + 0.038, 0.013, bright(0xffe6c1), 6)
    face.orb(s * 0.264, -0.118, f - 0.01, 0.071, pink, 8).scale.set(1.12, 0.63, 0.32)
  }
  face.orb(0, -0.089, f, 0.154, cream, 14).scale.set(1.055, 0.9, 0.33)
  face.orb(0, -0.055, f + 0.05, 0.048, ink, 9).scale.set(1.2, 0.75, 0.7)
  face.pipe([[-0.058, -0.117, f + 0.049], [0, -0.153, f + 0.05], [0.058, -0.117, f + 0.049]], 0.014, ink)
  if (type === 0) {
    face.stick([0, 0.4, 0], [0.023, 0.65, 0], 0.049, 0x478426)
    for (const s of [-1, 1]) {
      const leaf = face.orb(0.138 * s, 0.679 + 0.046 * s, 0, 0.205, [0x519600, 0xbce312], 10)
      leaf.scale.set(1.02, 0.46, 0.68)
      leaf.rotation.z = s * 0.64
    }
  } else if (type === 1) {
    face.box(0, 0.33, 0.225, 0.977, 0.148, 0.38, 0xffbe26, 0.054)
    face.box(0, 0.33, 0.416, 0.127, 0.127, 0.05, 0x0ab3bc, 0.02).rotation.z = Math.PI / 4
  } else if (type === 4) {
    const crown = face.part(0, 0.48, 0.1)
    crown.cyl(0, 0, 0, 0.222, 0.206, 0.118, 0xffae25, 14)
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(TAU * i / 6), z = Math.cos(TAU * i / 6)
      crown.cyl(x * 0.189, 0.09, z * 0.189, 0.018, 0.117, 0.232, [0xffa115, 0xffed69], 4)
      crown.orb(x * 0.189, 0.224, z * 0.189, 0.038, 0xffd950, 6)
    }
    crown.orb(0, 0, 0.229, 0.052, 0xff2664, 8)
  }
  base.shade(0, 0, 1.8, 1.59)
  face.pack()
  motion.push(t => {
    face.rotation.x = -0.17 + Math.sin(t * 2 + type) * 0.05
    face.rotation.y = Math.sin(t * 0.94 + type) * 0.148
    face.position.y = 0.615 + 0.027 * Math.cos(t * 3.4 + type)
  })
}
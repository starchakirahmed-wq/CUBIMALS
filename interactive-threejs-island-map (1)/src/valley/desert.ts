import { Model, TAU, bright, random, type Motion } from './model'
import { crate, gear, plant } from './props'
import { cubimal } from './cubimal'

function palm(p: Model) {
  p.shade(0, 0, 1.84, 1.79)
  for (let j = 0; j < 7; j++) {
    p.cyl(j * j * 0.006, 0.123 + j * 0.213, 0, 0.138 - j * 0.003, 0.111 - j * 0.004, 0.245,
      [0x692929, 0xd77926], 7).rotation.z = -j * 0.039
  }
  for (let i = 0; i < 9; i++) {
    const leaf = p.part(0.246, 1.536, 0, 1, i * TAU / 9)
    leaf.rotation.order = 'YXZ'
    leaf.rotation.x = i % 2 ? -0.339 : 0.206
    const col = i % 2 ? 0x78c32b : 0x28a949
    leaf.ball(0, 0.12, 0.301, 0.4, [0x17774b, col], 1).scale.set(0.528, 0.265, 1)
    const tip = leaf.ball(0, -0.013, 0.703, 0.338, col, 0)
    tip.scale.set(0.494, 0.214, 1.3)
    tip.rotation.x = 0.667
  }
  for (let i = 0; i < 3; i++) p.orb(0.191 + i * 0.144, 1.486 - (i % 2) * 0.097, 0.132, 0.137, 0x844221, 8)
}

function pyramid(p: Model) {
  p.shade(0, 0, 4.305, 4.21)
  for (let i = 0; i < 8; i++) {
    const radius = (9 - i) * 0.18
    const golden = i % 3 ? 0xffc643 : 0xffd373
    p.cyl(0, 0.12 + i * 0.231, 0, radius - 0.139, radius + 0.005, 0.246, [0xea8c2c, golden], 4).rotation.y = Math.PI / 4
  }
  p.cyl(0, 1.965, 0, 0, 0.252, 0.284, 0xffe32d, 4).rotation.y = Math.PI / 4
  p.box(0, 0.292, 1.064, 0.54, 0.59, 0.25, 0xf6a333)
  p.box(0, 0.214, 1.201, 0.286, 0.43, 0.058, 0x743835)
  p.box(0, 0.558, 1.18, 0.63, 0.101, 0.128, 0xffdd74)
}

function mill(p: Model, motion: Motion[]) {
  const trim = 0x364361, gold = 0xe27c31
  p.shade(0, 0, 3.9, 3.25)
  p.box(0, 0.656, 0, 2.002, 1.312, 1.272, [0x3d455a, 0x7895a5], 0.065)
  p.box(0, 1.346, 0, 2.126, 0.15, 1.384, trim, 0.036)
  p.box(0, 0.147, 0, 2.08, 0.274, 1.33, trim, 0.036)
  p.box(0, 1.442, 0, 2.08, 0.073, 1.344, 0xdea147, 0.018)
  for (const s of [-1, 1]) {
    p.box(0.879 * s, 0.8, 0.65, 0.107, 1.061, 0.086, trim)
    for (let i = 0; i < 4; i++) {
      p.box(1.001 * s, 0.821, 0.384 - i * 0.26, 0.032, 0.367, 0.158, bright(0xffab42))
    }
  }
  for (let i = 0; i < 3; i++) {
    p.box(-0.126 + i * 0.337, 0.873, 0.646, 0.276, 0.584, 0.086, trim)
    for (let j = 0; j < 2; j++) p.box(-0.126 + i * 0.337, 0.754 + j * 0.237, 0.693, 0.174, 0.173, 0.039, bright(0xffc54a))
  }
  const cog = gear(p.part(-0.625, 0.759, 0.716, 0.502), 10)
  motion.push(t => { cog.rotation.z = t * -0.22 })
  p.pipe([[-0.115, 1.54, -0.1], [-0.115, 1.637, 0.523], [-0.115, 1.53, 0.779], [-0.115, 0.458, 0.793],
    [0.128, 0.283, 0.8], [0.74, 0.283, 0.8], [0.89, 0.224, 0.94], [0.91, -0.03, 0.942]], 0.1, gold)
  for (const x of [0.207, 0.494]) p.cyl(x, 0.283, 0.802, 0.137, 0.137, 0.078, 0xfab53e, 8).rotation.z = Math.PI / 2
  for (const [x, z, h] of [[-0.493, -0.073, 1.163], [0.292, -0.173, 1.764]]) {
    const stack = p.part(x, 1.382, z)
    stack.cyl(0, h / 2, 0, 0.226, 0.33, h, [0xc33c1c, 0xff592a])
    for (let i = 0; i < 3; i++) {
      const radius = 0.312 - i * 0.035
      stack.cyl(0, h * (0.189 + i * 0.332), 0, radius, radius + 0.023, h * 0.155, 0xffefcf)
    }
    stack.cyl(0, h, 0, 0.277, 0.269, 0.15, trim)
    stack.cyl(0, h + 0.073, 0, 0.176, 0.176, 0.019, 0x372637)
    stack.ring(0, h + 0.072, 0, 0.23, 0.039, 0xffc37b, 14).rotation.x = Math.PI / 2
    stack.cyl(0, 0.16, 0, 0.328, 0.381, 0.313, trim)
    for (let i = 0; i < 3; i++) {
      const puff = stack.part()
      puff.ball(0, 0, 0, 1, [0x93849a, 0xffe4bc], 1)
      puff.ball(-0.654, 0.12, 0.291, 0.667, [0x93849a, 0xffe4bc], 1)
      puff.ball(0.366, -0.22, 0.334, 0.792, [0x93849a, 0xffe4bc], 1)
      puff.pack()
      motion.push(t => {
        const cycle = (t * 0.286 + i / 3 + h) % 1
        puff.position.set(-0.666 * cycle ** 2, h + 0.13 + cycle * 0.918, 0)
        puff.scale.setScalar(Math.sin(cycle * Math.PI) * 0.167 + 0.031)
      })
    }
  }
  p.cyl(-1.013, 0.507, 0.017, 0.364, 0.364, 0.96, [0x5a6071, 0x96bed3])
  p.orb(-1.013, 0.954, 0.017, 0.366, 0x9ab2c0, 12).scale.y = 0.651
  for (let i = 0; i < 2; i++) p.cyl(-1.013, 0.215 + i * 0.611, 0.017, 0.394, 0.394, 0.095, gold)
}

export function desert(p: Model, motion: Motion[]) {
  mill(p.part(-1.356, 0, -0.51, 0.964, 0.235), motion)
  pyramid(p.part(1.224, 0, -0.672, 1.09, -0.404))
  pyramid(p.part(2.321, 0, 0.25, 0.537, -0.216))
  palm(p.part(0.392, 0, 0.54, 0.733, 2.968))
  palm(p.part(2.456, 0, -0.886, 0.794, 1.202))
  crate(p.part(-1.805, 0, 1.163, 0.535, 0.163))
  crate(p.part(-1.226, 0, 1.236, 0.54, -0.12))
  crate(p.part(-1.521, 0.536, 1.174, 0.45, 0.43))
  const wheel = gear(p.part(-0.691, 0.448, 0.673, 0.381), 9, false)
  motion.push(t => { wheel.rotation.z = 0.5 * t })
  const rand = random(753)
  for (let i = 0; i < 26; i++) {
    const a = TAU * rand(), r = 0.726 + rand() * 0.24
    const x = Math.sin(a) * r * 3.142, z = Math.cos(a) * r * 2.205
    if (i % 4 === 0) plant(p.part(x, 0, z, 0.8, a), [0x5a8d20, 0x97ce2a])
    else p.ball(x, 0.031, z, 0.062 + rand() * 0.098, [0xc47934, 0xffb75a], 0)
  }
  cubimal(p.part(1.136, 0, 1.288, 0.859, -0.325), 1, motion)
}
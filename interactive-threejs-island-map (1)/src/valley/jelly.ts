import { Model, TAU, bright, random, type Motion, type XYZ } from './model'
import { gear } from './props'
import { cubimal } from './cubimal'

function candyClock(p: Model, motion: Motion[]) {
  const gold = 0xffc241, orange = 0xd46816, ink = 0x582143, cream = 0xfff5cd
  p.shade(0, 0, 3.875, 3.28)
  p.cyl(0, 0.323, 0, 1.041, 1.18, 0.646, [0xc9297a, 0xfd6f89], 16)
  p.cyl(0, 0.608, 0, 1.12, 1.12, 0.14, gold, 20)
  const dial = p.part(0, 1.748, -0.072)
  dial.rotation.x = -0.195
  dial.disc(0, 0, 0, 1.155, 0.72, 0xd86518, 40)
  dial.ring(0, 0, -0.264, 1.114, 0.117, gold, 40)
  dial.ring(0, 0, 0.222, 1.099, 0.148, gold, 40)
  dial.ring(0, 0, 0.364, 1.045, 0.104, 0xffdc48, 40)
  dial.disc(0, 0, 0.336, 1, 0.105, ink, 40)
  dial.disc(0, 0, 0.392, 0.935, 0.058, cream, 40)
  dial.ring(0, 0, 0.437, 0.629, 0.019, 0xffcc7d, 32)
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12
    dial.box(Math.sin(a) * 0.787, Math.cos(a) * 0.787, 0.44, i % 3 ? 0.074 : 0.115,
      i % 3 ? 0.164 : 0.262, 0.064, ink, 0.021).rotation.z = -a
  }
  const long = dial.part(0, 0, 0.485)
  long.box(0, 0.272, 0, 0.072, 0.858, 0.078, 0x392139, 0.034)
  long.pack()
  const short = dial.part(0, 0, 0.551)
  short.box(0, 0.18, 0, 0.096, 0.641, 0.065, ink, 0.027)
  short.pack()
  motion.push(t => {
    long.rotation.z = -(0.99 + t * 0.087)
    short.rotation.z = 1.045 - t * 0.00725
  })
  dial.disc(0, 0, 0.585, 0.129, 0.079, orange)
  dial.orb(0, 0, 0.638, 0.07, gold)
  dial.cyl(0, 1.34, 0, 0.084, 0.107, 0.39, gold)
  dial.box(0, 1.539, 0, 0.323, 0.11, 0.16, ink, 0.041)
  for (const s of [-1, 1]) {
    const bell = dial.part(s * 0.803, 1.038)
    bell.rotation.z = -0.548 * s
    bell.cyl(0, 0, 0, 0.12, 0.179, 0.444, orange)
    bell.orb(0, 0.113, 0, 0.483, [0x9f125d, 0xff4f78]).scale.y = 0.712
    bell.cyl(0, 0.041, 0, 0.493, 0.509, 0.154, [0xc3175e, 0xfb336c])
    bell.ring(0, 0.011, 0, 0.503, 0.045, gold).rotation.x = Math.PI / 2
    bell.orb(0, 0.485, 0, 0.114, gold)
  }
}

function lollipop(p: Model, color: number) {
  p.cyl(0, 0.869, 0, 0.052, 0.052, 1.74, 0xffedbe)
  p.disc(0, 1.804, 0, 0.51, 0.19, color)
  p.ring(0, 1.804, 0, 0.478, 0.08, color)
  const swirl: XYZ[] = []
  for (let i = 0; i < 48; i++) {
    const a = 0.315 * i
    const r = i * 0.01
    swirl.push([Math.sin(a) * r, 1.804 + Math.cos(a) * r, 0.079])
  }
  p.pipe(swirl, 0.06, 0xfff6e6, false, 50)
}

function gumdrop(p: Model, tint: [number, number]) {
  p.shade(0, 0, 2.086, 1.84)
  p.cyl(0, 0.311, 0, 0.474, 0.57, 0.612, tint, 16)
  p.orb(0, 0.546, 0, 0.484, tint[1]).scale.y = 0.826
  p.orb(-0.146, 0.789, 0.335, 0.083, bright(0xfff6f7), 8).scale.set(0.72, 1, 0.516)
  p.orb(-0.256, 0.69, 0.366, 0.031, bright(0xfff7ff), 6)
}

export function jelly(p: Model, motion: Motion[]) {
  candyClock(p.part(0.122, 0, -0.721, 1.047, -0.105), motion)
  const a = gear(p.part(1.517, 1.123, -0.083, 0.814), 12)
  const b = gear(p.part(0.807, 0.523, 0.542, 0.49), 9)
  const c = gear(p.part(-1.196, 0.56, 0.444, 0.482), 10)
  motion.push(t => {
    a.rotation.z = 0.24 * t
    b.rotation.z = -0.38 * t
    c.rotation.z = -0.47 * t
  })
  const l = p.part(-1.697, 0, -0.528, 1.058, 0.239)
  l.rotation.z = 0.285
  lollipop(l, 0xff427a)
  const r = p.part(2.134, 0, -0.726, 0.884, -0.218)
  r.rotation.z = -0.255
  lollipop(r, 0x35cfdd)
  gumdrop(p.part(-2.604, 0, -0.156, 0.824), [0x7443ee, 0xb284ff])
  gumdrop(p.part(-1.939, 0, 0.09, 1.071), [0xff2268, 0xff80ad])
  gumdrop(p.part(-2.049, 0, 0.913, 0.79), [0x0599e1, 0x32f9ea])
  gumdrop(p.part(-1.576, 0, 1.413, 0.577), [0xff8b12, 0xffe47a])
  gumdrop(p.part(2.335, 0, 0.205, 1.016), [0xdc267d, 0xff78a6])
  gumdrop(p.part(1.675, 0, 0.892, 0.776), [0x7a2ed5, 0xd28fff])
  gumdrop(p.part(2.031, 0, 1.204, 0.536), [0xffb135, 0xffff81])
  gumdrop(p.part(-1.089, 0, -1.457, 1.451), [0x8f4bea, 0xc994f6])

  const rand = random(994)
  const candy = [0xffecb4, 0x86efe7, 0xff4a73, 0xffc734]
  for (let i = 0; i < 35; i++) {
    const a = rand() * TAU, f = 0.7 + rand() * 0.26
    const x = Math.sin(a) * f * 3.142, z = Math.cos(a) * f * 2.272
    if (i % 4 === 0) p.orb(x, 0.08, z, 0.106 + 0.067 * rand(), candy[(i / 4) % 4], 9)
    else p.box(x, 0.032, z, 0.131, 0.066, 0.064, candy[i % 4], 0.026).rotation.y = rand() * 4.32
  }
  cubimal(p.part(-0.492, 0, 1.063, 0.938, 0.252), 2, motion)
}
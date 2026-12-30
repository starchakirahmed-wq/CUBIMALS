import * as THREE from 'three'
import { Model, TAU, bright, random, type Motion } from './model'
import { Motes } from './lights'
import { cluster, crystal } from './props'
import { cubimal } from './cubimal'

const stone = 0xfff8ed, trim = 0xe9ab47

function cavern(p: Model) {
  p.rotation.x = 0.249
  const mouth = new THREE.Shape()
  mouth.moveTo(-0.862, 0)
  mouth.lineTo(-0.857, 0.546)
  mouth.lineTo(-0.547, 1.007)
  mouth.lineTo(0.013, 1.155)
  mouth.lineTo(0.589, 0.978)
  mouth.lineTo(0.876, 0.541)
  mouth.lineTo(0.89, 0)
  mouth.closePath()
  p.shape(new THREE.ShapeGeometry(mouth), [0x403ad1, 0x110d43])
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * i / 8
    const x = 0.865 * Math.cos(a), y = 0.32 + 0.791 * Math.sin(a)
    const block = p.ball(x, y, 0.03, 0.207, [0x394686, 0x74beef], 0)
    block.scale.set(1.175, 1.41, 1.066)
    block.rotation.z = a
    if (i % 2 === 1 || i === 4) {
      const shard = p.part(x, y - 0.095, 0.101, 0.184 + (i % 3) * 0.081)
      shard.rotation.z = Math.PI
      crystal(shard, 0, 0.29)
    }
  }
  p.ball(0, 0, 0.05, 0.969, [0x263961, 0x5283de], 1).scale.set(1.091, 0.196, 0.284)
  cluster(p.part(-0.456, 0.073, 0.178, 0.591), 1)
  cluster(p.part(0.512, 0.073, 0.178, 0.681), 0)
  p.glow(0.131, 0.267, 0.106, 1.44, 0x263bff, 0.74)
}

function spire(p: Model, h: number, r: number, purple: boolean, withFlag = false) {
  const tint = purple ? 0x9f44d3 : 0x216aea
  p.shade(0, 0, 4 * r, 4 * r)
  p.cyl(0, h / 2, 0, r, r * 1.111, h, [0x949bdc, stone], 12)
  p.cyl(0, 0.136, 0, r * 1.24, r * 1.25, 0.271, 0x7d80c3, 12)
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6
    const w = p.part(Math.sin(a) * r, h - 0.382, Math.cos(a) * r, 1, a)
    w.box(0, 0, 0, r * 0.375, 0.278, 0.073, 0x5c3f96, 0.03)
    w.box(0, 0, 0.021, r * 0.222, 0.25, 0.058, bright(0xffcb60))
    w.disc(0, 0.118, 0.026, r * 0.118, 0.071, bright(0xffbd4d), 8)
  }
  p.cyl(0, h - 0.116, 0, r * 1.17, r * 1.06, 0.136, trim)
  p.cyl(0, h, 0, r * 1.197, r * 1.16, 0.132, stone)
  p.cyl(0, h + 0.094, 0, r * 1.372, r * 1.341, 0.09, 0xffbf31)
  const roof = r * 2.627
  p.cyl(0, h + 0.17 + roof * 0.13, 0, r * 0.815, r * 1.444, roof * 0.335, [0x4321a7, tint], 12)
  p.cyl(0, h + 0.134 + roof * 0.638, 0, r * 0.053, r * 0.986, roof * 0.78, [tint, purple ? 0xff82ee : 0x84f6ff], 12)
  p.ring(0, h + 0.143 + roof * 0.276, 0, r * 0.94, 0.024, trim, 12).rotation.x = Math.PI / 2
  const top = h + roof + 0.182
  p.orb(0, top, 0, 0.09, 0xffcd26, 10)
  if (withFlag) {
    p.cyl(0, top + 0.183, 0, 0.018, 0.023, 0.416, trim, 6)
    p.cyl(0.239, top + 0.24, 0.004, 0.011, 0.137, 0.489, 0xff296a, 4).rotation.z = -Math.PI / 2
  }
}

function castle(p: Model) {
  p.shade(0, 0, 4.88, 3.65)
  p.box(0, 0.887, 0, 2.185, 1.786, 1.34, [0xb4b8dc, stone], 0.078)
  p.box(0, 0.153, 0, 2.19, 0.321, 1.451, 0x8d84c0, 0.038)
  p.box(0, 1.652, 0, 2.219, 0.079, 1.402, trim, 0.024)
  p.box(0, 1.773, 0, 2.245, 0.124, 1.433, stone, 0.018)
  for (let i = -3; i <= 3; i++) {
    for (const s of [-1, 1]) p.box(i * 0.299, 1.894, 0.661 * s, 0.169, 0.224, 0.145, stone, 0.022)
  }
  p.box(0, 0.512, 0.701, 0.781, 0.666, 0.227, 0xffba43)
  p.disc(0, 0.824, 0.701, 0.388, 0.227, 0xffbe42)
  p.box(0, 0.493, 0.757, 0.59, 0.681, 0.15, 0x4f3282)
  p.disc(0, 0.809, 0.757, 0.295, 0.15, 0x4f3282)
  p.box(0, 0.592, 0.811, 0.046, 0.862, 0.057, 0xb171bd)
  for (const s of [-1, 1]) {
    p.orb(0.092 * s, 0.614, 0.843, 0.039, 0xffc443, 7)
    spire(p.part(0.944 * s, 0, 0.615), 1.61, 0.34, true)
    spire(p.part(0.812 * s, 0, -0.56), 2.235, 0.308, false, true)
  }
  spire(p.part(0, 0, -0.084), 2.725, 0.426, false)
  for (let i = 0; i < 3; i++) p.box(0, 0.069 + 0.083 * i, 1.156 - 0.142 * i, 1.123 - 0.123 * i, 0.116, 0.26, 0xffecda, 0.017)
  p.box(0, 1.415, 0.721, 0.219, 0.219, 0.135, trim, 0.02).rotation.z = Math.PI / 4
  p.box(0, 1.415, 0.784, 0.144, 0.144, 0.088, bright(0x98ffff), 0.02).rotation.z = Math.PI / 4
  p.glow(0, 1.415, 0.88, 0.847, 0x54f7ff, 0.726)
}

export function finale(p: Model, motion: Motion[], motes: Motes) {
  castle(p.part(0.136, 0, -0.754, 0.947, -0.156))
  cavern(p.part(0.022, -1.473, 2.186))
  for (const [x, z, s, yaw, c] of [[-1.924, -0.693, 2.181, -0.364, 0], [-2.482, 0.197, 1.424, 0.714, 1],
    [-1.622, 0.49, 1.152, -0.572, 2], [1.894, -0.903, 1.725, 0.351, 1], [2.454, 0.148, 1.642, -0.716, 0],
    [1.667, 0.587, 0.917, -0.551, 3], [1.726, 1.394, 0.891, 0.572, 2], [-1.691, 1.383, 0.671, 0, 0]]) {
    cluster(p.part(x, 0, z, s, yaw), c)
    motes.add(x, s, z, 0xe8feff, 0.553)
  }
  const shard = p.part(-2.277, 0.24, -0.218, 2.532)
  shard.rotation.z = 0.219
  crystal(shard, 3, 0.159)
  const star = p.part(0.139, 4.037, -0.742)
  const outline = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10, r = i % 2 ? 0.123 : 0.271
    if (!i) outline.moveTo(0, r)
    else outline.lineTo(Math.sin(a) * r, Math.cos(a) * r)
  }
  outline.closePath()
  star.shape(new THREE.ExtrudeGeometry(outline, {
    depth: 0.074, bevelThickness: 0.044, bevelSize: 0.026, bevelSegments: 1,
  }), [0xff8e11, 0xfff88e])
  star.glow(0, 0, 0.06, 1.589, 0xffc139, 0.926)
  star.pack()
  motion.push(t => {
    star.rotation.y = Math.sin(t * 1.81) * 0.56
    star.position.y = 4.046 + 0.069 * Math.sin(t * 2.12)
  })
  const rand = random(300)
  for (let i = 0; i < 23; i++) {
    const a = i * TAU / 23
    const x = Math.sin(a) * 2.969, z = Math.cos(a) * 2.02, s = 0.13 + 0.226 * rand()
    p.ball(x, 0.066, z, s, [0x93cbff, 0xf3ffff], 0).scale.y = 0.58
    motes.add(x, 0.2, z, i % 2 ? 0x8dc7ff : 0xffbeff, rand() * 0.27 + 0.161, 1.25 + rand() * 1.57)
  }
  cubimal(p.part(0.656, 0, 1.07, 0.963, -0.182), 4, motion)
}
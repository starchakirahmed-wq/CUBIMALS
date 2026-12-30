import * as THREE from 'three'
import { Model, TAU, bright, type Motion } from './model'
import { cubimal } from './cubimal'

function mainsail(p: Model) {
  const sail = new THREE.PlaneGeometry(1.258, 1.052, 12, 12)
  const v = sail.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i), y = v.getY(i)
    const billow = Math.max(0, 0.526 ** 2 - y ** 2)
    v.setXYZ(i, x * (1 - 0.143 * y) + billow * 0.186, y - 0.066 * x ** 2, billow * 0.533)
  }
  sail.computeVertexNormals()
  const sheet = new THREE.Mesh(sail, new THREE.MeshPhongMaterial({ color: 0xfff3ce, side: THREE.DoubleSide }))
  sheet.castShadow = true
  p.add(sheet)
  for (const s of [-1, 1]) {
    const spar = 0.729 - s * 0.061
    p.stick([-spar, 0.53 * s, -0.01], [spar, 0.53 * s, -0.01], 0.043, 0x81382b)
    p.orb(-spar, 0.53 * s, -0.01, 0.058, 0xffb52d, 8)
    p.orb(spar, 0.53 * s, -0.01, 0.058, 0xffb52d, 8)
  }
  const emblem = new THREE.Shape()
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8
    const r = i % 2 ? 0.139 : 0.376
    if (i === 0) emblem.moveTo(0, r)
    else emblem.lineTo(Math.sin(a) * r, Math.cos(a) * r)
  }
  emblem.closePath()
  p.shape(new THREE.ShapeGeometry(emblem), 0xff8220, 0.062, 0, 0.157)
  p.ring(0.062, 0, 0.156, 0.227, 0.018, 0xffb615, 24)
  p.disc(0.062, 0, 0.172, 0.065, 0.014, 0xffe269, 8)
}

export function boat() {
  const node = new Model()
  const hull = node.part()
  const motions: Motion[] = []
  const wood = 0xb44a1f, pale = 0xffca64, trim = 0x602640
  hull.shade(0, 0, 3.083, 1.932, 0.088)
  hull.box(0, 0.122, 0, 1.677, 0.317, 0.912, [0x582746, 0x953726], 0.062)
  hull.box(0, 0.317, 0, 2.071, 0.313, 1.039, [0x9b351c, 0xee8424], 0.061)
  hull.box(0, 0.181, 0, 1.887, 0.056, 1.049, 0xff9e2d, 0.023)
  hull.box(0, 0.473, 0, 2.146, 0.09, 1.103, pale, 0.031)
  for (let i = -2; i <= 2; i++) hull.box(0, 0.528, i * 0.173, 1.76, 0.071, 0.168, i % 2 ? 0xb9551f : 0xc75d22, 0.011)
  for (const s of [-1, 1]) {
    hull.box(0.994 * s, 0.489, 0, 0.334, 0.27, 1.087, wood, 0.038)
    hull.box(0.994 * s, 0.619, 0, 0.389, 0.07, 1.129, pale, 0.019)
    hull.box(0, 0.511, 0.476 * s, 1.738, 0.068, 0.089, trim, 0.02)
    for (let i = -1; i <= 1; i++) {
      hull.disc(i * 0.478, 0.327, 0.521 * s, 0.095, 0.029, trim, 12)
      hull.disc(i * 0.478, 0.327, 0.54 * s, 0.058, 0.037, bright(0xffdd72), 12)
    }
    for (const x of [-1.022, 1.022]) {
      hull.box(x, 0.418, 0.483 * s, 0.136, 0.361, 0.158, 0x713035, 0.019)
      hull.disc(x, 0.377, 0.563 * s, 0.038, 0.028, pale, 7)
      hull.box(0.788 * x, 0.615, 0.476 * s, 0.092, 0.19, 0.102, 0x7d3323, 0.012)
      hull.cyl(0.788 * x, 0.728, 0.476 * s, 0.069, 0.065, 0.065, pale, 8)
    }
    hull.stick([-0.796, 0.684, s * 0.49], [0.804, 0.684, s * 0.49], 0.025, 0xefa949)
    hull.stick([0.124, 1.926, -0.196], [s * 1.024, 0.61, -0.407], 0.019, 0x8b5431)
  }
  const mast = hull.part(0.133, 0, -0.171)
  mast.cyl(0, 1.474, 0, 0.048, 0.066, 2.043, 0x9d4623, 8)
  mast.orb(0, 2.501, 0, 0.079, 0xffb72f, 9)
  const flag = mast.part(-0.017, 2.27, 0)
  flag.cyl(-0.39, 0, 0, 0.025, 0.177, 0.764, 0xff3527, 4).rotation.z = Math.PI / 2
  flag.pack()
  const sail = mast.part(0, 1.483, 0.109, 1, -0.191)
  mainsail(sail)
  sail.pack()
  hull.cyl(0.979, 0.796, 0.345, 0.027, 0.053, 0.359, trim)
  hull.box(0.979, 0.953, 0.345, 0.142, 0.205, 0.145, bright(0xffe78f), 0.018)
  hull.cyl(0.979, 1.115, 0.345, 0.048, 0.148, 0.126, wood, 4)
  hull.glow(0.979, 0.948, 0.419, 0.913, 0xffb128, 0.931)
  cubimal(hull.part(-0.601, 0.501, 0.232, 0.484, 0.301), 0, motions)
  hull.pack()
  const wake = node.part(0, 0.062, 0)
  for (let i = 0; i < 2; i++) {
    const ring = wake.ring(0, i * 0.007, 0, 1, 0.019 - i * 0.008, bright(0xb1ffff), 44)
    ring.rotation.x = Math.PI / 2
    ring.scale.set(1.198 + i * 0.147, 0.598 + i * 0.112, 1)
  }
  wake.pack()
  return {
    node,
    animate(t: number, heading: number) {
      node.rotation.y = heading
      hull.position.y = 0.05 + Math.sin(t * 2.558) * 0.041
      hull.rotation.x = Math.sin(t * 1.48) * 0.054
      hull.rotation.z = 0.028 * Math.cos(t * 2.469)
      flag.rotation.y = Math.sin(t * 4.215) * 0.263
      flag.rotation.z = Math.sin(t * 4.798) * 0.118
      sail.rotation.y = -0.205 - 0.074 * Math.sin(t * 1.34)
      wake.scale.setScalar(1.04 + Math.sin(t * 2.3) * 0.054)
      motions.forEach(fn => fn(t))
    },
  }
}
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const TAU = Math.PI * 2
export type XYZ = [number, number, number]
export type Paint = number | [number, number] | { unlit: number }
export const bright = (unlit: number) => ({ unlit })
export type Motion = (time: number) => void

export function random(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
}

function softTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let i = 0; i <= 16; i++) {
    grad.addColorStop(i / 16, `rgba(255,255,255,${(1 - i / 16) ** 2})`)
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

const clay = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 27, specular: 0x2b2840,
})
const luminous = new THREE.MeshBasicMaterial({ vertexColors: true })
const soft = softTexture()
const shadow = new THREE.MeshBasicMaterial({
  color: 0x210821, transparent: true, opacity: 0.82, map: soft, depthWrite: false,
})
const up = new THREE.Vector3(0, 1, 0)

function paintVertices(geo: THREE.BufferGeometry, paint: Paint) {
  const position = geo.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  if (Array.isArray(paint)) {
    const a = new THREE.Color(paint[0]), b = new THREE.Color(paint[1])
    const c = new THREE.Color()
    geo.computeBoundingBox()
    const { min, max } = geo.boundingBox!
    for (let i = 0; i < position.count; i++) {
      const t = (position.getY(i) - min.y) / (max.y - min.y || 1)
      c.copy(a).lerp(b, t).toArray(colors, i * 3)
    }
  } else {
    const c = new THREE.Color(typeof paint === 'number' ? paint : paint.unlit)
    for (let i = 0; i < position.count; i++) c.toArray(colors, i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

// A local coordinate system for sculpting small props. Pack static parts together
// once, so even a world with hundreds of colored pieces needs only a few draws.
export class Model extends THREE.Group {
  part(x = 0, y = 0, z = 0, scale = 1, yaw = 0) {
    const part = new Model()
    part.position.set(x, y, z)
    part.scale.setScalar(scale)
    part.rotation.y = yaw
    this.add(part)
    return part
  }

  shape(geo: THREE.BufferGeometry, paint: Paint | null, x = 0, y = 0, z = 0) {
    const unlit = paint && typeof paint === 'object' && 'unlit' in paint
    const mesh = new THREE.Mesh(geo, unlit ? luminous : clay)
    mesh.position.set(x, y, z)
    mesh.userData.batch = true
    if (paint !== null) paintVertices(geo, paint)
    this.add(mesh)
    return mesh
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Paint, radius = 0) {
    return this.shape(radius ? new RoundedBoxGeometry(w, h, d, radius > 0.13 ? 2 : 1, radius)
      : new THREE.BoxGeometry(w, h, d), color, x, y, z)
  }

  ball(x: number, y: number, z: number, radius: number, color: Paint, detail = 1) {
    return this.shape(new THREE.IcosahedronGeometry(radius, detail), color, x, y, z)
  }

  orb(x: number, y: number, z: number, radius: number, color: Paint, segments = 16) {
    return this.shape(new THREE.SphereGeometry(radius, segments, Math.ceil(segments * 0.7)), color, x, y, z)
  }

  cyl(x: number, y: number, z: number, rTop: number, rBase: number, h: number, color: Paint, segments = 12) {
    return this.shape(new THREE.CylinderGeometry(rTop, rBase, h, segments), color, x, y, z)
  }

  disc(x: number, y: number, z: number, r: number, depth: number, color: Paint, segments = 24) {
    const disc = this.cyl(x, y, z, r, r, depth, color, segments)
    disc.rotation.x = Math.PI / 2
    return disc
  }

  ring(x: number, y: number, z: number, r: number, tube: number, color: Paint, segments = 28) {
    return this.shape(new THREE.TorusGeometry(r, tube, 6, segments), color, x, y, z)
  }

  stick(a: XYZ, b: XYZ, r: number, color: Paint, endR = r, segments = 8) {
    const v = new THREE.Vector3(...a), w = new THREE.Vector3(...b)
    const center = v.clone().lerp(w, 0.5)
    const stick = this.cyl(center.x, center.y, center.z, endR, r, v.distanceTo(w), color, segments)
    stick.quaternion.setFromUnitVectors(up, w.sub(v).normalize())
    return stick
  }

  pipe(points: XYZ[], radius: number, color: Paint, closed = false, steps = 0) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed)
    return this.shape(new THREE.TubeGeometry(curve, steps || points.length * 3, radius, 7, closed), color)
  }

  glow(x: number, y: number, z: number, size: number, color: number, opacity = 0.6) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      color, map: soft, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
    }))
    sprite.scale.setScalar(size)
    sprite.position.set(x, y, z)
    this.add(sprite)
    return sprite
  }

  shade(x: number, z: number, w: number, d: number, y = 0.012) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadow)
    mesh.position.set(x, y, z)
    mesh.rotation.x = -Math.PI / 2
    mesh.userData.batch = true
    this.add(mesh)
  }

  pack() {
    this.updateWorldMatrix(true, true)
    const inverse = this.matrixWorld.clone().invert()
    const matrix = new THREE.Matrix4()
    const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()
    const parts: THREE.Object3D[] = []
    this.traverse(obj => {
      if (!obj.userData.batch || !(obj instanceof THREE.Mesh)) return
      parts.push(obj)
      const g: THREE.BufferGeometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry
      if (obj.material !== shadow) g.deleteAttribute('uv')
      g.applyMatrix4(matrix.multiplyMatrices(inverse, obj.matrixWorld))
      if (!batches.has(obj.material)) batches.set(obj.material, [])
      batches.get(obj.material)!.push(g)
    })
    parts.forEach(p => p.removeFromParent())
    batches.forEach((geos, material) => {
      const geometry = mergeGeometries(geos)
      const mesh = new THREE.Mesh(geometry, material.clone())
      mesh.castShadow = mesh.receiveShadow = material === clay
      this.add(mesh)
    })
    return this
  }
}

// Materials are local to each diorama: the other islands can fade out without
// dimming the destination, its lit windows, or the river between them.
export function visibility(root: THREE.Group) {
  const materials = new Map<THREE.Material, { alpha: number, transparent: boolean }>()
  root.traverse(part => {
    if (part instanceof THREE.Mesh || part instanceof THREE.Sprite || part instanceof THREE.Points) {
      const m = part.material
      materials.set(m, { alpha: m.opacity, transparent: m.transparent })
    }
  })
  let last = 1
  return (level: number) => {
    root.visible = level > 0.003
    if (last === 1 && level === 1) return
    materials.forEach(({ alpha, transparent }, mat) => {
      const blend = transparent || level < 1
      if (mat.transparent !== blend) {
        mat.transparent = blend
        mat.needsUpdate = true
      }
      if (mat instanceof THREE.ShaderMaterial) mat.uniforms.fade.value = level
      else mat.opacity = alpha * level
    })
    last = level
  }
}

// Triangles with independent vertex colors for faceted rock and gems.
export class Facets {
  private vertices: number[] = []
  private colors: number[] = []

  tri(a: XYZ, b: XYZ, c: XYZ, color: number, colB = color, colC = color, shade = 1) {
    this.vertices.push(...a, ...b, ...c)
    for (const tint of [color, colB, colC]) {
      const rgb = new THREE.Color(tint).multiplyScalar(shade)
      this.colors.push(rgb.r, rgb.g, rgb.b)
    }
  }

  geometry() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geo.computeVertexNormals()
    return geo
  }
}

export function disposeTree(root: THREE.Object3D) {
  const materials = new Set<THREE.Material>()
  root.traverse(obj => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
      obj.geometry.dispose()
      if (Array.isArray(obj.material)) obj.material.forEach(m => materials.add(m))
      else materials.add(obj.material)
    }
  })
  materials.forEach(mat => {
    if ('map' in mat && mat.map instanceof THREE.Texture) mat.map.dispose()
    mat.dispose()
  })
}
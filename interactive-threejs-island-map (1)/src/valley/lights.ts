import * as THREE from 'three'
import { Model, TAU, bright, type XYZ } from './model'

// All the fireflies in the map share one clock, including the river spray.
export const clock = { value: 0 }
export const renderHeight = { value: 1 }

export class Motes {
  private pos: number[] = []
  private tint: number[] = []
  private options: number[] = []

  add(x: number, y: number, z: number, color: number, size: number, rise = 0) {
    this.pos.push(x, y, z)
    this.tint.push(...new THREE.Color(color).toArray())
    this.options.push(size, rise, (this.pos.length * 1.618) % 1)
  }

  build() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('tint', new THREE.Float32BufferAttribute(this.tint, 3))
    geo.setAttribute('options', new THREE.Float32BufferAttribute(this.options, 3))
    return new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      uniforms: { time: clock, viewportHeight: renderHeight, fade: { value: 1 } },
      vertexShader: `
        uniform float time;
        uniform float viewportHeight;
        uniform float fade;
        attribute vec3 options;
        attribute vec3 tint;
        varying vec3 vColor;
        varying float vOpacity;
        void main() {
          float t = time * (0.15 + options.z * 0.1) + options.z;
          vec3 p = position;
          p.y += options.y * fract(t) + 0.07 * sin(t * 8.0);
          p.x += 0.08 * sin(t * 5.0);
          vColor = tint;
          vOpacity = fade * (0.62 + 0.38 * sin(t * 11.0));
          if (options.y > 0.0) vOpacity *= sin(fract(t) * 3.14159);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
          gl_PointSize = max(2.0, options.x * (0.68 + 0.32 * vOpacity) * projectionMatrix[1][1] * viewportHeight * 0.5);
        }`,
      fragmentShader: `
        varying vec3 vColor;
        varying float vOpacity;
        void main() {
          vec2 uv = abs(gl_PointCoord * 2.0 - 1.0);
          float r = length(uv);
          float core = 1.0 - smoothstep(0.04, 0.32, r);
          float ray = (1.0 - smoothstep(0.0, 0.11, min(uv.x, uv.y))) * max(0.0, 1.0 - r);
          float halo = 0.35 * (1.0 - smoothstep(0.0, 1.0, r));
          gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.58), (core + ray + halo) * vOpacity);
          #include <colorspace_fragment>
        }`,
    }))
  }
}

export function lights(model: Model, lamps: XYZ[], beacon: XYZ, motes: Motes) {
  const glass = new THREE.MeshBasicMaterial({ color: 0xf29e3e })
  const glows: THREE.Sprite[] = []
  const metal = 0x4d3550, brass = 0xffb736
  lamps.forEach(([x, y, z]) => {
    const p = model.part(x, y, z, 1, Math.PI / 4)
    p.shade(0, 0, 0.83, 0.83)
    p.cyl(0, 0.09, 0, 0.118, 0.16, 0.18, metal, 8)
    p.cyl(0, 0.18, 0, 0.12, 0.12, 0.06, brass, 8)
    p.cyl(0, 0.37, 0, 0.061, 0.077, 0.4, metal, 8)
    p.cyl(0, 0.57, 0, 0.215, 0.11, 0.14, brass, 4)
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.14, 0.3, 4), glass)
    lamp.position.set(0, 0.77, 0)
    p.add(lamp)
    for (let i = 0; i < 4; i++) {
      const x = Math.sin(i * Math.PI / 2), z = Math.cos(i * Math.PI / 2)
      p.stick([x * 0.14, 0.61, z * 0.14], [x * 0.186, 0.935, z * 0.186], 0.018, metal, 0.018, 4)
    }
    p.cyl(0, 0.94, 0, 0.23, 0.23, 0.05, brass, 4)
    p.cyl(0, 1.04, 0, 0.055, 0.26, 0.16, metal, 4)
    p.ball(0, 1.145, 0, 0.066, brass, 0)
    glows.push(p.glow(0, 0.77, 0, 1.5, 0xff8e12, 0))
  })

  const p = model.part(...beacon)
  p.shade(0, 0, 1.55, 1.25)
  p.cyl(0, 0.06, 0, 0.43, 0.49, 0.12, [0x523156, 0xb86d24], 12)
  p.cyl(0, 0.155, 0, 0.39, 0.455, 0.09, [0xdf7719, 0xffde55], 12)
  p.cyl(0, 0.22, 0, 0.355, 0.38, 0.055, 0x743654, 16)
  p.ring(0, 0.245, 0, 0.315, 0.026, bright(0xffdf55)).rotation.x = Math.PI / 2
  p.cyl(0, 0.25, 0, 0.18, 0.18, 0.01, bright(0xfffaaf))

  const gem = p.part(0, 0.96, 0)
  gem.cyl(0, 0.16, 0, 0, 0.265, 0.41, [0xffb313, 0xffffac], 5)
  gem.cyl(0, -0.215, 0, 0.265, 0, 0.34, [0xe76a03, 0xffde18], 5)
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5
    const v: XYZ = [Math.sin(a) * 0.265, -0.045, Math.cos(a) * 0.265]
    gem.stick([0, 0.365, 0], v, 0.012, bright(0xfffacc), 0.028, 4)
    gem.stick(v, [0, -0.388, 0], 0.023, bright(0xffdd35), 0.008, 4)
  }
  gem.pack()
  const halo = p.glow(0, 0.92, 0.18, 1.7, 0xffab08, 0.65)
  p.glow(0, 0.43, 0, 0.7, 0xffbd25, 0.83)
  for (let i = 0; i < 11; i++) {
    const a = i * TAU / 11
    motes.add(beacon[0] + Math.sin(a) * 0.36, beacon[1] + 0.22,
      beacon[2] + Math.cos(a) * 0.31, 0xffdb52, i % 3 ? 0.16 : 0.29, 1.5)
  }

  const warm = new THREE.Color(0xffffca), off = new THREE.Color(0xd99048)
  return (t: number, active: number) => {
    gem.rotation.y = t * 1.05
    gem.position.y = 0.93 + 0.1 * Math.sin(t * 2.3) + active * 0.08
    halo.position.y = gem.position.y
    halo.material.opacity = 0.7 + 0.16 * Math.sin(t * 3.1) + active * 0.25
    glass.color.copy(off).lerp(warm, active)
    glows.forEach((s, i) => {
      s.material.opacity = 0.075 + active * (1.21 + Math.sin(t * 5 + i) * 0.1)
      s.scale.setScalar(1.3 + active * 1.02)
    })
  }
}
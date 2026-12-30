import * as THREE from 'three'
import { Facets, Model, TAU, bright, random, type Motion, type XYZ } from './model'
import { clock, Motes } from './lights'
import { flower, pine, plant, tree } from './props'
import { cubimal } from './cubimal'

function volcano(p: Model, motion: Motion[], motes: Motes) {
  const rand = random(127)
  const sides = 14
  const rock = new Facets()
  function ring(y: number, radius: number, noise: number): XYZ[] {
    return Array.from({ length: sides }, (_, i) => {
      const a = i * TAU / sides
      const r = radius + (rand() - 0.5) * noise
      return [Math.sin(a) * r, y + noise * (rand() - 0.5), Math.cos(a) * r]
    })
  }
  const levels = [ring(-0.09, 1.75, 0.21), ring(0.74, 1.16, 0.29), ring(1.86, 0.79, 0.23),
    ring(2.47, 0.66, 0.17), ring(2.69, 0.718, 0.16), ring(2.67, 0.52, 0.034)]
  const colors = [0x5e3435, 0x67393d, 0x502b34, 0x932b19, 0xff4e0f, 0xffad22]
  for (let k = 1; k < levels.length; k++) {
    const a = levels[k - 1], b = levels[k]
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const tint = 0.7 + rand() * 0.58
      rock.tri(a[i], a[j], b[j], colors[k - 1], colors[k - 1], colors[k], tint)
      rock.tri(a[i], b[j], b[i], colors[k - 1], colors[k], colors[k], tint + 0.065)
    }
  }
  p.shape(rock.geometry(), null)
  p.cyl(0, 2.625, 0, 0.598, 0.63, 0.085, bright(0xffcb15), 20)
  p.ring(0, 2.686, 0, 0.56, 0.068, bright(0xff7017)).rotation.x = Math.PI / 2
  for (let i = 0; i < 7; i++) {
    const path: XYZ[] = []
    const a = (i + 0.17) * TAU / 7
    for (const [r, y] of [[0.47, 2.665], [0.72, 2.67], [0.695, 2.32], [0.81, 1.87],
      [1.002, 1.27], [1.196, 0.73], [1.397, 0.46], [1.704, 0.1]]) {
      const dir = a + (rand() - 0.5) * 0.364
      path.push([r * Math.sin(dir), y, r * Math.cos(dir)])
    }
    if (i % 2) path.splice(4 + Math.round(rand() * 2))
    for (let j = 1; j < path.length; j++) {
      const r = 0.153 - 0.014 * j
      p.stick(path[j - 1], path[j], r + 0.014, bright(0xfa3705), r, 7)
      p.ball(...path[j], r, bright(0xff3c00), 0)
    }
    p.pipe(path.map(([x, y, z]) => [x * 1.083, y + 0.039, z * 1.083]), 0.049, bright(0xffb326))
  }
  p.shade(0, 0, 4.61, 4.34)
  for (let i = 0; i < 23; i++) {
    const a = i * TAU / 23
    const radius = 1.378 + 0.17 * rand()
    const size = 0.179 + 0.282 * rand()
    const b = p.ball(radius * Math.sin(a), 0.06, radius * Math.cos(a), size, [0x49324a, 0x95503c], 0)
    b.scale.y = 1.42
    b.rotation.z = -Math.sin(a) * 0.381
  }
  const glow = p.glow(0, 2.8, 0.15, 3.63, 0xff4113, 0.78)
  p.glow(0, 2.84, 0, 2.25, 0xff930a, 0.91)
  p.glow(0.008, 1.133, 1.11, 2.296, 0xff3b0a, 0.34)
  const lava = p.part(0, 2.75)
  for (let i = 0; i < 9; i++) {
    const c = i % 3 ? 0xff5e02 : 0xffcf31
    lava.ball(rand() * 0.86 - 0.43, rand() ** 2 * 0.55, rand() * 0.56 - 0.28, 0.054 + 0.116 * rand(), bright(c), 0)
  }
  lava.pack()
  motion.push(t => {
    glow.material.opacity = 0.82 + 0.14 * Math.sin(t * 6.54)
    lava.rotation.y = t * 0.69
    lava.scale.y = 0.924 + Math.sin(t * 4.13) * 0.41
  })
  for (let i = 0; i < 49; i++) {
    const x = p.position.x + rand() * 1.34 - 0.67
    motes.add(x, 2.604, p.position.z + rand() * 0.8 - 0.4, i % 2 ? 0xff941b : 0xff6600,
      rand() * 0.235 + 0.086, 0.74 + rand() * 1.53)
  }
}

function spring(p: Model, motes: Motes) {
  p.orb(0.03, -0.013, -0.35, 0.653, 0x21d6f5).scale.set(1.21, 0.132, 1.33)
  p.orb(0.11, 0.012, -0.323, 0.547, 0x188cf4).scale.set(1.1, 0.14, 1.35)
  const falls = new THREE.PlaneGeometry(1, 1, 16, 24)
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.072, -0.262), new THREE.Vector3(0, 0.079, 0.269),
    new THREE.Vector3(0, -0.106, 0.474), new THREE.Vector3(0, -0.51, 0.528),
    new THREE.Vector3(0, -2.767, 0.56),
  ])
  const attr = falls.getAttribute('position')
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i), t = 0.5 - attr.getY(i), v = path.getPointAt(t)
    attr.setXYZ(i, x * (0.954 - 0.25 * t), v.y, v.z - x * x * 0.318 + Math.sin(25.16 * x) * 0.021)
  }
  const water = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    uniforms: { time: clock, fade: { value: 1 } },
    vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      uniform float fade;
      void main(){
        float x = vUv.x, y = vUv.y;
        float drops = y * 12. + time * 4.1;
        float stripe = 0.5 + 0.5 * sin(x * 48. + sin(drops + x*12.) * 0.76);
        float glint = pow(stripe, 4.) * smoothstep(-0.78,0.89, sin(drops + x * 7.));
        vec3 c = mix(vec3(0.11,0.31,0.97),vec3(0.29,0.96,1.), y + stripe * 0.157);
        c += (glint * 0.72 + smoothstep(0.94,1.,sin(drops*1.7 + x * 7.)) * 0.27) * vec3(0.83,0.62,0.46);
        float edge = smoothstep(0.,0.07,min(x,1.-x));
        float mist = smoothstep(0.05,0.562, y + stripe * 0.148 - abs(x-0.5) * 0.14);
        gl_FragColor = vec4(c, mist * fade * (edge * 0.33 + 0.67));
      }`,
  })
  p.add(new THREE.Mesh(falls, water))
  const rand = random(491)
  for (let i = 0; i < 21; i++) {
    motes.add(p.position.x + rand() - 0.68, -2.888 + rand() * 2.284, p.position.z + 0.69, 0x8aeaff, 0.085 + rand() * 0.194, 0.564)
    if (i < 8) p.orb(rand() * 0.831 - 0.416, 0.054, 0.277 + rand() * 0.11, rand() * 0.063 + 0.024, 0xbfffff, 7)
  }
  p.glow(0, -1.31, 0.63, 1.81, 0x26ceff, 0.556)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 0.599 + Math.cos(i * 0.91) * 0.18
      p.ball(x * s, 0.069, -0.69 + i * 0.326, 0.227 - 0.024 * i, [0x574761, 0xc8aa85], 0)
    }
  }
}

export function meadow(p: Model, motion: Motion[], motes: Motes) {
  volcano(p.part(-0.92, 0, -0.66), motion, motes)
  tree(p.part(1.456, 0, -0.749, 1.024, -0.47))
  pine(p.part(0.451, 0, -1.651, 0.77))
  pine(p.part(2.451, 0, -0.481, 0.816))
  pine(p.part(-2.671, 0, -0.364, 0.74))
  pine(p.part(-2.096, 0, 0.484, 0.604))
  spring(p.part(-1.24, 0, 1.872, 1, -0.26), motes)
  const fence = p.part(1.824, 0, 0.869, 1, 0.332)
  for (let i = -1; i <= 1; i++) fence.box(i * 0.348, 0.261, 0, 0.111, 0.506, 0.11, [0xa95427, 0xffc057], 0.016)
  for (const y of [0.184, 0.381]) fence.box(0, y, 0.03, 0.917, 0.076, 0.069, 0xef9e48, 0.017)
  const rand = random(5199)
  for (let i = 0; i < 29; i++) {
    const a = (i * 2.4) % TAU
    const v = 0.729 + rand() * 0.255
    const x = Math.sin(a) * 3.11 * v, z = Math.cos(a) * 2.16 * v
    if (z > 0.7 && x < 1.4 && x > -1.99) continue
    p.ball(x, 0.095, z, 0.17 + rand() * 0.232, i % 2 ? [0x29822f, 0xace532] : [0x0a8630, 0x69d93e], 1)
    plant(p.part(x - 0.128, 0, z + 0.204, 0.73 + rand() * 0.54, a))
  }
  for (const [x, z] of [[-2.62, 0.72], [-2.29, 1.23], [1.822, 1.144], [0.837, -0.12], [2.65, 0.1], [0.34, 1.74], [-0.219, 1.913]]) {
    for (let i = 0; i < 4; i++) {
      const bud = p.part(x + rand() * 0.45 - 0.21, 0, z + rand() * 0.39 - 0.15, 0.426 + rand() * 0.54, rand())
      flower(bud, i % 2 ? 0xfffaf9 : i === 0 ? 0xff5a38 : 0xffdd22)
    }
  }
  for (const [x, z, s] of [[1.2, 0.42, 0.83], [1.505, 0.631, 0.567], [-2.862, 0.43, 0.62]]) {
    const mushroom = p.part(x, 0, z, s)
    mushroom.cyl(0, 0.218, 0, 0.082, 0.117, 0.472, 0xfff4d3, 8)
    mushroom.orb(0, 0.413, 0, 0.305, [0xdc0d33, 0xff652d], 10).scale.y = 0.664
    for (const s of [-1, 1]) mushroom.ball(0.132 * s, 0.551, 0.135, 0.052, 0xfffef2)
  }
  cubimal(p.part(0.07, 0, 1.02, 0.966, -0.14), 0, motion)
}
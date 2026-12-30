import * as THREE from 'three'
import { Model, TAU, bright, random, type Motion } from './model'
import { clock, Motes } from './lights'
import { cluster } from './props'
import { cubimal } from './cubimal'

function wormhole(p: Model, motion: Motion[]) {
  const portal = new THREE.Mesh(new THREE.CircleGeometry(1.078, 54), new THREE.ShaderMaterial({
    uniforms: { time: clock, fade: { value: 1 } }, side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }`,
    fragmentShader: `
      uniform float time;
      uniform float fade;
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        float theta = atan(vUv.y, vUv.x);
        float arc = 4.0 * theta - time * 1.7 + 17.0 * log(r + 0.15);
        float arms = pow(0.5 + 0.5 * sin(arc + sin(arc * 2.0) * 0.41), 2.0);
        float bands = 0.5 + 0.5 * sin(42.0 * r + sin(arc) * 1.57 + time * 1.8);
        float fade = smoothstep(0.17,0.44,r);
        vec3 col = vec3(0.004,0.002,0.039);
        col += vec3(0.32,0.055,1.0) * fade * (0.41 * bands + r * r);
        col += vec3(0.73,0.26,1.0) * fade * arms;
        col += vec3(0.39,0.58,1.0) * (1.0 - smoothstep(0.0,0.065,abs(r - 0.284)));
        col += vec3(1.0,0.27,0.45) * pow(r,7.0);
        gl_FragColor = vec4(col, fade);
      }`,
  }))
  p.add(portal)
  p.ring(0, 0, 0, 1.201, 0.209, 0x392362, 44)
  p.ring(0, 0, 0.103, 1.076, 0.069, bright(0xe970ff), 44)
  p.ring(0, 0, 0.138, 1.024, 0.029, bright(0xffddff), 44)
  p.ring(0, 0, 0.05, 1.385, 0.036, bright(0x596bff), 44)
  const rim = p.part()
  for (let i = 0; i < 16; i++) {
    const a = TAU * i / 16
    const segment = rim.part(Math.sin(a) * 1.263, Math.cos(a) * 1.263, 0.074)
    segment.rotation.z = -a
    segment.box(0, 0, 0, 0.448, 0.287, 0.341, [0x4d3b98, 0x827de4], 0.047)
    if (i % 4) {
      segment.box(0, 0.01, 0.176, 0.232, 0.051, 0.038, bright(0x83faff))
    } else {
      segment.box(0, 0.01, 0.177, 0.182, 0.182, 0.055, bright(0xff9cff)).rotation.z = Math.PI / 4
      segment.glow(0, 0, 0.252, 0.975, 0xfa59ff, 0.705)
    }
  }
  rim.pack()
  motion.push(t => { rim.rotation.z = Math.sin(t * 0.8) * 0.09 })
  p.glow(0, 0, -0.367, 5.572, 0xb949ff, 0.892)
  p.glow(0, 0, 0.104, 2.817, 0x7c32ff, 0.285)
}

function saturn(p: Model) {
  p.userData.scenery = true
  const bands = [0xffc349, 0xffb041, 0xff8a67, 0xff8266, 0xff6a74, 0xffb561, 0xff9952, 0xee595f,
    0xf5527a, 0xff4376, 0xff795c, 0xff9a66, 0xf14179, 0xe53074, 0xca2f86, 0xbd3887]
  for (let i = 0; i < bands.length; i += 2) {
    const start = Math.PI * i / bands.length
    const shape = new THREE.SphereGeometry(0.826, 32, 4, 0, TAU, start, TAU / bands.length)
    p.shape(shape, [bands[i + 1], bands[i]])
  }
  for (const [r, w, col] of [[1.228, 0.119, 0xffca6a], [1.428, 0.027, 0xff7298], [1.017, 0.026, 0xffef81]]) {
    const ring = p.ring(0, 0, 0, r, w, bright(col), 48)
    ring.rotation.x = Math.PI / 2
    ring.scale.z = 0.36
  }
  p.glow(0, 0, -0.104, 3.861, 0xff275f, 0.497)
  p.rotation.set(-0.224, -0.141, 0.296)
  p.pack()
}

function rocket(p: Model) {
  const red = 0xff3633, white = 0xf6f2ff
  p.cyl(0, 0.976, 0, 0.389, 0.373, 1.24, [0xc3d2eb, white], 16)
  p.cyl(0, 1.727, 0, 0.289, 0.395, 0.312, red, 16)
  p.cyl(0, 2.075, 0, 0.045, 0.294, 0.417, red, 16)
  p.cyl(0, 0.33, 0, 0.385, 0.24, 0.202, 0x8884ac)
  p.cyl(0, 0.27, 0, 0.206, 0.279, 0.201, 0x493059)
  p.disc(0, 1.214, 0.346, 0.211, 0.136, 0x473559)
  p.disc(0, 1.214, 0.415, 0.155, 0.047, 0x21beee)
  p.ring(0, 1.214, 0.425, 0.193, 0.034, 0xffce65)
  p.orb(-0.05, 1.267, 0.439, 0.053, bright(0xe7fcff), 8)
  for (const s of [-1, 1]) {
    const fin = p.box(0.397 * s, 0.47, 0, 0.261, 0.88, 0.19, red, 0.064)
    fin.rotation.z = s * 0.384
  }
  p.glow(0, 0.098, 0, 1.162, 0x4cdfff, 0.944)
  p.pack()
}

export function space(p: Model, motion: Motion[], motes: Motes) {
  const gate = p.part(-0.627, 1.682, -0.831, 1.102, 0.184)
  gate.rotation.x = -0.238
  wormhole(gate, motion)
  p.shade(-0.64, -0.651, 4, 2)
  p.cyl(-0.619, 0.194, -0.719, 1.082, 1.257, 0.39, [0x463279, 0x986de4], 12)
  p.cyl(-0.619, 0.23, -0.719, 1.195, 1.21, 0.052, bright(0x2edaff))
  const world = p.part(1.796, 2.317, -0.716, 0.948)
  saturn(world)
  motion.push(t => {
    world.position.y = 2.349 + Math.sin(t * 1.38) * 0.102
    world.rotation.y = -0.197 - Math.cos(t * 0.622) * 0.134
  })
  const ship = p.part(1.381, 0.223, 0.593, 0.784, -0.135)
  ship.rotation.z = -0.389
  rocket(ship)
  p.shade(1.472, 0.562, 2.31, 1.32)
  motion.push(t => { ship.position.y = 0.254 + 0.072 * Math.sin(2 * t) })
  cluster(p.part(-2.375, 0, -0.363, 1.291, 0.218), 1)
  cluster(p.part(2.515, 0, -0.26, 0.885, -0.671), 2)
  cluster(p.part(-1.952, 0, 1.069, 0.628, -0.41), 0)
  cluster(p.part(0.389, 0, -0.329, 0.43, -0.728), 2)
  const rand = random(457)
  for (let i = 0; i < 25; i++) {
    const a = TAU * i / 25, r = 0.641 + rand() * 0.299
    const x = Math.sin(a) * 3.092 * r, z = Math.cos(a) * 2.266 * r
    const rock = p.ball(x, 0.07, z, rand() * 0.214 + 0.07, [0x312451, 0x8275bc], 0)
    rock.scale.y = 0.65
    const b = rand() * TAU
    motes.add(-0.65 + Math.sin(b) * rand(), 1.642 + Math.cos(b) * rand(), -0.512, 0xfffff5, 0.13 + rand() * 0.23)
  }
  cubimal(p.part(-0.678, 0, 0.874, 0.958, -0.183), 3, motion)
}
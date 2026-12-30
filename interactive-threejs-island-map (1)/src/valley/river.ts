import * as THREE from 'three'
import { TAU, random } from './model'
import { Motes, clock } from './lights'

export type Waypoint = [x: number, z: number, dockId?: number]
export const harbor = 9

const vertexShader = `
  uniform float time;
  uniform float focus;
  uniform vec3 boat;
  varying vec2 vUv;
  varying float vFade;
  void main(){
    vUv = uv;
    vec3 p = position;
    vFade = 1.0 - focus * smoothstep(4.0,9.5,distance(position, boat));
    p.y += (sin(uv.x * 81.6814 - time * 1.6 + uv.y) * 0.025 + sin(uv.x * 194.7787 + time) * 0.013);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
  }`

const surface = `
  varying vec2 vUv;
  varying float vFade;
  uniform float time;
  void main() {
    if (vFade < 0.001) discard;
    float x = vUv.x * 6.2831853;
    float y = vUv.y;
    float across = abs(y);
    float edge = min(across, 1.0);
    float wave = sin(x * 8.0 - time * 1.5 + y * 7.0) * 0.18;
    wave += sin(x * 21.0 - time * 2.1 + 1.5 * y) * 0.125;
    float current = y * 7.0 + 3.7 * wave + sin(x * 9.0 + time * 0.67 + y * 2.0);
    float foam = 0.5 + 0.5 * sin(current * 2.4);
    float ripple = 0.5 + 0.5 * sin(x * 51.0 - time * 4.5 + current * 1.2);
    float detail = 0.5 + 0.5 * sin(y * 64.0 - x * 9.0 + wave * 6.0 + time * 1.5);
    float fleck = smoothstep(0.939,0.995, (detail + ripple) * 0.5);
    float depth = 0.39 + wave * 0.68 + sin(x * 7.0 + time * 0.4 + y * 3.0) * 0.173;
    vec3 col = mix(vec3(0.067,0.206,0.851), vec3(0.037,0.917,0.986), depth + foam * 0.07 + edge * edge * 0.318);
    col += vec3(0.046,0.069,0.072) * sin(current * 2.0 + wave * 8.0);
    col += vec3(0.64,0.34,0.155) * (fleck + pow(foam, 12.0) * ripple * 0.64);
    col += vec3(0.252,0.277,0.203) * pow(edge, 5.0);
    col = mix(col, vec3(0.67,1.0,1.0), smoothstep(0.938 + wave * 0.115,0.985,edge));
    float opacity = 0.952;
    if (across > 1.0) {
      float h = across - 1.0;
      col = mix(col, vec3(0.019,0.331,1.0), pow(h,0.326));
      col += vec3(0.0,0.045,0.11) * sin(x * 155.0 + y * 0.96 + time);
      opacity *= 1.0 - h * h * 0.68;
    }
    gl_FragColor = vec4(col,vFade * opacity);
  }`

const aura = `
  varying vec2 vUv;
  varying float vFade;
  void main() {
    float t = max(0.0, abs(vUv.y) - 0.68);
    gl_FragColor = vec4(0.035,0.58,1.0,vFade*0.69*exp(-t*1.87));
  }`

export function river(path: Waypoint[]) {
  const group = new THREE.Group()
  const focus = { value: 0 }
  const boat = { value: new THREE.Vector3() }
  const stops: number[] = []
  const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, -0.17, z)), false)
  const steps = path.length * 24
  curve.arcLengthDivisions = steps * 3
  const distances = curve.getLengths()
  const length = curve.getLength()
  path.forEach(([, , id], i) => {
    if (id !== undefined) stops[id] = i / (path.length - 1)
  })
  const getPoint = (progress: number) => curve.getPointAt(THREE.MathUtils.clamp(progress, 0, 1))
  const tangent = (progress: number) => {
    const clamped = THREE.MathUtils.clamp(progress, 0.017, 0.983)
    return getPoint(clamped + 0.017).sub(getPoint(clamped - 0.017)).normalize()
  }
  const cross = (progress: number) => {
    const d = tangent(progress)
    return new THREE.Vector3(-d.z, 0, d.x)
  }

  // Connect the banks and the translucent blue aura to the same spline used by
  // the boat. The signed V coordinate also encodes the depth of the river wall.
  function ribbon(profile: [number, number, number][], fragmentShader: string, glow: boolean) {
    const positions: number[] = [], uv: number[] = [], indices: number[] = []
    const stride = profile.length
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const mid = getPoint(t)
      const side = cross(t)
      const radius = 0.924 + 0.079 * Math.sin(t * TAU * 7) + 0.112 * Math.cos(t * TAU * 4) + 0.019 * Math.sin(t * TAU * 26)
      // Shorten the inside of the glow on tight bends to avoid folding it back
      // across itself. The luminous banks keep the full width of the channel.
      const bend = glow ? cross(t + 0.01).sub(cross(t - 0.01)).dot(tangent(t)) / (0.02 * length) : 0
      profile.forEach(([offset, h, v], j) => {
        const extra = Math.max(0, Math.abs(offset) - 1)
        const shrink = 1 + Math.max(0, -offset * bend) * 0.81
        const dist = offset - Math.sign(offset) * extra * (1 - 1 / shrink)
        const p = mid.clone().addScaledVector(side, dist * radius)
        positions.push(p.x, p.y + h, p.z)
        uv.push(t, v)
        if (i === 0 || j === 0) return
        const k = i * stride + j
        indices.push(k - stride - 1, k - stride, k, k, k - 1, k - stride - 1)
      })
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    const mat = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { time: clock, boat, focus },
      side: THREE.DoubleSide, transparent: true, depthWrite: !glow,
      blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    mat.forceSinglePass = true
    const mesh = new THREE.Mesh(geo, mat)
    mesh.renderOrder = glow ? -1 : -2
    group.add(mesh)
  }
  ribbon([[-0.913, -0.274, -2], [-1, -0.077, -1.19], [-1, 0, -1], [0, 0.04, 0],
    [1, 0, 1], [1, -0.077, 1.19], [0.913, -0.274, 2]], surface, false)
  ribbon([[-3.067, -0.179, -3.067], [-1, -0.177, -1], [1, -0.177, 1], [3.067, -0.179, 3.067]], aura, true)
  const rand = random(827)
  const sparks = new Motes()
  for (let i = 0; i < 470; i++) {
    const u = rand()
    const p = getPoint(u).addScaledVector(cross(u), (rand() - 0.5) * (i % 3 ? 1.76 : 2.78))
    sparks.add(p.x, p.y + 0.086, p.z, i % 4 ? 0x91eeff : 0xffffd5, 0.076 + rand() ** 2 * 0.302, i % 3 ? 0.14 : rand() * 0.859)
  }
  const glints = sparks.build()
  group.add(glints)
  function setFocus(center: THREE.Vector3, amount: number) {
    focus.value = amount
    boat.value.copy(center)
    glints.material.uniforms.fade.value = 1 - 0.713 * amount
  }
  return { group, stops, getPoint, tangent, setFocus }
}
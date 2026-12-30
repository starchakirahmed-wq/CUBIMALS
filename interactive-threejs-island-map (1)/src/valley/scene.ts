import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { island } from './islands'
import { boat } from './boat'
import { harbor, river } from './river'
import { layout } from './layout'
import { Motes, clock, renderHeight } from './lights'
import { TAU, disposeTree, random } from './model'
import { usesSoftwareGL, islandCache } from './cache'
import { preview } from './preview'

interface View {
  center: THREE.Vector3
  angle: number
  tilt: number
  zoom: number
  dx: number
  dy: number
}

interface MapElements {
  canvas: HTMLCanvasElement
  labels: HTMLElement[]
  compass: HTMLElement
  onSelect: (id: number) => void
}

const { lerp, clamp, euclideanModulo } = THREE.MathUtils
const smooth = (n: number) => n * n * (3 - 2 * n)
const shortest = (delta: number, period: number) => euclideanModulo(delta + period / 2, period) - period / 2

function buildMapEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x283258)

  const disposables: (THREE.BufferGeometry | THREE.Material)[] = []
  const addPanel = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    rot: [number, number, number],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h)
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(pos[0], pos[1], pos[2])
    mesh.rotation.set(rot[0], rot[1], rot[2])
    envScene.add(mesh)
    disposables.push(geo, mat)
  }

  // Overhead cool-lavender skylight dome
  addPanel(32, 32, 0xdde8ff, 1.25, [0, 14, 0], [Math.PI / 2, 0, 0])
  // Warm sun softbox aligned with the key light
  addPanel(16, 12, 0xfff0d0, 3.0, [-11, 9, 10], [0, Math.PI * 0.72, 0])
  // Sky-blue rim strip behind islands for crisp silhouettes
  addPanel(26, 7, 0x8be2ff, 2.3, [2, 6.5, -14], [0, 0, 0])
  // Soft warm peach fill card
  addPanel(14, 9, 0xffd0c4, 1.4, [12, 5, 7], [0, -Math.PI * 0.66, 0])
  // Rich indigo ground bounce
  addPanel(32, 32, 0x3b2f68, 0.7, [0, -8, 0], [-Math.PI / 2, 0, 0])

  const rt = pmrem.fromScene(envScene, 0.045)
  disposables.forEach(item => item.dispose())
  pmrem.dispose()
  return rt
}

function sun() {
  const light = new THREE.DirectionalLight(0xfff2d6, 2.65)
  light.position.set(-14, 27, 13)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  Object.assign(light.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 0.5, far: 76 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias = -0.00025
  light.shadow.normalBias = 0.025
  light.shadow.radius = 2.8
  return light
}

function fireflies() {
  const sparks = new Motes()
  const rand = random(11)
  for (let i = 0; i < 392; i++) {
    sparks.add((rand() - 0.5) * 51, (rand() - 0.65) * 12, (rand() - 0.5) * 61,
      i % 4 ? 0x85ccff : 0xffd780, 0.049 + rand() ** 3 * 0.352, i % 5 === 0 ? 1.93 : 0)
  }
  return sparks.build()
}

export function createMap({ canvas, labels, compass, onSelect }: MapElements) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const settings = { alpha: true, antialias: true, powerPreference: 'high-performance' } as const
  const context = canvas.getContext('webgl2', settings) as WebGL2RenderingContext | null
  const renderer = context && new THREE.WebGLRenderer({ canvas, context, ...settings })
  const flat = !renderer ? preview(canvas) : null
  if (renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
  }
  const scene = new THREE.Scene()
  const envRT = renderer ? buildMapEnvironment(renderer) : null
  if (envRT) {
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.50
  }
  scene.fog = new THREE.Fog(0x343888, 56, 110)
  const key = sun()
  const edge = new THREE.DirectionalLight(0x8be2ff, 1.85)
  edge.position.set(3, 6.5, -11)
  const fill = new THREE.DirectionalLight(0xffc8bc, 0.58)
  fill.position.set(11, 4.5, 8)
  const hemi = new THREE.HemisphereLight(0xe8eaff, 0x6856a8, 1.05)
  scene.add(key, edge, fill, hemi, fireflies())

  const camera = new THREE.OrthographicCamera(-16, 16, 9, -9, 0.1, 115)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.085
  controls.rotateSpeed = 0.48
  controls.zoomSpeed = 0.883
  controls.minPolarAngle = 0.217
  controls.maxPolarAngle = Math.PI * 0.446
  controls.maxZoom = 6.8
  controls.maxTargetRadius = 32
  controls.panSpeed = 0.687
  const fleet = boat()
  const islands = labels.map((_, i) => island(i))
  const targets: THREE.Mesh[] = []
  islands.forEach(({ node }, id) => {
    scene.add(node)
    node.traverse(obj => {
      if (obj instanceof THREE.Mesh && !obj.material.transparent) {
        obj.userData.world = id
        targets.push(obj)
      }
    })
  })
  scene.add(fleet.node)
  const nodes = islands.map(i => i.node)
  const cache = renderer && usesSoftwareGL(renderer) ? islandCache(renderer, scene, camera, nodes) : null

  let width = 0, height = 0, offsetX = 0, offsetY = 0
  let config: ReturnType<typeof layout>
  let stream: ReturnType<typeof river>
  let selected: number | null = null, detail: HTMLElement | null = null
  let hovered = -1, progress = 0, time = 0
  let isolation = 0, yaw = 0.064
  const visible = islands.map(() => 1)
  let travel: {
    from: View; to: View; launch: number; distance: number; start: number; duration: number
    opacity: number[]; isolation: number
  } | null = null
  let zoomTween: { from: number; to: number; start: number } | null = null
  let manual = false, orbitScale = 1
  const sphere = new THREE.Spherical()

  function mooringAngle() {
    if (selected === null) return 0.113
    return (config.portrait ? [0.536, -0.147, 0.847, 0.383, -0.391, 0.72, -0.25, 0.91, -0.62, 0.38] : [0.919, 0.457, 0.492, 0.631, -0.734, 1.05, 0.18, -0.42, -1.02, 0.29])[selected]
  }

  function frame(): View {
    const home = { center: new THREE.Vector3(), angle: 0, tilt: Math.PI / 3, zoom: 1, dx: 0, dy: 0 }
    if (selected === null || !detail) return home
    const [x, z] = config.sites[selected]
    const center = new THREE.Vector3(x, 0.31, z)
    const dock = stream.getPoint(stream.stops[selected])
    center.x = lerp(x, dock.x, 0.125)
    center.z = lerp(z, dock.z, 0.078)
    const below = config.portrait
    const reserved = (below ? detail.offsetHeight + 16 : detail.offsetWidth + width * 0.042)
    const w = below ? width : width - reserved
    const h = below ? height - reserved : height
    const fit = [7.996, 7.996, 8.835, 7.996, 8.317, 8.4, 8.2, 8.6, 8.3, 8.5][selected]
    const header = width > 690 ? config.header + 9 : Math.min(66, height * 0.106)
    const mobileScale = Math.min(w / (selected === 2 ? 10.71 : 9.58), (h - header - 19) / (selected < 2 ? 9.24 : 8.455))
    const scale = below ? mobileScale : Math.min(w / 10.743, (h - Math.min(111, h * 0.164)) / fit)
    const lift = [0.027, 0.034, 0.027, 0.037, 0.077, 0.045, 0.04, 0.05, 0.055, 0.055][selected]
    const centerY = (h + header - 19) * 0.5 + (selected < 2 ? scale * 0.445 : 0)
    return {
      center, angle: cache ? 0 : [0.123, 0.099, -0.106, -0.113, -0.127, 0.14, -0.08, 0.1, -0.12, -0.08][selected],
      tilt: cache ? Math.PI / 3 : 1.133, zoom: clamp(scale / config.pixels, 1.145, 4.1),
      dx: below ? 0 : reserved * 0.5, dy: below ? height / 2 - centerY : -height * lift,
    }
  }

  function lookAt(v: View) {
    sphere.set(52, v.tilt, v.angle)
    controls.target.copy(v.center)
    camera.position.setFromSpherical(sphere).add(v.center)
    camera.zoom = v.zoom
    offsetX = v.dx
    offsetY = v.dy
    camera.setViewOffset(width, height, v.dx, v.dy, width, height)
    camera.lookAt(v.center)
  }

  function move(id: number | null, info: HTMLElement | null = null) {
    const previous = selected
    selected = id
    detail = info
    zoomTween = null
    manual = false
    orbitScale = 1
    const from: View = {
      center: controls.target.clone(), angle: controls.getAzimuthalAngle(), tilt: controls.getPolarAngle(),
      zoom: camera.zoom, dx: offsetX, dy: offsetY,
    }
    const distance = stream.stops[id ?? harbor] - progress
    travel = {
      from, to: frame(), launch: progress, distance, start: performance.now(),
      opacity: [...visible], isolation,
      duration: reduced.matches ? 1 : id === null ? 520 : Math.max(previous === null ? 520 : 380, Math.abs(distance) * 1100),
    }
    hover(-1)
  }

  function zoom(factor: number) {
    const to = clamp((zoomTween?.to ?? camera.zoom) * factor, controls.minZoom, controls.maxZoom)
    zoomTween = { from: camera.zoom, to, start: performance.now() }
    manual = true
  }

  // Rotate within the overview without cropping the circuit. Applying only the
  // relative change in framing preserves any zoom the visitor has chosen.
  function adjustFraming(dt: number) {
    const angle = controls.getAzimuthalAngle(), tilt = controls.getPolarAngle()
    if (manual && !travel && selected === null && controls.target.lengthSq() < 0.004) {
      const c = Math.cos(angle), s = Math.sin(angle)
      let limit = 1
      for (const [x, z] of config.sites) {
        const extentX = Math.abs(x * c - z * s) + 3.813
        const extentY = Math.abs((x * s + z * c) * Math.cos(tilt)) + 3.775
        limit = Math.min(limit, camera.right * 0.95 / extentX, camera.top * 0.917 / extentY)
      }
      const next = THREE.MathUtils.damp(orbitScale, limit, 18, dt)
      if (Math.abs(next - orbitScale) > 0.00001) {
        camera.zoom = clamp(camera.zoom * next / orbitScale, controls.minZoom, controls.maxZoom)
        orbitScale = next
        camera.updateProjectionMatrix()
      }
    }
    const close = camera.zoom > 1.088 || Math.abs(angle) > 0.091 || Math.abs(tilt - Math.PI / 3) > 0.07
    canvas.classList.toggle('exploring', manual && close && (!config.portrait || camera.zoom > 0.62))
    canvas.classList.toggle('compact', camera.zoom < (config.portrait ? 0.878 : 0.671))
  }

  function animateView(now: number, dt: number) {
    if (travel) {
      const { start, duration, from, to, launch, distance } = travel
      const fraction = clamp((now - start) / duration, 0, 1)
      const t = smooth(fraction)
      const phase = Math.sin(t * Math.PI)
      const flight = selected !== null && Math.abs(distance) > 0.02
      progress = THREE.MathUtils.clamp(launch + smooth(Math.min(1, fraction * 1.071)) * distance, 0, 1)
      const heading = stream.tangent(progress)
      if (distance < 0) heading.negate()
      const current = Math.atan2(-heading.z, heading.x)
      if (flight && fraction < 0.76) yaw += shortest(current - yaw, TAU) * Math.min(1, 10 * dt)
      else yaw += shortest(mooringAngle() - yaw, TAU) * Math.min(1, 1000 * dt / Math.max(1, duration * (1 - fraction)))
      const fade = smooth(clamp(fraction * 1.52 - (selected === null ? 0 : 0.379), 0, 1))
      isolation = lerp(travel.isolation, selected === null ? 0 : 1, fade)
      for (let i = 0; i < islands.length; i++) {
        const reveal = selected === null || selected === i
        visible[i] = lerp(travel.opacity[i], reveal ? 1 : 0, reveal ? smooth(Math.min(1, fraction * 1.53)) : fade)
      }
      // A drag during the crossing changes the viewing angle, but should not
      // strand the camera between islands when the boat arrives.
      const center = from.center.clone().lerp(to.center, t)
      if (flight) center.lerp(stream.getPoint(progress), phase * 0.37)
      lookAt({
        center,
        angle: manual ? controls.getAzimuthalAngle() : from.angle + shortest(to.angle - from.angle, TAU) * t,
        tilt: manual ? controls.getPolarAngle() : lerp(from.tilt, to.tilt, t),
        zoom: manual ? camera.zoom : lerp(from.zoom, to.zoom, t) * (flight ? 1 - 0.256 * phase : 1),
        dx: lerp(from.dx, to.dx, t), dy: lerp(from.dy, to.dy, t),
      })
      if (fraction === 1) {
        travel = null
        if (renderer) renderer.shadowMap.needsUpdate = !cache
      }
    }
    if (zoomTween) {
      const f = reduced.matches ? 1 : clamp((now - zoomTween.start) / 246, 0, 1)
      camera.zoom = lerp(zoomTween.from, zoomTween.to, smooth(f))
      camera.updateProjectionMatrix()
      if (f >= 1) zoomTween = null
    }
    controls.dampingFactor = clamp(1 - Math.pow(0.915, dt * 60), 0.065, 0.59)
    controls.update()
    adjustFraming(dt)
    camera.updateMatrixWorld()
  }

  function resize() {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return
    width = Math.max(canvas.clientWidth, 1)
    height = Math.max(canvas.clientHeight, 1)
    const ratio = Math.min(window.devicePixelRatio || 1, 2, 2150 / Math.max(width, height))
    if (renderer) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
    } else {
      canvas.width = width * ratio
      canvas.height = height * ratio
    }
    renderHeight.value = canvas.height
    config = layout(width, height)
    controls.minZoom = config.portrait ? 0.25 : 0.441
    const half = config.units / 2
    camera.top = half
    camera.bottom = -half
    camera.right = half * width / height
    camera.left = -camera.right
    if (stream) {
      scene.remove(stream.group)
      disposeTree(stream.group)
    }
    stream = river(config.waypoints)
    scene.add(stream.group)
    islands.forEach(({ node, connect }, i) => {
      const [x, z] = config.sites[i]
      node.position.set(x, 0, z)
      const dock = stream.getPoint(stream.stops[i])
      connect(dock.x - x, dock.z - z)
      visible[i] = selected === null || i === selected ? 1 : 0
    })
    isolation = selected === null ? 0 : 1
    progress = stream.stops[selected ?? harbor]
    yaw = mooringAngle()
    travel = zoomTween = null
    manual = false
    orbitScale = 1
    cache?.refresh()
    lookAt(frame())
    controls.update()
    if (renderer) renderer.shadowMap.needsUpdate = true
  }

  const ndc = new THREE.Vector2()
  const ray = new THREE.Raycaster()
  // Include the full geometry even when some meshes are temporarily cached.
  ray.layers.enableAll()
  const pointers = new Set<number>()
  let origin: THREE.Vector2 | null = null
  let hoverPending = false

  function hover(id: number) {
    if (hovered >= 0) labels[hovered].classList.remove('pointed')
    hovered = id
    if (hovered >= 0) labels[hovered].classList.add('pointed')
    canvas.style.cursor = pointers.size ? 'grabbing' : id >= 0 ? 'pointer' : 'grab'
  }

  function hitTest() {
    if (flat) return flat.hit(ndc.x, ndc.y)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(targets, false).find(item => visible[item.object.userData.world] > 0.6)
    return (hit?.object.userData.world ?? -1) as number
  }

  function pointerDown(e: PointerEvent) {
    pointers.add(e.pointerId)
    origin = e.button === 0 && pointers.size === 1 && !e.ctrlKey && !e.shiftKey && !e.metaKey
      ? new THREE.Vector2(e.clientX, e.clientY) : null
    hover(-1)
  }

  function pointerMove(e: PointerEvent) {
    ndc.set(2 * e.clientX / width - 1, 1 - 2 * e.clientY / height)
    if (origin && Math.hypot(origin.x - e.clientX, origin.y - e.clientY) > 6) origin = null
    hoverPending = !pointers.size && e.pointerType !== 'touch'
  }

  function pointerUp(e: PointerEvent) {
    pointerMove(e)
    pointers.delete(e.pointerId)
    if (origin && e.type === 'pointerup') {
      const id = hitTest()
      if (id >= 0) onSelect(id)
    }
    origin = null
    hover(-1)
  }

  function leave() {
    hoverPending = false
    hover(-1)
  }

  controls.addEventListener('start', () => {
    manual = true
    zoomTween = null
  })
  const signal = new AbortController()
  const options = { signal: signal.signal }
  canvas.addEventListener('pointerdown', pointerDown, options)
  canvas.addEventListener('pointermove', pointerMove, options)
  canvas.addEventListener('pointerup', pointerUp, options)
  canvas.addEventListener('pointercancel', pointerUp, options)
  canvas.addEventListener('pointerleave', leave, options)

  const projected = new THREE.Vector3()
  const positions = labels.map(() => ({ x: 0, y: 0, z: 0 }))
  function projectLabels() {
    const portrait = config.portrait
    const scale = config.pixels * camera.zoom
    const yOffset = scale * (2.403 + 0.43 * (1 - Math.sin(controls.getPolarAngle())))
    islands.forEach(({ node }, id) => {
      projected.copy(node.position).project(camera)
      const pos = positions[id]
      pos.x = Math.round((projected.x + 1) * 0.5 * width)
      pos.y = Math.round((1 - projected.y) * 0.5 * height + yOffset + (portrait && [2, 6, 7, 9].includes(id) ? 24 : 0))
      pos.z = projected.z
    })
    const minX = canvas.classList.contains('compact') ? 39 : Math.min(portrait ? 58 : width * 0.17, 229)
    projected.copy(fleet.node.position).project(camera)
    const shipX = (projected.x + 1) * width * 0.5, shipY = (1 - projected.y) * height * 0.5 - 1.15 * scale
    positions.forEach((pos, i) => {
      const label = labels[i]
      const obscured = positions.some(other => other.z < pos.z && Math.abs(other.y - pos.y) < 34 && Math.abs(other.x - pos.x) < minX)
      const nearBoat = manual && Math.abs(shipY - pos.y) < 1.21 * scale + 12 && Math.abs(shipX - pos.x) < 1.17 * scale + 0.52 * minX
      label.classList.toggle('short', nearBoat)
      label.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`
      label.style.visibility = visible[i] < 0.8 || obscured || pos.x < 0 || pos.y < 0 || pos.y > height || pos.x > width ? 'hidden' : 'visible'
    })
  }

  let previous = 0, animationFrame = 0
  function render(now: number) {
    const dt = clamp((now - previous) / 1000, 0, 0.13)
    previous = now
    if (!reduced.matches) time += dt
    clock.value = time
    animateView(now, dt)
    if (hoverPending) {
      hoverPending = false
      hover(hitTest())
    }
    islands.forEach((item, i) => item.tick(time, dt, selected === i, hovered === i, visible[i]))
    fleet.node.position.copy(stream.getPoint(progress))
    fleet.node.scale.setScalar(config.portrait ? 0.97 : 1.147 - 0.147 * isolation)
    fleet.animate(time, yaw)
    stream.setFocus(fleet.node.position, isolation)
    if (selected === null) projectLabels()
    compass.style.transform = `rotate(${controls.getAzimuthalAngle()}rad)`
    cache?.update(visible, !manual && !travel && selected === null)
    if (renderer) renderer.render(scene, camera)
    else flat?.draw(camera, nodes, stream, fleet.node, time, visible, isolation, selected, hovered)
    animationFrame = requestAnimationFrame(render)
  }

  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  render(performance.now())

  return {
    move, zoom, hover,
    dispose() {
      signal.abort()
      observer.disconnect()
      cancelAnimationFrame(animationFrame)
      controls.dispose()
      key.shadow.dispose()
      envRT?.dispose()
      cache?.dispose()
      disposeTree(scene)
      renderer?.dispose()
    },
  }
}
import { Vector3, type Object3D, type OrthographicCamera } from 'three'
import type { river } from './river'

const sprites = import.meta.glob<string>('../art/preview/*.webp', { eager: true, import: 'default' })

// For a browser with WebGL2 disabled, use transparent renders of the same models.
// The projection, world coordinates, orbit controls and boat route are shared.
export function preview(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  function load(url: string) {
    const img = new Image()
    img.src = url
    return img
  }
  const hull = load(sprites['../art/preview/9.webp'])
  const images = Array.from({ length: 10 }, (_, i) =>
    [load(sprites[`../art/preview/${i}.webp`]), load(sprites[`../art/preview/${i}-on.webp`])])
  let hits: { x: number; y: number; id: number; radius: number }[] = []

  function draw(camera: OrthographicCamera, nodes: Object3D[], stream: ReturnType<typeof river>,
    boat: Object3D, time: number, opacity: number[], focus: number, selected: number | null, hovered: number) {
    const { width, height } = canvas
    const px = height * camera.zoom / (camera.top * 2)
    const project = (v: Vector3) => {
      const p = v.clone().project(camera)
      p.x = (p.x + 1) * width / 2
      p.y = (1 - p.y) * height / 2
      return p
    }
    ctx.clearRect(0, 0, width, height)
    const vessel = project(boat.position)
    const points = Array.from({ length: 189 }, (_, i) => {
      const u = i / 189, path = stream.getPoint(u), d = stream.tangent(u)
      const p = project(path)
      const normal = project(path.add(new Vector3(-d.z, 0, d.x))).sub(p)
      return { p, normal }
    })
    function current(offset: number, thick: number, color: string, wave = 0) {
      const gradient = ctx.createRadialGradient(vessel.x, vessel.y, 3 * px, vessel.x, vessel.y, 8 * px)
      gradient.addColorStop(0, color)
      gradient.addColorStop(1, `${color}${Math.round((1 - focus) * 255).toString(16).padStart(2, '0')}`)
      ctx.strokeStyle = gradient
      ctx.lineWidth = px * thick
      ctx.lineJoin = 'round'
      ctx.beginPath()
      points.forEach(({ p, normal }, i) => {
        const delta = offset + Math.sin(i * 0.401 + offset * 3 - time) * wave
        ctx.lineTo(p.x + normal.x * delta, p.y + normal.y * delta)
      })
      ctx.closePath()
      ctx.stroke()
    }
    ctx.globalAlpha = 0.09
    current(0, 2.25, '#2887ff')
    ctx.globalAlpha = 0.18
    current(0, 1.953, '#2887ff')
    ctx.globalAlpha = 0.41
    current(0, 1.72, '#20ccff')
    ctx.globalAlpha = 1
    current(0, 1.52, '#57eeff')
    current(0, 1.41, '#0cc9ff')
    current(0, 1.23, '#0b9ffb')
    current(0, 0.87, '#1378ef')
    ctx.globalAlpha = 0.335
    for (const f of [-0.4, 0, 0.4]) current(f, 0.18, '#07e2ff', 0.141)
    ctx.globalAlpha = 0.635
    for (const f of [-0.6, -0.19, 0.23, 0.59]) current(f, 0.056, '#89ffff', 0.183)
    ctx.fillStyle = '#ffffff'
    points.forEach(({ p, normal }, i) => {
      const r = (0.4 + 0.6 * Math.sin(i * 3.5 + time * 2.3)) * 0.124 * px
      if (r <= 0) return
      const x = p.x + normal.x * Math.sin(i * 0.541), y = p.y + normal.y * Math.sin(i * 0.541)
      ctx.globalAlpha = 1 - focus * Math.min(1, Math.hypot(x - vessel.x, y - vessel.y) / (8 * px))
      ctx.fillRect(x - r / 2, y - 0.74, r, 1.48)
      ctx.fillRect(x - 0.74, y - r / 2, 1.48, r)
    })
    const items = nodes.map((node, id) => ({ id, point: project(node.position) }))
    items.push({ id: nodes.length, point: vessel })
    hits = []
    items.sort((a, b) => b.point.z - a.point.z).forEach(({ id, point: { x, y } }) => {
      if (id === nodes.length) {
        const size = px * boat.scale.x
        ctx.globalAlpha = 1
        if (hull.naturalWidth) ctx.drawImage(hull, x - size * 1.725, y - size * (2.793 + Math.sin(time * 2.558) * 0.048), size * 3.45, size * 3.45)
        return
      }
      if (opacity[id] < 0.02) return
      const [normal, lit] = images[id]
      const pic = selected === id && lit.naturalWidth ? lit : normal
      const size = px * (hovered === id ? 8.993 : 8.8)
      ctx.globalAlpha = opacity[id]
      if (pic.naturalWidth) ctx.drawImage(pic, x - size / 2, y - size / 2, size, size)
      hits.unshift({ x, y, id, radius: px })
    })
    ctx.globalAlpha = 1
  }
  return {
    draw,
    hit(x: number, y: number) {
      const sx = (1 + x) * canvas.width / 2, sy = (1 - y) * canvas.height / 2
      return hits.find(h => Math.hypot((sx - h.x) / 3.471, (sy - h.y + h.radius * 0.36) / 2.956) < h.radius)?.id ?? -1
    },
  }
}
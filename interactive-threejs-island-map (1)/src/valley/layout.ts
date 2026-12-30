import { harbor, type Waypoint } from './river'

type Site = [number, number]

export function layout(width: number, height: number) {
  const ratio = width / height
  const portrait = ratio < 1.04
  const narrow = width <= 690
  const header = narrow ? (height < 720 ? 120 : 84 + 1.76 * Math.min(48, width * 0.0953, height * 0.0481)) : Math.max(108, height * 0.117)
  const footer = narrow ? Math.min(91, height * 0.154) : Math.max(83, height * 0.105)
  const room = Math.max(height * 0.52, height - header - footer)
  const units = portrait ? Math.max(22.974 * height / room, 16.75 / ratio) : Math.max(26, 40 / ratio)
  const pixels = height / units
  let sites: Site[]
  let waypoints: Waypoint[]

  if (portrait) {
    const lower = units - 2 * (footer / pixels + 3.025)
    const upper = -units + 2 * (header / pixels + 3.947)
    const step = (lower - upper) / 11
    sites = [
      [0, lower - step], [0, lower - step * 2], [0, lower - step * 3],
      [0, lower - step * 4], [0, lower - step * 5], [0, lower - step * 6],
      [0, lower - step * 7], [0, lower - step * 8], [0, lower - step * 9], [0, lower - step * 10],
    ]
    waypoints = [
      [0, lower, harbor],
      [0, lower - step, 0], [0, lower - step * 2, 1], [0, lower - step * 3, 2],
      [0, lower - step * 4, 3], [0, lower - step * 5, 4], [0, lower - step * 6, 5],
      [0, lower - step * 7, 6], [0, lower - step * 8, 7], [0, lower - step * 9, 8],
      [0, lower - step * 10, 9],
    ]
  } else {
    const sx = Math.min(1.25, Math.max(1, (units * ratio) / 40))
    const sz = Math.min(1.25, Math.max(1, units / 26))
    const lower = 10.8 * sz
    const upper = -10.8 * sz
    const step = (upper - lower) / 9
    sites = [
      [0, lower], [0, lower + step], [0, lower + step * 2],
      [0, lower + step * 3], [0, lower + step * 4],
      [0, lower + step * 5], [0, lower + step * 6],
      [0, lower + step * 7], [0, lower + step * 8], [0, upper],
    ]
    waypoints = [
      [0, lower + 3.2 * sz, harbor],
      [0, lower, 0], [0, lower + step, 1], [0, lower + step * 2, 2],
      [0, lower + step * 3, 3], [0, lower + step * 4, 4],
      [0, lower + step * 5, 5], [0, lower + step * 6, 6],
      [0, lower + step * 7, 7], [0, lower + step * 8, 8], [0, upper, 9],
    ]
  }
  return { units, pixels, portrait, sites, waypoints, header }
}

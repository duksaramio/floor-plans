import type { FloorPage, Opening, UnitSystem, Wall, WallKind } from '../types/floorplan'

const FEET_TO_METERS = 0.3048
const SQFT_TO_SQM = 0.09290304

export function formatLength(feet: number, units: UnitSystem): string {
  const safe = Math.max(0, feet)
  if (units === 'metric') {
    return `${(safe * FEET_TO_METERS).toFixed(2)} m`
  }
  const totalInches = Math.round(safe * 12)
  const ft = Math.floor(totalInches / 12)
  const inches = totalInches % 12
  if (inches === 0) return `${ft}'`
  return `${ft}' ${inches}"`
}

export function formatArea(sqFt: number, units: UnitSystem): string {
  const safe = Math.max(0, sqFt)
  if (units === 'metric') {
    return `${(safe * SQFT_TO_SQM).toFixed(1)} m²`
  }
  return `${Math.round(safe).toLocaleString('en-US')} sq ft`
}

export function formatCoord(feet: number, units: UnitSystem): string {
  if (units === 'metric') {
    return `${(feet * FEET_TO_METERS).toFixed(1)}m`
  }
  return `${Math.round(feet)}'`
}

export function snapValue(value: number, step: number, enabled: boolean): number {
  if (!enabled || step <= 0) return Math.round(value * 100) / 100
  return Math.round(value / step) * step
}

export function wallLength(wall: Pick<Wall, 'x1' | 'y1' | 'x2' | 'y2'>): number {
  return Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1)
}

export function wallThicknessFt(kind: WallKind): number {
  switch (kind) {
    case 'exterior-8':
      return 8 / 12
    case 'exterior-6':
      return 6 / 12
    case 'interior-4':
      return 4 / 12
  }
}

export function computeTotalArea(page: FloorPage): number {
  return page.rooms.reduce((sum, room) => {
    if (room.dashed || room.excludeFromArea) return sum
    return sum + room.width * room.height
  }, 0)
}

export function computePageBounds(page: FloorPage): {
  minX: number
  minY: number
  maxX: number
  maxY: number
} {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  const expand = (x: number, y: number) => {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }

  for (const w of page.walls) {
    expand(w.x1, w.y1)
    expand(w.x2, w.y2)
  }
  for (const r of page.rooms) {
    expand(r.x, r.y)
    expand(r.x + r.width, r.y + r.height)
  }
  for (const o of page.openings) {
    expand(o.x - o.width / 2, o.y - 2)
    expand(o.x + o.width / 2, o.y + 2)
  }
  for (const f of page.fixtures) {
    expand(f.x, f.y)
    expand(f.x + f.width, f.y + f.height)
  }
  for (const n of page.notes) {
    expand(n.x, n.y)
  }
  for (const m of page.measurements) {
    expand(m.x1, m.y1)
    expand(m.x2, m.y2)
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 48, maxY: 36 }
  }

  return { minX, minY, maxX, maxY }
}

export function snapEndpoint(
  x: number,
  y: number,
  walls: Wall[],
  snapEnabled: boolean,
  gridStep: number,
  thresholdFt = 0.75,
): { x: number; y: number; snappedToWall: boolean } {
  let bestDist = thresholdFt
  let bestX = x
  let bestY = y
  let snappedToWall = false

  for (const w of walls) {
    const pts: Array<[number, number]> = [
      [w.x1, w.y1],
      [w.x2, w.y2],
    ]
    for (const [px, py] of pts) {
      const d = Math.hypot(x - px, y - py)
      if (d < bestDist) {
        bestDist = d
        bestX = px
        bestY = py
        snappedToWall = true
      }
    }
  }

  if (snappedToWall) {
    return { x: bestX, y: bestY, snappedToWall: true }
  }

  return {
    x: snapValue(x, gridStep, snapEnabled),
    y: snapValue(y, gridStep, snapEnabled),
    snappedToWall: false,
  }
}

export function projectPointOntoNearestWall(
  x: number,
  y: number,
  walls: Wall[],
  maxDistanceFt = 2.5,
): Pick<Opening, 'x' | 'y' | 'rotation'> | null {
  let bestDist = maxDistanceFt
  let best: Pick<Opening, 'x' | 'y' | 'rotation'> | null = null

  for (const w of walls) {
    const dx = w.x2 - w.x1
    const dy = w.y2 - w.y1
    const lenSq = dx * dx + dy * dy
    if (lenSq < 0.01) continue
    const t = Math.max(0.05, Math.min(0.95, ((x - w.x1) * dx + (y - w.y1) * dy) / lenSq))
    const px = w.x1 + t * dx
    const py = w.y1 + t * dy
    const d = Math.hypot(x - px, y - py)
    if (d < bestDist) {
      bestDist = d
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI
      best = { x: px, y: py, rotation: Math.round(deg / 15) * 15 }
    }
  }

  return best
}

export function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

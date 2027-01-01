import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PIXELS_PER_FOOT, type FloorPlanDocument } from '../types/floorplan'
import { computePageBounds, computeTotalArea, formatArea, formatLength } from './units'
import { getActivePage } from '../state/floorplan-reducer'
import { OpeningGlyph, FixtureGlyph } from '../components/symbols/SymbolGlyph'

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function serializeFloorPlanSvg(doc: FloorPlanDocument): string {
  const page = getActivePage(doc)
  const bounds = computePageBounds(page)
  const pad = 4
  const vx = (bounds.minX - pad) * PIXELS_PER_FOOT
  const vy = (bounds.minY - pad) * PIXELS_PER_FOOT
  const vw = (bounds.maxX - bounds.minX + pad * 2) * PIXELS_PER_FOOT
  const vh = (bounds.maxY - bounds.minY + pad * 2) * PIXELS_PER_FOOT

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${Math.round(vw)}" height="${Math.round(vh)}">`,
  )
  parts.push(`<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#ffffff" />`)

  for (const room of page.rooms) {
    const rx = room.x * PIXELS_PER_FOOT
    const ry = room.y * PIXELS_PER_FOOT
    const rw = room.width * PIXELS_PER_FOOT
    const rh = room.height * PIXELS_PER_FOOT
    parts.push(
      `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${escapeXml(room.fill)}" stroke="${room.dashed ? '#475569' : 'none'}" stroke-width="${room.dashed ? 1.5 : 0}" ${room.dashed ? 'stroke-dasharray="6 4"' : ''} />`,
    )
    const cx = rx + rw / 2
    const cy = ry + rh / 2
    parts.push(
      `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#0f172a">${escapeXml(room.name)}</text>`,
    )
    if (doc.showDimensions && room.showDimensions !== false) {
      const dim = `${formatLength(room.width, doc.units)} x ${formatLength(room.height, doc.units)}`
      parts.push(
        `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#334155">${escapeXml(dim)}</text>`,
      )
    }
  }

  for (const wall of page.walls) {
    parts.push(
      `<line x1="${wall.x1 * PIXELS_PER_FOOT}" y1="${wall.y1 * PIXELS_PER_FOOT}" x2="${wall.x2 * PIXELS_PER_FOOT}" y2="${wall.y2 * PIXELS_PER_FOOT}" stroke="#0f172a" stroke-width="${Math.max(2, wall.thickness * PIXELS_PER_FOOT)}" stroke-linecap="square" />`,
    )
  }

  for (const op of page.openings) {
    const cx = op.x * PIXELS_PER_FOOT
    const cy = op.y * PIXELS_PER_FOOT
    const wPx = op.width * PIXELS_PER_FOOT
    const sx = op.flip ? -1 : 1
    const glyphMarkup = renderToStaticMarkup(
      createElement(OpeningGlyph, { kind: op.kind, widthPx: wPx }),
    )
    parts.push(`<g transform="translate(${cx} ${cy}) rotate(${op.rotation}) scale(1 ${sx})">${glyphMarkup}</g>`)
  }

  for (const fx of page.fixtures) {
    const cx = (fx.x + fx.width / 2) * PIXELS_PER_FOOT
    const cy = (fx.y + fx.height / 2) * PIXELS_PER_FOOT
    const wPx = fx.width * PIXELS_PER_FOOT
    const hPx = fx.height * PIXELS_PER_FOOT
    const sx = fx.flip ? -1 : 1
    const glyphMarkup = renderToStaticMarkup(
      createElement(FixtureGlyph, { kind: fx.kind, widthPx: wPx, heightPx: hPx }),
    )
    parts.push(
      `<g transform="translate(${cx} ${cy}) rotate(${fx.rotation}) scale(${sx} 1) translate(${-wPx / 2} ${-hPx / 2})">${glyphMarkup}</g>`,
    )
  }

  for (const note of page.notes) {
    parts.push(
      `<text x="${note.x * PIXELS_PER_FOOT}" y="${note.y * PIXELS_PER_FOOT}" font-family="Arial, sans-serif" font-size="${note.fontSize}" font-weight="${note.bold ? 700 : 400}" fill="${escapeXml(note.color)}">${escapeXml(note.text)}</text>`,
    )
  }

  const totalArea = computeTotalArea(page)
  if (totalArea > 0) {
    parts.push(
      `<text x="${vx + 16}" y="${vy + vh - 16}" font-family="Arial, sans-serif" font-size="12" fill="#475569">${escapeXml(doc.title)} · ${escapeXml(page.name)} · ${escapeXml(formatArea(totalArea, doc.units))}</text>`,
    )
  }

  parts.push('</svg>')
  return parts.join('\n')
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 500)
}

function safeFileName(title: string, ext: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'floor-plan'
  return `${slug}.${ext}`
}

export function downloadSvg(doc: FloorPlanDocument): void {
  const svg = serializeFloorPlanSvg(doc)
  triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), safeFileName(doc.title, 'svg'))
}

export function downloadJson(doc: FloorPlanDocument): void {
  const json = JSON.stringify(doc, null, 2)
  triggerDownload(new Blob([json], { type: 'application/json' }), safeFileName(doc.title, 'json'))
}

export function downloadPng(doc: FloorPlanDocument): Promise<void> {
  return new Promise((resolve, reject) => {
    const svg = serializeFloorPlanSvg(doc)
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const scale = 2
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(800, img.width * scale)
      canvas.height = Math.max(600, img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('Could not create canvas context'))
        return
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          reject(new Error('Failed to export PNG'))
          return
        }
        triggerDownload(pngBlob, safeFileName(doc.title, 'png'))
        resolve()
      }, 'image/png')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to render SVG image'))
    }
    img.src = url
  })
}

export function parseImportedJson(raw: string): FloorPlanDocument | null {
  try {
    const parsed = JSON.parse(raw) as FloorPlanDocument
    if (!parsed || typeof parsed !== 'object') return null
    if (!Array.isArray(parsed.pages) || parsed.pages.length === 0) return null
    if (!Array.isArray(parsed.layers) || parsed.layers.length === 0) return null
    return parsed
  } catch {
    return null
  }
}

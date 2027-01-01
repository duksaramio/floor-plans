import { PIXELS_PER_FOOT, type UnitSystem } from '../../types/floorplan'
import { formatCoord } from '../../lib/units'

type RulersProps = {
  width: number
  height: number
  panX: number
  panY: number
  zoom: number
  units: UnitSystem
  cursorWorld: { x: number; y: number } | null
}

function chooseMajorStep(zoom: number): number {
  const pxPerFt = PIXELS_PER_FOOT * zoom
  if (pxPerFt < 6) return 16
  if (pxPerFt < 11) return 12
  if (pxPerFt < 20) return 4
  if (pxPerFt < 40) return 2
  return 1
}

export function HorizontalRuler({
  width,
  panX,
  zoom,
  units,
  cursorWorld,
}: Omit<RulersProps, 'height' | 'panY'>) {
  const effectiveWidth = Math.max(200, width)
  const scale = PIXELS_PER_FOOT * zoom
  const major = chooseMajorStep(zoom)
  const minor = major >= 4 ? major / 4 : major / 2
  const startFt = Math.floor((-panX / scale) / minor) * minor
  const endFt = Math.ceil(((effectiveWidth - panX) / scale) / minor) * minor

  const ticks: Array<{ ft: number; x: number; isMajor: boolean }> = []
  for (let ft = startFt; ft <= endFt; ft += minor) {
    const rounded = Math.round(ft * 100) / 100
    const isMajor = Math.abs(rounded % major) < 0.001
    ticks.push({ ft: rounded, x: panX + rounded * scale, isMajor })
  }

  return (
    <svg className="ruler ruler-h" width="100%" height={22} aria-hidden="true">
      {ticks.map((t) => (
        <g key={t.ft} transform={`translate(${t.x} 0)`}>
          <line
            x1={0}
            y1={t.isMajor ? 6 : 15}
            x2={0}
            y2={22}
            className={t.isMajor ? 'ruler-tick-major' : 'ruler-tick-minor'}
          />
          {t.isMajor && (
            <text x={3} y={13} className="ruler-label">
              {formatCoord(t.ft, units)}
            </text>
          )}
        </g>
      ))}
      {cursorWorld && (
        <line
          x1={panX + cursorWorld.x * scale}
          y1={0}
          x2={panX + cursorWorld.x * scale}
          y2={22}
          className="ruler-cursor"
        />
      )}
    </svg>
  )
}

export function VerticalRuler({
  height,
  panY,
  zoom,
  units,
  cursorWorld,
}: Omit<RulersProps, 'width' | 'panX'>) {
  const effectiveHeight = Math.max(200, height)
  const scale = PIXELS_PER_FOOT * zoom
  const major = chooseMajorStep(zoom)
  const minor = major >= 4 ? major / 4 : major / 2
  const startFt = Math.floor((-panY / scale) / minor) * minor
  const endFt = Math.ceil(((effectiveHeight - panY) / scale) / minor) * minor

  const ticks: Array<{ ft: number; y: number; isMajor: boolean }> = []
  for (let ft = startFt; ft <= endFt; ft += minor) {
    const rounded = Math.round(ft * 100) / 100
    const isMajor = Math.abs(rounded % major) < 0.001
    ticks.push({ ft: rounded, y: panY + rounded * scale, isMajor })
  }

  return (
    <svg className="ruler ruler-v" width={26} height="100%" aria-hidden="true">
      {ticks.map((t) => (
        <g key={t.ft} transform={`translate(0 ${t.y})`}>
          <line
            x1={t.isMajor ? 14 : 20}
            y1={0}
            x2={26}
            y2={0}
            className={t.isMajor ? 'ruler-tick-major' : 'ruler-tick-minor'}
          />
          {t.isMajor && (
            <text
              x={10}
              y={-3}
              transform="rotate(-90 10 -3)"
              dominantBaseline="central"
              className="ruler-label"
            >
              {formatCoord(t.ft, units)}
            </text>
          )}
        </g>
      ))}
      {cursorWorld && (
        <line
          x1={0}
          y1={panY + cursorWorld.y * scale}
          x2={26}
          y2={panY + cursorWorld.y * scale}
          className="ruler-cursor"
        />
      )}
    </svg>
  )
}

import { PIXELS_PER_FOOT, type FloorPage } from '../../types/floorplan'
import { computePageBounds } from '../../lib/units'

type MinimapProps = {
  page: FloorPage
  viewportWidth: number
  viewportHeight: number
  panX: number
  panY: number
  zoom: number
  onPanToWorld: (worldX: number, worldY: number) => void
}

export function Minimap({
  page,
  viewportWidth,
  viewportHeight,
  panX,
  panY,
  zoom,
  onPanToWorld,
}: MinimapProps) {
  const bounds = computePageBounds(page)
  const pad = 6
  const minX = bounds.minX - pad
  const minY = bounds.minY - pad
  const width = Math.max(20, bounds.maxX - bounds.minX + pad * 2)
  const height = Math.max(20, bounds.maxY - bounds.minY + pad * 2)

  const scale = PIXELS_PER_FOOT * zoom
  const vpX = -panX / scale
  const vpY = -panY / scale
  const vpW = viewportWidth / scale
  const vpH = viewportHeight / scale

  const handleClick = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const rx = (event.clientX - rect.left) / rect.width
    const ry = (event.clientY - rect.top) / rect.height
    const worldX = minX + rx * width
    const worldY = minY + ry * height
    onPanToWorld(worldX, worldY)
  }

  return (
    <div className="minimap" aria-label="Floor plan overview">
      <div className="minimap-header">Overview</div>
      <svg
        viewBox={`${minX} ${minY} ${width} ${height}`}
        className="minimap-svg"
        onClick={handleClick}
      >
        <rect x={minX} y={minY} width={width} height={height} fill="#ffffff" />
        {page.rooms.map((rm) => (
          <rect
            key={rm.id}
            x={rm.x}
            y={rm.y}
            width={rm.width}
            height={rm.height}
            fill={rm.dashed ? 'none' : '#e2e8f0'}
            stroke="#94a3b8"
            strokeWidth={0.35}
            strokeDasharray={rm.dashed ? '1 1' : undefined}
          />
        ))}
        {page.walls.map((w) => (
          <line
            key={w.id}
            x1={w.x1}
            y1={w.y1}
            x2={w.x2}
            y2={w.y2}
            stroke="#0f172a"
            strokeWidth={Math.max(0.5, w.thickness)}
            strokeLinecap="square"
          />
        ))}
        <rect
          x={vpX}
          y={vpY}
          width={Math.max(2, vpW)}
          height={Math.max(2, vpH)}
          fill="rgba(29, 78, 216, 0.12)"
          stroke="#1d4ed8"
          strokeWidth={0.6}
        />
      </svg>
    </div>
  )
}

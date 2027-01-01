import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Tabs, TabsIndicator, TabsList, TabsTab } from '@ui-sdk/react/tabs'
import { PlusIcon, Trash2Icon } from 'lucide-react'
import {
  PIXELS_PER_FOOT,
  type FloorPlanDocument,
  type OpeningKind,
  type SelectionItem,
  type SymbolDragPayload,
  type ToolMode,
  type WallKind,
} from '../../types/floorplan'
import type { FloorPlanAction } from '../../state/floorplan-reducer'
import { getActivePage } from '../../state/floorplan-reducer'
import {
  createId,
  formatLength,
  projectPointOntoNearestWall,
  snapEndpoint,
  snapValue,
  wallLength,
  wallThicknessFt,
} from '../../lib/units'
import { FixtureGlyph, OpeningGlyph } from '../symbols/SymbolGlyph'
import { HorizontalRuler, VerticalRuler } from './Rulers'
import { Minimap } from './Minimap'

type DragState =
  | { mode: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
  | {
      mode: 'wall-draw'
      x1: number
      y1: number
      x2: number
      y2: number
    }
  | {
      mode: 'room-draw'
      x1: number
      y1: number
      x2: number
      y2: number
    }
  | {
      mode: 'measure-draw'
      x1: number
      y1: number
      x2: number
      y2: number
    }
  | {
      mode: 'move-room'
      id: string
      startWx: number
      startWy: number
      origX: number
      origY: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'resize-room'
      id: string
      corner: 'se'
      origX: number
      origY: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'move-fixture'
      id: string
      startWx: number
      startWy: number
      origX: number
      origY: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'resize-fixture'
      id: string
      origX: number
      origY: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'rotate-fixture'
      id: string
      cx: number
      cy: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'move-opening'
      id: string
      startWx: number
      startWy: number
      origX: number
      origY: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'rotate-opening'
      id: string
      cx: number
      cy: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'move-wall'
      id: string
      startWx: number
      startWy: number
      origX1: number
      origY1: number
      origX2: number
      origY2: number
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'resize-wall-end'
      id: string
      end: 1 | 2
      snapshot: FloorPlanDocument
      moved: boolean
    }
  | {
      mode: 'move-note'
      id: string
      startWx: number
      startWy: number
      origX: number
      origY: number
      snapshot: FloorPlanDocument
      moved: boolean
    }

type FloorPlanCanvasProps = {
  doc: FloorPlanDocument
  selection: SelectionItem | null
  tool: ToolMode
  wallKind: WallKind
  openingKind: OpeningKind
  zoom: number
  panX: number
  panY: number
  showMinimap: boolean
  onZoomChange: (zoom: number) => void
  onPanChange: (x: number, y: number) => void
  onCursorWorldChange: (pt: { x: number; y: number } | null) => void
  onViewportSizeChange: (w: number, h: number) => void
  onSelect: (sel: SelectionItem | null) => void
  onDispatch: (action: FloorPlanAction) => void
  onRequestInspectLabel?: () => void
  onToast?: (msg: string) => void
}

function snapWallAngle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  forceOrtho: boolean,
): { x: number; y: number } {
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.hypot(dx, dy)
  if (dist < 0.05) return { x: x2, y: y2 }
  const angle = Math.atan2(dy, dx)
  const step = forceOrtho ? Math.PI / 4 : Math.PI / 2
  const nearest = Math.round(angle / step) * step
  if (forceOrtho || Math.abs(angle - nearest) < 0.1) {
    return {
      x: x1 + Math.cos(nearest) * dist,
      y: y1 + Math.sin(nearest) * dist,
    }
  }
  return { x: x2, y: y2 }
}

export function FloorPlanCanvas({
  doc,
  selection,
  tool,
  wallKind,
  openingKind,
  zoom,
  panX,
  panY,
  showMinimap,
  onZoomChange,
  onPanChange,
  onCursorWorldChange,
  onViewportSizeChange,
  onSelect,
  onDispatch,
  onRequestInspectLabel,
  onToast,
}: FloorPlanCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ width: 900, height: 600 })
  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [spacePanning, setSpacePanning] = useState(false)

  const page = getActivePage(doc)
  const scale = PIXELS_PER_FOOT * zoom

  const visibleLayerIds = new Set(doc.layers.filter((l) => l.visible).map((l) => l.id))
  const lockedLayerIds = new Set(doc.layers.filter((l) => l.locked).map((l) => l.id))

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      const w = Math.max(100, Math.round(rect.width))
      const h = Math.max(100, Math.round(rect.height))
      setSize({ width: w, height: h })
      onViewportSizeChange(w, h)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onViewportSizeChange])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (e.code === 'Space' && !e.repeat) {
        setSpacePanning(true)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePanning(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return { x: 0, y: 0 }
      return {
        x: (clientX - rect.left - panX) / scale,
        y: (clientY - rect.top - panY) / scale,
      }
    },
    [panX, panY, scale],
  )

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
        const rect = containerRef.current?.getBoundingClientRect()
        if (!rect) return
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1
        const nextZoom = Math.max(0.2, Math.min(3, Math.round(zoom * factor * 100) / 100))
        const px = e.clientX - rect.left
        const py = e.clientY - rect.top
        const wx = (px - panX) / (PIXELS_PER_FOOT * zoom)
        const wy = (py - panY) / (PIXELS_PER_FOOT * zoom)
        const nextScale = PIXELS_PER_FOOT * nextZoom
        onZoomChange(nextZoom)
        onPanChange(px - wx * nextScale, py - wy * nextScale)
      }
    }
    svg.addEventListener('wheel', handleNativeWheel, { passive: false })
    return () => svg.removeEventListener('wheel', handleNativeWheel)
  }, [onPanChange, onZoomChange, panX, panY, zoom])

  const startPointerCapture = (e: React.PointerEvent<Element>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Synthetic pointer events in tests may not support capture
    }
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || tool === 'pan' || spacePanning) {
      e.preventDefault()
      startPointerCapture(e)
      setDrag({
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: panX,
        origPanY: panY,
      })
      return
    }

    if (e.button !== 0) return
    const raw = clientToWorld(e.clientX, e.clientY)

    if (tool === 'wall') {
      const snapped = snapEndpoint(raw.x, raw.y, page.walls, doc.snapToGrid, doc.gridStep)
      startPointerCapture(e)
      setDrag({
        mode: 'wall-draw',
        x1: snapped.x,
        y1: snapped.y,
        x2: snapped.x,
        y2: snapped.y,
      })
      return
    }

    if (tool === 'room') {
      const x = snapValue(raw.x, doc.gridStep, doc.snapToGrid)
      const y = snapValue(raw.y, doc.gridStep, doc.snapToGrid)
      startPointerCapture(e)
      setDrag({ mode: 'room-draw', x1: x, y1: y, x2: x, y2: y })
      return
    }

    if (tool === 'measure') {
      const snapped = snapEndpoint(raw.x, raw.y, page.walls, doc.snapToGrid, doc.gridStep)
      startPointerCapture(e)
      setDrag({
        mode: 'measure-draw',
        x1: snapped.x,
        y1: snapped.y,
        x2: snapped.x,
        y2: snapped.y,
      })
      return
    }

    if (tool === 'opening') {
      const snappedToWall = projectPointOntoNearestWall(raw.x, raw.y, page.walls, 4)
      const ox = snappedToWall ? snappedToWall.x : snapValue(raw.x, doc.gridStep, doc.snapToGrid)
      const oy = snappedToWall ? snappedToWall.y : snapValue(raw.y, doc.gridStep, doc.snapToGrid)
      const rot = snappedToWall ? snappedToWall.rotation : 0
      const defaultW = openingKind === 'door-garage' ? 16 : openingKind === 'door-sliding' ? 6 : openingKind === 'door-double' ? 5 : openingKind === 'window' ? 4 : 3
      onDispatch({
        type: 'ADD_OPENING',
        opening: {
          id: createId('op'),
          kind: openingKind,
          x: ox,
          y: oy,
          width: defaultW,
          rotation: rot,
          flip: false,
          layerId: doc.activeLayerId,
        },
      })
      onToast?.(snappedToWall ? 'Placed opening snapped to wall' : 'Placed opening on canvas')
      return
    }

    if (tool === 'text') {
      const tx = snapValue(raw.x, doc.gridStep, doc.snapToGrid)
      const ty = snapValue(raw.y, doc.gridStep, doc.snapToGrid)
      onDispatch({
        type: 'ADD_NOTE',
        note: {
          id: createId('note'),
          text: 'Label',
          x: tx,
          y: ty,
          fontSize: 13,
          bold: false,
          color: '#0f172a',
          layerId: 'layer-annotations',
        },
      })
      onRequestInspectLabel?.()
      return
    }

    onSelect(null)
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const raw = clientToWorld(e.clientX, e.clientY)
    setCursorWorld(raw)
    onCursorWorldChange(raw)

    if (!drag) return

    if (drag.mode === 'pan') {
      onPanChange(drag.origPanX + (e.clientX - drag.startX), drag.origPanY + (e.clientY - drag.startY))
      return
    }

    if (drag.mode === 'wall-draw') {
      const snapped = snapEndpoint(raw.x, raw.y, page.walls, doc.snapToGrid, doc.gridStep)
      const angled = snapped.snappedToWall
        ? snapped
        : snapWallAngle(drag.x1, drag.y1, snapped.x, snapped.y, e.shiftKey)
      setDrag({ ...drag, x2: angled.x, y2: angled.y })
      return
    }

    if (drag.mode === 'room-draw') {
      const x = snapValue(raw.x, doc.gridStep, doc.snapToGrid)
      const y = snapValue(raw.y, doc.gridStep, doc.snapToGrid)
      setDrag({ ...drag, x2: x, y2: y })
      return
    }

    if (drag.mode === 'measure-draw') {
      const snapped = snapEndpoint(raw.x, raw.y, page.walls, doc.snapToGrid, doc.gridStep)
      setDrag({ ...drag, x2: snapped.x, y2: snapped.y })
      return
    }

    if (drag.mode === 'move-room') {
      const nx = snapValue(drag.origX + (raw.x - drag.startWx), doc.gridStep, doc.snapToGrid)
      const ny = snapValue(drag.origY + (raw.y - drag.startWy), doc.gridStep, doc.snapToGrid)
      setDrag({ ...drag, moved: true })
      onDispatch({ type: 'UPDATE_ROOM', id: drag.id, patch: { x: nx, y: ny } })
      return
    }

    if (drag.mode === 'resize-room') {
      const nw = Math.max(2, snapValue(raw.x - drag.origX, doc.gridStep, doc.snapToGrid))
      const nh = Math.max(2, snapValue(raw.y - drag.origY, doc.gridStep, doc.snapToGrid))
      setDrag({ ...drag, moved: true })
      onDispatch({ type: 'UPDATE_ROOM', id: drag.id, patch: { width: nw, height: nh } })
      return
    }

    if (drag.mode === 'move-fixture') {
      const nx = snapValue(drag.origX + (raw.x - drag.startWx), 0.25, doc.snapToGrid)
      const ny = snapValue(drag.origY + (raw.y - drag.startWy), 0.25, doc.snapToGrid)
      setDrag({ ...drag, moved: true })
      onDispatch({ type: 'UPDATE_FIXTURE', id: drag.id, patch: { x: nx, y: ny } })
      return
    }

    if (drag.mode === 'resize-fixture') {
      const nw = Math.max(1, snapValue(raw.x - drag.origX, 0.25, doc.snapToGrid))
      const nh = Math.max(1, snapValue(raw.y - drag.origY, 0.25, doc.snapToGrid))
      setDrag({ ...drag, moved: true })
      onDispatch({ type: 'UPDATE_FIXTURE', id: drag.id, patch: { width: nw, height: nh } })
      return
    }

    if (drag.mode === 'rotate-fixture') {
      const deg = (Math.atan2(raw.y - drag.cy, raw.x - drag.cx) * 180) / Math.PI + 90
      const step = e.shiftKey ? 45 : 15
      const snappedDeg = (Math.round(deg / step) * step + 360) % 360
      setDrag({ ...drag, moved: true })
      onDispatch({ type: 'UPDATE_FIXTURE', id: drag.id, patch: { rotation: snappedDeg } })
      return
    }

    if (drag.mode === 'move-opening') {
      const targetX = drag.origX + (raw.x - drag.startWx)
      const targetY = drag.origY + (raw.y - drag.startWy)
      const wallSnap = projectPointOntoNearestWall(targetX, targetY, page.walls, 1.5)
      setDrag({ ...drag, moved: true })
      if (wallSnap) {
        onDispatch({
          type: 'UPDATE_OPENING',
          id: drag.id,
          patch: { x: wallSnap.x, y: wallSnap.y, rotation: wallSnap.rotation },
        })
      } else {
        onDispatch({
          type: 'UPDATE_OPENING',
          id: drag.id,
          patch: {
            x: snapValue(targetX, 0.25, doc.snapToGrid),
            y: snapValue(targetY, 0.25, doc.snapToGrid),
          },
        })
      }
      return
    }

    if (drag.mode === 'rotate-opening') {
      const deg = (Math.atan2(raw.y - drag.cy, raw.x - drag.cx) * 180) / Math.PI + 90
      const step = e.shiftKey ? 45 : 15
      const snappedDeg = (Math.round(deg / step) * step + 360) % 360
      setDrag({ ...drag, moved: true })
      onDispatch({ type: 'UPDATE_OPENING', id: drag.id, patch: { rotation: snappedDeg } })
      return
    }

    if (drag.mode === 'move-wall') {
      const dx = snapValue(raw.x - drag.startWx, doc.gridStep, doc.snapToGrid)
      const dy = snapValue(raw.y - drag.startWy, doc.gridStep, doc.snapToGrid)
      setDrag({ ...drag, moved: true })
      onDispatch({
        type: 'UPDATE_WALL',
        id: drag.id,
        patch: {
          x1: drag.origX1 + dx,
          y1: drag.origY1 + dy,
          x2: drag.origX2 + dx,
          y2: drag.origY2 + dy,
        },
      })
      return
    }

    if (drag.mode === 'resize-wall-end') {
      const otherWalls = page.walls.filter((w) => w.id !== drag.id)
      const snapped = snapEndpoint(raw.x, raw.y, otherWalls, doc.snapToGrid, doc.gridStep)
      setDrag({ ...drag, moved: true })
      onDispatch({
        type: 'UPDATE_WALL',
        id: drag.id,
        patch: drag.end === 1 ? { x1: snapped.x, y1: snapped.y } : { x2: snapped.x, y2: snapped.y },
      })
      return
    }

    if (drag.mode === 'move-note') {
      const nx = snapValue(drag.origX + (raw.x - drag.startWx), 0.25, doc.snapToGrid)
      const ny = snapValue(drag.origY + (raw.y - drag.startWy), 0.25, doc.snapToGrid)
      setDrag({ ...drag, moved: true })
      onDispatch({ type: 'UPDATE_NOTE', id: drag.id, patch: { x: nx, y: ny } })
    }
  }

  const handlePointerUp = () => {
    if (!drag) return
    if (drag.mode === 'wall-draw') {
      if (Math.hypot(drag.x2 - drag.x1, drag.y2 - drag.y1) >= 0.5) {
        onDispatch({
          type: 'ADD_WALL',
          wall: {
            id: createId('wall'),
            x1: drag.x1,
            y1: drag.y1,
            x2: drag.x2,
            y2: drag.y2,
            kind: wallKind,
            thickness: wallThicknessFt(wallKind),
            layerId: doc.activeLayerId,
          },
        })
      }
    } else if (drag.mode === 'room-draw') {
      const rx = Math.min(drag.x1, drag.x2)
      const ry = Math.min(drag.y1, drag.y2)
      const rw = Math.abs(drag.x2 - drag.x1)
      const rh = Math.abs(drag.y2 - drag.y1)
      if (rw >= 2 && rh >= 2) {
        onDispatch({
          type: 'ADD_ROOM',
          room: {
            id: createId('rm'),
            name: `Room ${page.rooms.length + 1}`,
            x: rx,
            y: ry,
            width: rw,
            height: rh,
            fill: '#ffffff',
            showDimensions: true,
            layerId: doc.activeLayerId,
          },
        })
      }
    } else if (drag.mode === 'measure-draw') {
      if (Math.hypot(drag.x2 - drag.x1, drag.y2 - drag.y1) >= 0.5) {
        onDispatch({
          type: 'ADD_MEASUREMENT',
          measurement: {
            id: createId('meas'),
            x1: drag.x1,
            y1: drag.y1,
            x2: drag.x2,
            y2: drag.y2,
            layerId: 'layer-annotations',
          },
        })
      }
    } else if ('moved' in drag && drag.moved && 'snapshot' in drag) {
      onDispatch({ type: 'COMMIT_SNAPSHOT', snapshot: drag.snapshot })
    }
    setDrag(null)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const raw = e.dataTransfer.getData('application/floorcraft-symbol')
    if (!raw) return
    try {
      const payload = JSON.parse(raw) as SymbolDragPayload
      const pt = clientToWorld(e.clientX, e.clientY)
      if (payload.itemType === 'room') {
        const x = snapValue(pt.x - payload.defaultWidth / 2, doc.gridStep, doc.snapToGrid)
        const y = snapValue(pt.y - payload.defaultHeight / 2, doc.gridStep, doc.snapToGrid)
        onDispatch({
          type: 'ADD_ROOM',
          room: {
            id: createId('rm'),
            name: payload.dashed ? 'Open Zone' : `Room ${page.rooms.length + 1}`,
            x,
            y,
            width: payload.defaultWidth,
            height: payload.defaultHeight,
            fill: payload.dashed ? 'transparent' : '#ffffff',
            dashed: payload.dashed,
            showDimensions: true,
            layerId: doc.activeLayerId,
          },
        })
      } else if (payload.itemType === 'opening') {
        const wallSnap = projectPointOntoNearestWall(pt.x, pt.y, page.walls, 4)
        onDispatch({
          type: 'ADD_OPENING',
          opening: {
            id: createId('op'),
            kind: payload.kind,
            x: wallSnap ? wallSnap.x : snapValue(pt.x, doc.gridStep, doc.snapToGrid),
            y: wallSnap ? wallSnap.y : snapValue(pt.y, doc.gridStep, doc.snapToGrid),
            width: payload.defaultWidth,
            rotation: wallSnap ? wallSnap.rotation : 0,
            flip: false,
            layerId: doc.activeLayerId,
          },
        })
      } else {
        const x = snapValue(pt.x - payload.defaultWidth / 2, 0.25, doc.snapToGrid)
        const y = snapValue(pt.y - payload.defaultHeight / 2, 0.25, doc.snapToGrid)
        onDispatch({
          type: 'ADD_FIXTURE',
          fixture: {
            id: createId('fx'),
            kind: payload.kind,
            label: payload.label,
            x,
            y,
            width: payload.defaultWidth,
            height: payload.defaultHeight,
            rotation: 0,
            flip: false,
            layerId: 'layer-fixtures',
          },
        })
      }
      onToast?.(`Added ${payload.label}`)
    } catch {
      // Ignore malformed drop payloads
    }
  }

  const handlePanToWorld = (wx: number, wy: number) => {
    onPanChange(size.width / 2 - wx * scale, size.height / 2 - wy * scale)
  }

  const isSelected = (kind: SelectionItem['kind'], id: string) =>
    selection?.kind === kind && selection.id === id

  const cursorClass =
    spacePanning || tool === 'pan'
      ? drag?.mode === 'pan'
        ? 'cursor-grabbing'
        : 'cursor-grab'
      : tool === 'select'
        ? 'cursor-default'
        : tool === 'text'
          ? 'cursor-text'
          : 'cursor-crosshair'

  const minorGridPx = doc.gridStep * PIXELS_PER_FOOT
  const majorGridPx = minorGridPx * 4

  const selectedRoom =
    selection?.kind === 'room' ? page.rooms.find((r) => r.id === selection.id) : null
  const selectedFixture =
    selection?.kind === 'fixture' ? page.fixtures.find((f) => f.id === selection.id) : null
  const selectedOpening =
    selection?.kind === 'opening' ? page.openings.find((o) => o.id === selection.id) : null
  const selectedWall =
    selection?.kind === 'wall' ? page.walls.find((w) => w.id === selection.id) : null

  return (
    <main className="canvas-column">
      <div className="page-tabs-bar">
        <Tabs
          value={doc.activePageId}
          onValueChange={(next) => {
            if (next) onDispatch({ type: 'SWITCH_PAGE', pageId: next })
          }}
          className="page-tabs"
        >
          <TabsList aria-label="Floor plan pages">
            {doc.pages.map((pg) => (
              <TabsTab key={pg.id} value={pg.id}>
                {pg.name}
              </TabsTab>
            ))}
            <TabsIndicator />
          </TabsList>
        </Tabs>
        <Button
          aria-label="Add floor page"
          className="page-action-btn"
          onClick={() => onDispatch({ type: 'ADD_PAGE' })}
        >
          <PlusIcon aria-hidden="true" />
        </Button>
        {doc.pages.length > 1 && (
          <Button
            aria-label="Delete current floor page"
            className="page-action-btn"
            onClick={() => onDispatch({ type: 'DELETE_PAGE', pageId: doc.activePageId })}
          >
            <Trash2Icon aria-hidden="true" />
          </Button>
        )}
        <div className="page-tabs-spacer" />
        <span className="scale-badge" aria-live="polite">
          Scale: 1 ft = {Math.round(scale)} px
        </span>
      </div>

      <div
        className={`canvas-shell ${doc.showRulers ? 'with-rulers' : ''}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        {doc.showRulers && (
          <>
            <div className="ruler-corner" aria-hidden="true" />
            <HorizontalRuler
              width={size.width}
              panX={panX}
              zoom={zoom}
              units={doc.units}
              cursorWorld={cursorWorld}
            />
            <VerticalRuler
              height={size.height}
              panY={panY}
              zoom={zoom}
              units={doc.units}
              cursorWorld={cursorWorld}
            />
          </>
        )}

        <div ref={containerRef} className="canvas-viewport">
          <svg
            ref={svgRef}
            className={`drafting-svg ${cursorClass}`}
            width="100%"
            height="100%"
            aria-label="Floor plan drafting canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              setCursorWorld(null)
              onCursorWorldChange(null)
            }}
          >
            <defs>
              <pattern
                id="grid-minor"
                width={minorGridPx}
                height={minorGridPx}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${minorGridPx} 0 L 0 0 0 ${minorGridPx}`}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth={0.75}
                />
              </pattern>
              <pattern
                id="grid-major"
                width={majorGridPx}
                height={majorGridPx}
                patternUnits="userSpaceOnUse"
              >
                <rect width={majorGridPx} height={majorGridPx} fill="url(#grid-minor)" />
                <path
                  d={`M ${majorGridPx} 0 L 0 0 0 ${majorGridPx}`}
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth={1}
                />
              </pattern>
            </defs>

            <rect width="100%" height="100%" fill="var(--canvas-bg)" />

            <g transform={`translate(${panX} ${panY}) scale(${zoom})`}>
              <rect
                x={-160}
                y={-160}
                width={2000}
                height={2000}
                fill="#ffffff"
                stroke="#94a3b8"
                strokeWidth={1 / zoom}
                className="sheet-rect"
              />
              {doc.showGrid && (
                <rect
                  x={-160}
                  y={-160}
                  width={2000}
                  height={2000}
                  fill="url(#grid-major)"
                  pointerEvents="none"
                />
              )}

              {page.rooms
                .filter((rm) => visibleLayerIds.has(rm.layerId))
                .map((rm) => {
                  const rx = rm.x * PIXELS_PER_FOOT
                  const ry = rm.y * PIXELS_PER_FOOT
                  const rw = rm.width * PIXELS_PER_FOOT
                  const rh = rm.height * PIXELS_PER_FOOT
                  const sel = isSelected('room', rm.id)
                  const locked = rm.locked || lockedLayerIds.has(rm.layerId)
                  return (
                    <g
                      key={rm.id}
                      data-room-id={rm.id}
                      onPointerDown={(e) => {
                        if (tool !== 'select' || spacePanning) return
                        e.stopPropagation()
                        onSelect({ kind: 'room', id: rm.id })
                        if (locked) return
                        const pt = clientToWorld(e.clientX, e.clientY)
                        setDrag({
                          mode: 'move-room',
                          id: rm.id,
                          startWx: pt.x,
                          startWy: pt.y,
                          origX: rm.x,
                          origY: rm.y,
                          snapshot: doc,
                          moved: false,
                        })
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation()
                        onSelect({ kind: 'room', id: rm.id })
                        onRequestInspectLabel?.()
                      }}
                    >
                      <rect
                        x={rx}
                        y={ry}
                        width={rw}
                        height={rh}
                        fill={rm.fill === 'transparent' ? 'rgba(241,245,249,0.22)' : rm.fill}
                        stroke={sel ? '#1d4ed8' : rm.dashed ? '#475569' : 'none'}
                        strokeWidth={sel ? 2 / zoom : rm.dashed ? 1.5 : 0}
                        strokeDasharray={rm.dashed ? '6 4' : undefined}
                      />
                      <text
                        x={rx + rw / 2}
                        y={ry + rh / 2 - (doc.showDimensions && rm.showDimensions !== false ? 5 : 0)}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontFamily="Arial, sans-serif"
                        fontSize={13}
                        fontWeight={600}
                        fill="#0f172a"
                        pointerEvents="none"
                      >
                        {rm.name}
                      </text>
                      {doc.showDimensions && rm.showDimensions !== false && (
                        <text
                          x={rx + rw / 2}
                          y={ry + rh / 2 + 11}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontFamily="Arial, sans-serif"
                          fontSize={11}
                          fill="#334155"
                          pointerEvents="none"
                        >
                          {formatLength(rm.width, doc.units)} x {formatLength(rm.height, doc.units)}
                        </text>
                      )}
                      {doc.showAreaLabels && !rm.dashed && rm.showDimensions !== false && rh >= 85 && rw >= 110 && (
                        <text
                          x={rx + rw / 2}
                          y={ry + rh / 2 + 25}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontFamily="Arial, sans-serif"
                          fontSize={10}
                          fill="#64748b"
                          pointerEvents="none"
                        >
                          {Math.round(rm.width * rm.height)} sq ft
                        </text>
                      )}
                    </g>
                  )
                })}

              {page.fixtures
                .filter((fx) => visibleLayerIds.has(fx.layerId))
                .map((fx) => {
                  const cx = (fx.x + fx.width / 2) * PIXELS_PER_FOOT
                  const cy = (fx.y + fx.height / 2) * PIXELS_PER_FOOT
                  const wPx = fx.width * PIXELS_PER_FOOT
                  const hPx = fx.height * PIXELS_PER_FOOT
                  const sel = isSelected('fixture', fx.id)
                  const locked = fx.locked || lockedLayerIds.has(fx.layerId)
                  return (
                    <g
                      key={fx.id}
                      data-fixture-id={fx.id}
                      transform={`translate(${cx} ${cy}) rotate(${fx.rotation}) scale(${fx.flip ? -1 : 1} 1) translate(${-wPx / 2} ${-hPx / 2})`}
                      onPointerDown={(e) => {
                        if (tool !== 'select' || spacePanning) return
                        e.stopPropagation()
                        onSelect({ kind: 'fixture', id: fx.id })
                        if (locked) return
                        const pt = clientToWorld(e.clientX, e.clientY)
                        setDrag({
                          mode: 'move-fixture',
                          id: fx.id,
                          startWx: pt.x,
                          startWy: pt.y,
                          origX: fx.x,
                          origY: fx.y,
                          snapshot: doc,
                          moved: false,
                        })
                      }}
                    >
                      <FixtureGlyph kind={fx.kind} widthPx={wPx} heightPx={hPx} />
                      {sel && (
                        <rect
                          x={-3}
                          y={-3}
                          width={wPx + 6}
                          height={hPx + 6}
                          fill="none"
                          stroke="#1d4ed8"
                          strokeWidth={1.75 / zoom}
                          strokeDasharray="4 3"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  )
                })}

              {page.walls
                .filter((w) => visibleLayerIds.has(w.layerId))
                .map((w) => {
                  const sel = isSelected('wall', w.id)
                  const locked = w.locked || lockedLayerIds.has(w.layerId)
                  const strokePx = Math.max(4, w.thickness * PIXELS_PER_FOOT)
                  return (
                    <g
                      key={w.id}
                      data-wall-id={w.id}
                      onPointerDown={(e) => {
                        if (tool !== 'select' || spacePanning) return
                        e.stopPropagation()
                        onSelect({ kind: 'wall', id: w.id })
                        if (locked) return
                        const pt = clientToWorld(e.clientX, e.clientY)
                        setDrag({
                          mode: 'move-wall',
                          id: w.id,
                          startWx: pt.x,
                          startWy: pt.y,
                          origX1: w.x1,
                          origY1: w.y1,
                          origX2: w.x2,
                          origY2: w.y2,
                          snapshot: doc,
                          moved: false,
                        })
                      }}
                    >
                      <line
                        x1={w.x1 * PIXELS_PER_FOOT}
                        y1={w.y1 * PIXELS_PER_FOOT}
                        x2={w.x2 * PIXELS_PER_FOOT}
                        y2={w.y2 * PIXELS_PER_FOOT}
                        stroke="transparent"
                        strokeWidth={Math.max(16, strokePx + 10)}
                        strokeLinecap="square"
                      />
                      <line
                        x1={w.x1 * PIXELS_PER_FOOT}
                        y1={w.y1 * PIXELS_PER_FOOT}
                        x2={w.x2 * PIXELS_PER_FOOT}
                        y2={w.y2 * PIXELS_PER_FOOT}
                        stroke={sel ? '#1d4ed8' : '#0f172a'}
                        strokeWidth={strokePx}
                        strokeLinecap="square"
                        pointerEvents="none"
                      />
                    </g>
                  )
                })}

              {page.openings
                .filter((op) => visibleLayerIds.has(op.layerId))
                .map((op) => {
                  const sel = isSelected('opening', op.id)
                  const locked = op.locked || lockedLayerIds.has(op.layerId)
                  const wPx = op.width * PIXELS_PER_FOOT
                  return (
                    <g
                      key={op.id}
                      data-opening-id={op.id}
                      transform={`translate(${op.x * PIXELS_PER_FOOT} ${op.y * PIXELS_PER_FOOT}) rotate(${op.rotation}) scale(1 ${op.flip ? -1 : 1})`}
                      onPointerDown={(e) => {
                        if (tool !== 'select' || spacePanning) return
                        e.stopPropagation()
                        onSelect({ kind: 'opening', id: op.id })
                        if (locked) return
                        const pt = clientToWorld(e.clientX, e.clientY)
                        setDrag({
                          mode: 'move-opening',
                          id: op.id,
                          startWx: pt.x,
                          startWy: pt.y,
                          origX: op.x,
                          origY: op.y,
                          snapshot: doc,
                          moved: false,
                        })
                      }}
                    >
                      <OpeningGlyph kind={op.kind} widthPx={wPx} />
                      {sel && (
                        <rect
                          x={-wPx / 2 - 4}
                          y={-12}
                          width={wPx + 8}
                          height={24}
                          fill="none"
                          stroke="#1d4ed8"
                          strokeWidth={1.75 / zoom}
                          strokeDasharray="4 3"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  )
                })}

              {page.measurements
                .filter((m) => visibleLayerIds.has(m.layerId))
                .map((m) => {
                  const x1 = m.x1 * PIXELS_PER_FOOT
                  const y1 = m.y1 * PIXELS_PER_FOOT
                  const x2 = m.x2 * PIXELS_PER_FOOT
                  const y2 = m.y2 * PIXELS_PER_FOOT
                  const mx = (x1 + x2) / 2
                  const my = (y1 + y2) / 2
                  const len = wallLength(m)
                  const sel = isSelected('measurement', m.id)
                  return (
                    <g
                      key={m.id}
                      onPointerDown={(e) => {
                        if (tool !== 'select') return
                        e.stopPropagation()
                        onSelect({ kind: 'measurement', id: m.id })
                      }}
                    >
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={sel ? '#1d4ed8' : '#0369a1'}
                        strokeWidth={1.5}
                      />
                      <circle cx={x1} cy={y1} r={3.5} fill="#0369a1" />
                      <circle cx={x2} cy={y2} r={3.5} fill="#0369a1" />
                      <rect
                        x={mx - 32}
                        y={my - 10}
                        width={64}
                        height={20}
                        rx={3}
                        fill="#0f172a"
                      />
                      <text
                        x={mx}
                        y={my + 4}
                        textAnchor="middle"
                        fontSize={11}
                        fontWeight={600}
                        fill="#ffffff"
                      >
                        {formatLength(len, doc.units)}
                      </text>
                    </g>
                  )
                })}

              {page.notes
                .filter((n) => visibleLayerIds.has(n.layerId))
                .map((n) => {
                  const sel = isSelected('note', n.id)
                  const locked = n.locked || lockedLayerIds.has(n.layerId)
                  return (
                    <g
                      key={n.id}
                      onPointerDown={(e) => {
                        if (tool !== 'select' || spacePanning) return
                        e.stopPropagation()
                        onSelect({ kind: 'note', id: n.id })
                        if (locked) return
                        const pt = clientToWorld(e.clientX, e.clientY)
                        setDrag({
                          mode: 'move-note',
                          id: n.id,
                          startWx: pt.x,
                          startWy: pt.y,
                          origX: n.x,
                          origY: n.y,
                          snapshot: doc,
                          moved: false,
                        })
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation()
                        onSelect({ kind: 'note', id: n.id })
                        onRequestInspectLabel?.()
                      }}
                    >
                      <text
                        x={n.x * PIXELS_PER_FOOT}
                        y={n.y * PIXELS_PER_FOOT}
                        fontFamily="Arial, sans-serif"
                        fontSize={n.fontSize}
                        fontWeight={n.bold ? 700 : 400}
                        fill={sel ? '#1d4ed8' : n.color}
                      >
                        {n.text}
                      </text>
                    </g>
                  )
                })}

              {selectedRoom && !selectedRoom.locked && (
                <circle
                  cx={(selectedRoom.x + selectedRoom.width) * PIXELS_PER_FOOT}
                  cy={(selectedRoom.y + selectedRoom.height) * PIXELS_PER_FOOT}
                  r={6 / zoom}
                  fill="#ffffff"
                  stroke="#1d4ed8"
                  strokeWidth={2 / zoom}
                  style={{ cursor: 'nwse-resize' }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    setDrag({
                      mode: 'resize-room',
                      id: selectedRoom.id,
                      corner: 'se',
                      origX: selectedRoom.x,
                      origY: selectedRoom.y,
                      snapshot: doc,
                      moved: false,
                    })
                  }}
                />
              )}

              {selectedFixture && !selectedFixture.locked && (
                <>
                  <circle
                    cx={(selectedFixture.x + selectedFixture.width) * PIXELS_PER_FOOT}
                    cy={(selectedFixture.y + selectedFixture.height) * PIXELS_PER_FOOT}
                    r={5.5 / zoom}
                    fill="#ffffff"
                    stroke="#1d4ed8"
                    strokeWidth={2 / zoom}
                    style={{ cursor: 'nwse-resize' }}
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      setDrag({
                        mode: 'resize-fixture',
                        id: selectedFixture.id,
                        origX: selectedFixture.x,
                        origY: selectedFixture.y,
                        snapshot: doc,
                        moved: false,
                      })
                    }}
                  />
                  <circle
                    cx={(selectedFixture.x + selectedFixture.width / 2) * PIXELS_PER_FOOT}
                    cy={selectedFixture.y * PIXELS_PER_FOOT - 18 / zoom}
                    r={5 / zoom}
                    fill="#1d4ed8"
                    stroke="#ffffff"
                    strokeWidth={1.5 / zoom}
                    style={{ cursor: 'grab' }}
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      setDrag({
                        mode: 'rotate-fixture',
                        id: selectedFixture.id,
                        cx: selectedFixture.x + selectedFixture.width / 2,
                        cy: selectedFixture.y + selectedFixture.height / 2,
                        snapshot: doc,
                        moved: false,
                      })
                    }}
                  />
                </>
              )}

              {selectedOpening && !selectedOpening.locked && (
                <circle
                  cx={selectedOpening.x * PIXELS_PER_FOOT}
                  cy={selectedOpening.y * PIXELS_PER_FOOT - 24 / zoom}
                  r={5 / zoom}
                  fill="#1d4ed8"
                  stroke="#ffffff"
                  strokeWidth={1.5 / zoom}
                  style={{ cursor: 'grab' }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    setDrag({
                      mode: 'rotate-opening',
                      id: selectedOpening.id,
                      cx: selectedOpening.x,
                      cy: selectedOpening.y,
                      snapshot: doc,
                      moved: false,
                    })
                  }}
                />
              )}

              {selectedWall && !selectedWall.locked && (
                <>
                  <circle
                    cx={selectedWall.x1 * PIXELS_PER_FOOT}
                    cy={selectedWall.y1 * PIXELS_PER_FOOT}
                    r={6 / zoom}
                    fill="#ffffff"
                    stroke="#1d4ed8"
                    strokeWidth={2 / zoom}
                    style={{ cursor: 'move' }}
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      setDrag({
                        mode: 'resize-wall-end',
                        id: selectedWall.id,
                        end: 1,
                        snapshot: doc,
                        moved: false,
                      })
                    }}
                  />
                  <circle
                    cx={selectedWall.x2 * PIXELS_PER_FOOT}
                    cy={selectedWall.y2 * PIXELS_PER_FOOT}
                    r={6 / zoom}
                    fill="#ffffff"
                    stroke="#1d4ed8"
                    strokeWidth={2 / zoom}
                    style={{ cursor: 'move' }}
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      setDrag({
                        mode: 'resize-wall-end',
                        id: selectedWall.id,
                        end: 2,
                        snapshot: doc,
                        moved: false,
                      })
                    }}
                  />
                </>
              )}

              {drag?.mode === 'wall-draw' && (
                <g pointerEvents="none">
                  <line
                    x1={drag.x1 * PIXELS_PER_FOOT}
                    y1={drag.y1 * PIXELS_PER_FOOT}
                    x2={drag.x2 * PIXELS_PER_FOOT}
                    y2={drag.y2 * PIXELS_PER_FOOT}
                    stroke="#1d4ed8"
                    strokeWidth={Math.max(4, wallThicknessFt(wallKind) * PIXELS_PER_FOOT)}
                    strokeLinecap="square"
                  />
                  <rect
                    x={((drag.x1 + drag.x2) / 2) * PIXELS_PER_FOOT - 32}
                    y={((drag.y1 + drag.y2) / 2) * PIXELS_PER_FOOT - 26}
                    width={64}
                    height={20}
                    rx={3}
                    fill="#1d4ed8"
                  />
                  <text
                    x={((drag.x1 + drag.x2) / 2) * PIXELS_PER_FOOT}
                    y={((drag.y1 + drag.y2) / 2) * PIXELS_PER_FOOT - 12}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="#ffffff"
                  >
                    {formatLength(Math.hypot(drag.x2 - drag.x1, drag.y2 - drag.y1), doc.units)}
                  </text>
                </g>
              )}

              {drag?.mode === 'room-draw' && (() => {
                const rx = Math.min(drag.x1, drag.x2)
                const ry = Math.min(drag.y1, drag.y2)
                const rw = Math.abs(drag.x2 - drag.x1)
                const rh = Math.abs(drag.y2 - drag.y1)
                return (
                  <g pointerEvents="none">
                    <rect
                      x={rx * PIXELS_PER_FOOT}
                      y={ry * PIXELS_PER_FOOT}
                      width={rw * PIXELS_PER_FOOT}
                      height={rh * PIXELS_PER_FOOT}
                      fill="rgba(29, 78, 216, 0.08)"
                      stroke="#1d4ed8"
                      strokeWidth={2 / zoom}
                      strokeDasharray="6 4"
                    />
                    <text
                      x={(rx + rw / 2) * PIXELS_PER_FOOT}
                      y={(ry + rh / 2) * PIXELS_PER_FOOT}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={600}
                      fill="#1d4ed8"
                    >
                      {formatLength(rw, doc.units)} x {formatLength(rh, doc.units)}
                    </text>
                  </g>
                )
              })()}

              {drag?.mode === 'measure-draw' && (
                <g pointerEvents="none">
                  <line
                    x1={drag.x1 * PIXELS_PER_FOOT}
                    y1={drag.y1 * PIXELS_PER_FOOT}
                    x2={drag.x2 * PIXELS_PER_FOOT}
                    y2={drag.y2 * PIXELS_PER_FOOT}
                    stroke="#0369a1"
                    strokeWidth={1.75}
                    strokeDasharray="4 3"
                  />
                  <rect
                    x={((drag.x1 + drag.x2) / 2) * PIXELS_PER_FOOT - 32}
                    y={((drag.y1 + drag.y2) / 2) * PIXELS_PER_FOOT - 26}
                    width={64}
                    height={20}
                    rx={3}
                    fill="#0369a1"
                  />
                  <text
                    x={((drag.x1 + drag.x2) / 2) * PIXELS_PER_FOOT}
                    y={((drag.y1 + drag.y2) / 2) * PIXELS_PER_FOOT - 12}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="#ffffff"
                  >
                    {formatLength(Math.hypot(drag.x2 - drag.x1, drag.y2 - drag.y1), doc.units)}
                  </text>
                </g>
              )}
            </g>
          </svg>

          {showMinimap && (
            <Minimap
              page={page}
              viewportWidth={size.width}
              viewportHeight={size.height}
              panX={panX}
              panY={panY}
              zoom={zoom}
              onPanToWorld={handlePanToWorld}
            />
          )}
        </div>
      </div>
    </main>
  )
}

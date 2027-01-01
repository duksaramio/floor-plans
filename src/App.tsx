import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  createConfirm,
} from '@ui-sdk/react/alert-dialog'
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from '@ui-sdk/react/resizable'
import { useShortcut } from '@ui-sdk/react/shortcuts'
import {
  Toast,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  createToaster,
} from '@ui-sdk/react/toast'
import {
  PIXELS_PER_FOOT,
  type ColorSchemeMode,
  type OpeningKind,
  type ToolMode,
  type WallKind,
} from './types/floorplan'
import {
  createInitialHistoryState,
  floorplanReducer,
  getActivePage,
  saveDocument,
} from './state/floorplan-reducer'
import {
  computePageBounds,
  createId,
  projectPointOntoNearestWall,
  snapValue,
} from './lib/units'
import type { SymbolItem } from './data/symbols'
import type { TemplateId } from './data/templates'
import { createFloorPlanAgent } from './lib/agent'
import { TopHeader } from './components/chrome/TopHeader'
import { StatusBar } from './components/chrome/StatusBar'
import { LeftSmartPanel } from './components/panels/LeftSmartPanel'
import { RightInspectorPanel } from './components/panels/RightInspectorPanel'
import { FloorPlanCanvas } from './components/canvas/FloorPlanCanvas'
import { TemplatesDialog } from './components/dialogs/TemplatesDialog'
import { ExportDialog } from './components/dialogs/ExportDialog'
import { ShortcutsDialog } from './components/dialogs/ShortcutsDialog'
import { WebMCPDrawer } from './components/dialogs/WebMCPDrawer'
import type { AgentBundle } from './data/webmcp-prompts'

function App() {
  const [state, dispatch] = useReducer(floorplanReducer, undefined, createInitialHistoryState)
  const doc = state.present
  const page = getActivePage(doc)

  const [tool, setTool] = useState<ToolMode>('select')
  const [wallKind, setWallKind] = useState<WallKind>('exterior-8')
  const [openingKind, setOpeningKind] = useState<OpeningKind>('door-single')
  const [zoom, setZoom] = useState(0.55)
  const [pan, setPan] = useState({ x: 32, y: 24 })
  const [viewport, setViewport] = useState({ width: 900, height: 600 })
  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number } | null>(null)
  const [showMinimap, setShowMinimap] = useState(true)
  const [colorScheme, setColorScheme] = useState<ColorSchemeMode>('system')
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [webmcpOpen, setWebmcpOpen] = useState(false)

  const [toaster] = useState(() => createToaster())
  const [confirmAgent] = useState(() => createConfirm<{ message: string }>())
  const [fitRequestCount, setFitRequestCount] = useState(0)
  const labelInputRef = useRef<HTMLInputElement | null>(null)
  const agentBundleRef = useRef<AgentBundle | null>(null)
  const hasFittedOnce = useRef(false)
  const docRef = useRef(doc)
  useEffect(() => {
    docRef.current = doc
  }, [doc])

  const notify = useCallback(
    (message: string) => {
      toaster(message)
    },
    [toaster],
  )

  useEffect(() => {
    saveDocument(doc)
  }, [doc])

  useEffect(() => {
    const root = document.documentElement
    if (colorScheme === 'system') {
      delete root.dataset.colorScheme
    } else {
      root.dataset.colorScheme = colorScheme
    }
  }, [colorScheme])

  useEffect(() => {
    const bundle = createFloorPlanAgent({
      getDoc: () => docRef.current,
      dispatch,
      confirmAction: (message, signal) => confirmAgent({ message }, { signal }),
      onFitToWindow: () => setFitRequestCount((count) => count + 1),
      onNotify: notify,
    })
    agentBundleRef.current = { agent: bundle.agent, tools: bundle.tools }
    return () => {
      agentBundleRef.current = null
      bundle.unregister()
      toaster.dismiss()
    }
  }, [confirmAgent, notify, toaster])

  const fitToWindow = useCallback(
    (targetDoc = doc, vp = viewport) => {
      const targetPage = getActivePage(targetDoc)
      if (targetPage.walls.length === 0 && targetPage.rooms.length === 0) {
        setZoom(1)
        setPan({ x: 40, y: 40 })
        return
      }
      const bounds = computePageBounds(targetPage)
      const padTop = 3
      const padSide = 3
      const worldW = Math.max(10, bounds.maxX - bounds.minX + padSide * 2)
      const worldH = Math.max(10, bounds.maxY - bounds.minY + padTop * 2)
      const fitX = (vp.width - 16) / (worldW * PIXELS_PER_FOOT)
      const fitY = (vp.height - 16) / (worldH * PIXELS_PER_FOOT)
      const nextZoom = Math.max(0.25, Math.min(1.5, Math.floor(Math.min(fitX, fitY) * 20) / 20))
      const scale = PIXELS_PER_FOOT * nextZoom
      const cx = (bounds.minX + bounds.maxX) / 2
      const cy = (bounds.minY + bounds.maxY) / 2
      setZoom(nextZoom)
      setPan({
        x: Math.round(vp.width / 2 - cx * scale),
        y: Math.round(vp.height / 2 - cy * scale),
      })
    },
    [doc, viewport],
  )

  const handleViewportSize = useCallback(
    (w: number, h: number) => {
      setViewport((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }))
      if (!hasFittedOnce.current && w > 120 && h > 120) {
        hasFittedOnce.current = true
        fitToWindow(doc, { width: w, height: h })
      }
    },
    [doc, fitToWindow],
  )

  const viewportCenterWorld = useCallback(() => {
    const scale = PIXELS_PER_FOOT * zoom
    return {
      x: (viewport.width / 2 - pan.x) / scale,
      y: (viewport.height / 2 - pan.y) / scale,
    }
  }, [pan.x, pan.y, viewport.height, viewport.width, zoom])

  const handleInsertSymbol = useCallback(
    (item: SymbolItem) => {
      const center = viewportCenterWorld()
      if (item.itemType === 'room') {
        dispatch({
          type: 'ADD_ROOM',
          room: {
            id: createId('rm'),
            name: item.dashed ? 'Open Zone' : `Room ${page.rooms.length + 1}`,
            x: snapValue(center.x - item.defaultWidth / 2, doc.gridStep, doc.snapToGrid),
            y: snapValue(center.y - item.defaultHeight / 2, doc.gridStep, doc.snapToGrid),
            width: item.defaultWidth,
            height: item.defaultHeight,
            fill: item.dashed ? 'transparent' : '#ffffff',
            dashed: item.dashed,
            showDimensions: true,
            layerId: doc.activeLayerId,
          },
        })
      } else if (item.itemType === 'opening') {
        const wallSnap = projectPointOntoNearestWall(center.x, center.y, page.walls, 8)
        dispatch({
          type: 'ADD_OPENING',
          opening: {
            id: createId('op'),
            kind: item.kind,
            x: wallSnap ? wallSnap.x : snapValue(center.x, doc.gridStep, doc.snapToGrid),
            y: wallSnap ? wallSnap.y : snapValue(center.y, doc.gridStep, doc.snapToGrid),
            width: item.defaultWidth,
            rotation: wallSnap ? wallSnap.rotation : 0,
            flip: false,
            layerId: doc.activeLayerId,
          },
        })
      } else {
        dispatch({
          type: 'ADD_FIXTURE',
          fixture: {
            id: createId('fx'),
            kind: item.kind,
            label: item.label,
            x: snapValue(center.x - item.defaultWidth / 2, 0.25, doc.snapToGrid),
            y: snapValue(center.y - item.defaultHeight / 2, 0.25, doc.snapToGrid),
            width: item.defaultWidth,
            height: item.defaultHeight,
            rotation: 0,
            flip: false,
            layerId: 'layer-fixtures',
          },
        })
      }
      setTool('select')
      notify(`Inserted ${item.label}`)
    },
    [doc.activeLayerId, doc.gridStep, doc.snapToGrid, notify, page.rooms.length, page.walls, viewportCenterWorld],
  )

  const handleQuickInsert = useCallback(
    (kind: 'room' | 'wall' | 'note') => {
      const c = viewportCenterWorld()
      if (kind === 'room') {
        dispatch({
          type: 'ADD_ROOM',
          room: {
            id: createId('rm'),
            name: `Room ${page.rooms.length + 1}`,
            x: snapValue(c.x - 6, doc.gridStep, doc.snapToGrid),
            y: snapValue(c.y - 5, doc.gridStep, doc.snapToGrid),
            width: 12,
            height: 10,
            fill: '#ffffff',
            showDimensions: true,
            layerId: doc.activeLayerId,
          },
        })
      } else if (kind === 'wall') {
        dispatch({
          type: 'ADD_WALL',
          wall: {
            id: createId('wall'),
            x1: snapValue(c.x - 6, doc.gridStep, doc.snapToGrid),
            y1: snapValue(c.y, doc.gridStep, doc.snapToGrid),
            x2: snapValue(c.x + 6, doc.gridStep, doc.snapToGrid),
            y2: snapValue(c.y, doc.gridStep, doc.snapToGrid),
            kind: wallKind,
            thickness: wallKind === 'interior-4' ? 4 / 12 : wallKind === 'exterior-6' ? 6 / 12 : 8 / 12,
            layerId: doc.activeLayerId,
          },
        })
      } else {
        dispatch({
          type: 'ADD_NOTE',
          note: {
            id: createId('note'),
            text: 'Annotation',
            x: snapValue(c.x, doc.gridStep, doc.snapToGrid),
            y: snapValue(c.y, doc.gridStep, doc.snapToGrid),
            fontSize: 13,
            bold: false,
            color: '#0f172a',
            layerId: 'layer-annotations',
          },
        })
      }
      setTool('select')
    },
    [doc.activeLayerId, doc.gridStep, doc.snapToGrid, page.rooms.length, viewportCenterWorld, wallKind],
  )

  const handleSelectTemplate = useCallback(
    (templateId: TemplateId) => {
      dispatch({ type: 'LOAD_TEMPLATE', templateId })
      hasFittedOnce.current = false
      requestAnimationFrame(() => {
        setTimeout(() => {
          hasFittedOnce.current = true
        }, 0)
      })
      notify(templateId === 'blank' ? 'Loaded blank architectural sheet' : 'Loaded floor plan template')
    },
    [notify],
  )

  const handleFocusRoom = useCallback(
    (roomId: string) => {
      const rm = page.rooms.find((r) => r.id === roomId)
      if (!rm) return
      dispatch({ type: 'SELECT', selection: { kind: 'room', id: roomId } })
      const scale = PIXELS_PER_FOOT * zoom
      const cx = rm.x + rm.width / 2
      const cy = rm.y + rm.height / 2
      setPan({
        x: Math.round(viewport.width / 2 - cx * scale),
        y: Math.round(viewport.height / 2 - cy * scale),
      })
    },
    [page.rooms, viewport.height, viewport.width, zoom],
  )

  useEffect(() => {
    if (fitRequestCount > 0) {
      fitToWindow(docRef.current, viewport)
    }
  }, [fitRequestCount, fitToWindow, viewport])

  const prevDocId = useRef(doc.id)
  useEffect(() => {
    if (prevDocId.current !== doc.id) {
      prevDocId.current = doc.id
      fitToWindow(doc, viewport)
    }
  }, [doc, fitToWindow, viewport])

  useShortcut('mod+z', () => dispatch({ type: 'UNDO' }), {
    allowInInput: false,
    description: 'Undo last change',
  })
  useShortcut('mod+shift+z mod+y', () => dispatch({ type: 'REDO' }), {
    allowInInput: false,
    description: 'Redo change',
  })
  useShortcut('mod+d', () => dispatch({ type: 'DUPLICATE_SELECTED' }), {
    allowInInput: false,
    when: () => state.selection !== null,
    description: 'Duplicate selected item',
  })
  useShortcut('delete backspace', () => dispatch({ type: 'DELETE_SELECTED' }), {
    allowInInput: false,
    when: () => state.selection !== null,
    description: 'Delete selected item',
  })
  useShortcut('v', () => setTool('select'), { allowInInput: false, description: 'Select tool' })
  useShortcut('w', () => setTool('wall'), { allowInInput: false, description: 'Add wall tool' })
  useShortcut('r', () => setTool('room'), { allowInInput: false, description: 'Add room tool' })
  useShortcut('o', () => setTool('opening'), { allowInInput: false, description: 'Wall opening tool' })
  useShortcut('t', () => setTool('text'), { allowInInput: false, description: 'Text label tool' })
  useShortcut('m', () => setTool('measure'), { allowInInput: false, description: 'Measure tool' })
  useShortcut('h', () => setTool('pan'), { allowInInput: false, description: 'Pan tool' })
  useShortcut('escape', () => {
    setTool('select')
    dispatch({ type: 'SELECT', selection: null })
  }, { allowInInput: false, description: 'Cancel tool and deselect' })
  useShortcut('mod+0', () => fitToWindow(), { description: 'Fit plan to window' })
  useShortcut('mod+=', () => setZoom((z) => Math.min(3, Math.round((z + 0.1) * 100) / 100)), {
    description: 'Zoom in',
  })
  useShortcut('mod+-', () => setZoom((z) => Math.max(0.2, Math.round((z - 0.1) * 100) / 100)), {
    description: 'Zoom out',
  })

  return (
    <div className="app-shell">
      <TopHeader
        doc={doc}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        selection={state.selection}
        colorScheme={colorScheme}
        onColorSchemeChange={setColorScheme}
        onDispatch={dispatch}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenWebMCP={() => setWebmcpOpen(true)}
        onFitToWindow={() => fitToWindow()}
        onQuickInsert={handleQuickInsert}
        onToast={notify}
      />

      <div className="workspace-wrap">
        <Resizable aria-label="Workspace panels" className="workspace-resizable">
          <ResizablePanel
            id="left-smart-panel"
            defaultSize="272px"
            minSize="220px"
            maxSize="380px"
            collapsible
            className="resizable-edge"
          >
            <LeftSmartPanel
              doc={doc}
              tool={tool}
              wallKind={wallKind}
              openingKind={openingKind}
              onToolChange={setTool}
              onWallKindChange={setWallKind}
              onOpeningKindChange={setOpeningKind}
              onInsertSymbol={handleInsertSymbol}
              onDispatch={dispatch}
            />
          </ResizablePanel>
          <ResizableHandle aria-label="Resize tools panel" className="panel-handle" />
          <ResizablePanel id="drafting-canvas-panel" minSize={35} className="resizable-edge">
            <FloorPlanCanvas
              doc={doc}
              selection={state.selection}
              tool={tool}
              wallKind={wallKind}
              openingKind={openingKind}
              zoom={zoom}
              panX={pan.x}
              panY={pan.y}
              showMinimap={showMinimap}
              onZoomChange={setZoom}
              onPanChange={(x, y) => setPan({ x, y })}
              onCursorWorldChange={setCursorWorld}
              onViewportSizeChange={handleViewportSize}
              onSelect={(sel) => dispatch({ type: 'SELECT', selection: sel })}
              onDispatch={dispatch}
              onRequestInspectLabel={() => {
                setTimeout(() => labelInputRef.current?.focus(), 20)
              }}
              onToast={notify}
            />
          </ResizablePanel>
          <ResizableHandle aria-label="Resize inspector panel" className="panel-handle" />
          <ResizablePanel
            id="right-inspector-panel"
            defaultSize="268px"
            minSize="216px"
            maxSize="380px"
            collapsible
            className="resizable-edge"
          >
            <RightInspectorPanel
              doc={doc}
              selection={state.selection}
              labelInputRef={labelInputRef}
              onDispatch={dispatch}
              onFocusRoom={handleFocusRoom}
            />
          </ResizablePanel>
        </Resizable>
      </div>

      <StatusBar
        doc={doc}
        zoom={zoom}
        cursorWorld={cursorWorld}
        showMinimap={showMinimap}
        onZoomChange={setZoom}
        onFitToWindow={() => fitToWindow()}
        onToggleMinimap={setShowMinimap}
        onDispatch={dispatch}
      />

      <TemplatesDialog
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        onSelectTemplate={handleSelectTemplate}
      />

      <ExportDialog
        doc={doc}
        open={exportOpen}
        onOpenChange={setExportOpen}
        onImportDocument={(imported) => {
          dispatch({ type: 'IMPORT_DOCUMENT', doc: imported })
          hasFittedOnce.current = false
        }}
        onToast={notify}
      />

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />

      <WebMCPDrawer
        open={webmcpOpen}
        onOpenChange={setWebmcpOpen}
        getAgentBundle={() => agentBundleRef.current}
        onToast={notify}
      />

      <AlertDialog controller={confirmAgent.controller}>
        <AlertDialogBackdrop />
        <AlertDialogContent<{ message: string }> data-agent-hidden className="compact-dialog">
          {(dialogState) => (
            <>
              <div className="dialog-header">
                <div>
                  <AlertDialogTitle>Confirm agent action</AlertDialogTitle>
                  <AlertDialogDescription>
                    {dialogState.payload?.message ?? 'Allow the agent to run this action?'}
                  </AlertDialogDescription>
                </div>
              </div>
              <div className="dialog-actions">
                <AlertDialogClose>Deny</AlertDialogClose>
                <AlertDialogClose value="confirm" data-variant="solid">
                  Allow
                </AlertDialogClose>
              </div>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>

      <ToastRegion toaster={toaster} side="bottom" align="center">
        {() => (
          <Toast>
            <ToastTitle />
            <ToastDescription />
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}

export default App

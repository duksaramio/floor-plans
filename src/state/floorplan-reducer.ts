import type {
  Fixture,
  FloorPage,
  FloorPlanDocument,
  Measurement,
  Opening,
  Room,
  SelectionItem,
  SelectionKind,
  TextNote,
  UnitSystem,
  Wall,
} from '../types/floorplan'
import { createId } from '../lib/units'
import { createDocumentFromTemplate, type TemplateId } from '../data/templates'

export const STORAGE_KEY = 'floorcraft-document-v2'
const MAX_HISTORY = 50

export type HistoryState = {
  past: FloorPlanDocument[]
  present: FloorPlanDocument
  future: FloorPlanDocument[]
  selection: SelectionItem | null
}

export type FloorPlanAction =
  | { type: 'LOAD_TEMPLATE'; templateId: TemplateId }
  | { type: 'IMPORT_DOCUMENT'; doc: FloorPlanDocument }
  | { type: 'CLEAR_PAGE' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'COMMIT_SNAPSHOT'; snapshot: FloorPlanDocument }
  | { type: 'SELECT'; selection: SelectionItem | null }
  | {
      type: 'UPDATE_DOC_SETTINGS'
      patch: Partial<
        Pick<
          FloorPlanDocument,
          | 'title'
          | 'units'
          | 'gridStep'
          | 'showGrid'
          | 'showRulers'
          | 'snapToGrid'
          | 'showDimensions'
          | 'showAreaLabels'
        >
      >
    }
  | { type: 'ADD_WALL'; wall: Wall }
  | { type: 'UPDATE_WALL'; id: string; patch: Partial<Wall>; recordHistory?: boolean }
  | { type: 'ADD_ROOM'; room: Room }
  | { type: 'UPDATE_ROOM'; id: string; patch: Partial<Room>; recordHistory?: boolean }
  | { type: 'ADD_OPENING'; opening: Opening }
  | { type: 'UPDATE_OPENING'; id: string; patch: Partial<Opening>; recordHistory?: boolean }
  | { type: 'ADD_FIXTURE'; fixture: Fixture }
  | { type: 'UPDATE_FIXTURE'; id: string; patch: Partial<Fixture>; recordHistory?: boolean }
  | { type: 'ADD_NOTE'; note: TextNote }
  | { type: 'UPDATE_NOTE'; id: string; patch: Partial<TextNote>; recordHistory?: boolean }
  | { type: 'ADD_MEASUREMENT'; measurement: Measurement }
  | {
      type: 'UPDATE_MEASUREMENT'
      id: string
      patch: Partial<Measurement>
      recordHistory?: boolean
    }
  | { type: 'DELETE_SELECTED' }
  | { type: 'DELETE_ELEMENT'; kind: SelectionKind; id: string }
  | {
      type: 'APPLY_BATCH'
      replace: boolean
      title?: string
      units?: UnitSystem
      pageName?: string
      walls?: Wall[]
      rooms?: Room[]
      openings?: Opening[]
      fixtures?: Fixture[]
      notes?: TextNote[]
    }
  | { type: 'DUPLICATE_SELECTED' }
  | { type: 'ROTATE_SELECTED'; deltaDeg?: number }
  | { type: 'FLIP_SELECTED' }
  | { type: 'REORDER_SELECTED'; direction: 'front' | 'back' }
  | { type: 'ADD_PAGE'; name?: string }
  | { type: 'SWITCH_PAGE'; pageId: string }
  | { type: 'RENAME_PAGE'; pageId: string; name: string }
  | { type: 'DELETE_PAGE'; pageId: string }
  | { type: 'ADD_LAYER'; name: string }
  | { type: 'SET_ACTIVE_LAYER'; layerId: string }
  | { type: 'TOGGLE_LAYER_VISIBILITY'; layerId: string }
  | { type: 'TOGGLE_LAYER_LOCK'; layerId: string }

function updateActivePage(
  doc: FloorPlanDocument,
  updater: (page: FloorPage) => FloorPage,
): FloorPlanDocument {
  return {
    ...doc,
    pages: doc.pages.map((p) => (p.id === doc.activePageId ? updater(p) : p)),
  }
}

export function getActivePage(doc: FloorPlanDocument): FloorPage {
  return doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0]
}

function pushHistory(state: HistoryState, next: FloorPlanDocument, selection?: SelectionItem | null): HistoryState {
  return {
    past: [...state.past.slice(-(MAX_HISTORY - 1)), state.present],
    present: next,
    future: [],
    selection: selection === undefined ? state.selection : selection,
  }
}

function applyWithoutHistory(state: HistoryState, next: FloorPlanDocument): HistoryState {
  return { ...state, present: next }
}

export function floorplanReducer(state: HistoryState, action: FloorPlanAction): HistoryState {
  switch (action.type) {
    case 'LOAD_TEMPLATE': {
      const next = createDocumentFromTemplate(action.templateId)
      return pushHistory(state, next, null)
    }
    case 'IMPORT_DOCUMENT':
      return pushHistory(state, action.doc, null)
    case 'CLEAR_PAGE': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        walls: [],
        rooms: [],
        openings: [],
        fixtures: [],
        notes: [],
        measurements: [],
      }))
      return pushHistory(state, next, null)
    }
    case 'UNDO': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future.slice(0, MAX_HISTORY - 1)],
        selection: null,
      }
    }
    case 'REDO': {
      if (state.future.length === 0) return state
      const next = state.future[0]
      return {
        past: [...state.past.slice(-(MAX_HISTORY - 1)), state.present],
        present: next,
        future: state.future.slice(1),
        selection: null,
      }
    }
    case 'COMMIT_SNAPSHOT':
      return {
        ...state,
        past: [...state.past.slice(-(MAX_HISTORY - 1)), action.snapshot],
        future: [],
      }
    case 'SELECT':
      return { ...state, selection: action.selection }
    case 'UPDATE_DOC_SETTINGS':
      return { ...state, present: { ...state.present, ...action.patch } }
    case 'ADD_WALL': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        walls: [...p.walls, action.wall],
      }))
      return pushHistory(state, next, { kind: 'wall', id: action.wall.id })
    }
    case 'UPDATE_WALL': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        walls: p.walls.map((w) => (w.id === action.id ? { ...w, ...action.patch } : w)),
      }))
      return action.recordHistory ? pushHistory(state, next) : applyWithoutHistory(state, next)
    }
    case 'ADD_ROOM': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        rooms: [...p.rooms, action.room],
      }))
      return pushHistory(state, next, { kind: 'room', id: action.room.id })
    }
    case 'UPDATE_ROOM': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        rooms: p.rooms.map((rm) => (rm.id === action.id ? { ...rm, ...action.patch } : rm)),
      }))
      return action.recordHistory ? pushHistory(state, next) : applyWithoutHistory(state, next)
    }
    case 'ADD_OPENING': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        openings: [...p.openings, action.opening],
      }))
      return pushHistory(state, next, { kind: 'opening', id: action.opening.id })
    }
    case 'UPDATE_OPENING': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        openings: p.openings.map((op) => (op.id === action.id ? { ...op, ...action.patch } : op)),
      }))
      return action.recordHistory ? pushHistory(state, next) : applyWithoutHistory(state, next)
    }
    case 'ADD_FIXTURE': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        fixtures: [...p.fixtures, action.fixture],
      }))
      return pushHistory(state, next, { kind: 'fixture', id: action.fixture.id })
    }
    case 'UPDATE_FIXTURE': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        fixtures: p.fixtures.map((fx) => (fx.id === action.id ? { ...fx, ...action.patch } : fx)),
      }))
      return action.recordHistory ? pushHistory(state, next) : applyWithoutHistory(state, next)
    }
    case 'ADD_NOTE': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        notes: [...p.notes, action.note],
      }))
      return pushHistory(state, next, { kind: 'note', id: action.note.id })
    }
    case 'UPDATE_NOTE': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        notes: p.notes.map((n) => (n.id === action.id ? { ...n, ...action.patch } : n)),
      }))
      return action.recordHistory ? pushHistory(state, next) : applyWithoutHistory(state, next)
    }
    case 'ADD_MEASUREMENT': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        measurements: [...p.measurements, action.measurement],
      }))
      return pushHistory(state, next, { kind: 'measurement', id: action.measurement.id })
    }
    case 'UPDATE_MEASUREMENT': {
      const next = updateActivePage(state.present, (p) => ({
        ...p,
        measurements: p.measurements.map((m) =>
          m.id === action.id ? { ...m, ...action.patch } : m,
        ),
      }))
      return action.recordHistory ? pushHistory(state, next) : applyWithoutHistory(state, next)
    }
    case 'DELETE_SELECTED': {
      if (!state.selection) return state
      const { kind, id } = state.selection
      const next = updateActivePage(state.present, (p) => {
        switch (kind) {
          case 'wall':
            return { ...p, walls: p.walls.filter((w) => w.id !== id) }
          case 'room':
            return { ...p, rooms: p.rooms.filter((rm) => rm.id !== id) }
          case 'opening':
            return { ...p, openings: p.openings.filter((op) => op.id !== id) }
          case 'fixture':
            return { ...p, fixtures: p.fixtures.filter((fx) => fx.id !== id) }
          case 'note':
            return { ...p, notes: p.notes.filter((n) => n.id !== id) }
          case 'measurement':
            return { ...p, measurements: p.measurements.filter((m) => m.id !== id) }
        }
      })
      return pushHistory(state, next, null)
    }
    case 'DELETE_ELEMENT': {
      const { kind, id } = action
      const next = updateActivePage(state.present, (p) => {
        switch (kind) {
          case 'wall':
            return { ...p, walls: p.walls.filter((w) => w.id !== id) }
          case 'room':
            return { ...p, rooms: p.rooms.filter((rm) => rm.id !== id) }
          case 'opening':
            return { ...p, openings: p.openings.filter((op) => op.id !== id) }
          case 'fixture':
            return { ...p, fixtures: p.fixtures.filter((fx) => fx.id !== id) }
          case 'note':
            return { ...p, notes: p.notes.filter((n) => n.id !== id) }
          case 'measurement':
            return { ...p, measurements: p.measurements.filter((m) => m.id !== id) }
        }
      })
      const nextSelection =
        state.selection?.kind === kind && state.selection.id === id ? null : state.selection
      return pushHistory(state, next, nextSelection)
    }
    case 'APPLY_BATCH': {
      let next = updateActivePage(state.present, (p) => {
        if (action.replace) {
          return {
            ...p,
            name: action.pageName ?? p.name,
            walls: action.walls ?? [],
            rooms: action.rooms ?? [],
            openings: action.openings ?? [],
            fixtures: action.fixtures ?? [],
            notes: action.notes ?? [],
            measurements: [],
          }
        }
        return {
          ...p,
          name: action.pageName ?? p.name,
          walls: action.walls ? [...p.walls, ...action.walls] : p.walls,
          rooms: action.rooms ? [...p.rooms, ...action.rooms] : p.rooms,
          openings: action.openings ? [...p.openings, ...action.openings] : p.openings,
          fixtures: action.fixtures ? [...p.fixtures, ...action.fixtures] : p.fixtures,
          notes: action.notes ? [...p.notes, ...action.notes] : p.notes,
        }
      })
      if (action.title !== undefined || action.units !== undefined) {
        next = {
          ...next,
          title: action.title ?? next.title,
          units: action.units ?? next.units,
        }
      }
      return pushHistory(state, next, action.replace ? null : state.selection)
    }
    case 'DUPLICATE_SELECTED': {
      if (!state.selection) return state
      const { kind, id } = state.selection
      const page = getActivePage(state.present)
      let newSel: SelectionItem | null = null
      const next = updateActivePage(state.present, (p) => {
        if (kind === 'wall') {
          const item = page.walls.find((x) => x.id === id)
          if (!item) return p
          const copy = {
            ...item,
            id: createId('wall'),
            x1: item.x1 + 2,
            y1: item.y1 + 2,
            x2: item.x2 + 2,
            y2: item.y2 + 2,
            locked: false,
          }
          newSel = { kind: 'wall', id: copy.id }
          return { ...p, walls: [...p.walls, copy] }
        }
        if (kind === 'room') {
          const item = page.rooms.find((x) => x.id === id)
          if (!item) return p
          const copy = {
            ...item,
            id: createId('rm'),
            x: item.x + 2,
            y: item.y + 2,
            locked: false,
          }
          newSel = { kind: 'room', id: copy.id }
          return { ...p, rooms: [...p.rooms, copy] }
        }
        if (kind === 'opening') {
          const item = page.openings.find((x) => x.id === id)
          if (!item) return p
          const copy = {
            ...item,
            id: createId('op'),
            x: item.x + 2,
            y: item.y + 2,
            locked: false,
          }
          newSel = { kind: 'opening', id: copy.id }
          return { ...p, openings: [...p.openings, copy] }
        }
        if (kind === 'fixture') {
          const item = page.fixtures.find((x) => x.id === id)
          if (!item) return p
          const copy = {
            ...item,
            id: createId('fx'),
            x: item.x + 2,
            y: item.y + 2,
            locked: false,
          }
          newSel = { kind: 'fixture', id: copy.id }
          return { ...p, fixtures: [...p.fixtures, copy] }
        }
        if (kind === 'note') {
          const item = page.notes.find((x) => x.id === id)
          if (!item) return p
          const copy = {
            ...item,
            id: createId('note'),
            x: item.x + 2,
            y: item.y + 2,
            locked: false,
          }
          newSel = { kind: 'note', id: copy.id }
          return { ...p, notes: [...p.notes, copy] }
        }
        return p
      })
      return newSel ? pushHistory(state, next, newSel) : state
    }
    case 'ROTATE_SELECTED': {
      if (!state.selection) return state
      const delta = action.deltaDeg ?? 90
      const { kind, id } = state.selection
      if (kind !== 'opening' && kind !== 'fixture') return state
      const next = updateActivePage(state.present, (p) => {
        if (kind === 'opening') {
          return {
            ...p,
            openings: p.openings.map((op) =>
              op.id === id ? { ...op, rotation: (op.rotation + delta + 360) % 360 } : op,
            ),
          }
        }
        return {
          ...p,
          fixtures: p.fixtures.map((fx) =>
            fx.id === id ? { ...fx, rotation: (fx.rotation + delta + 360) % 360 } : fx,
          ),
        }
      })
      return pushHistory(state, next)
    }
    case 'FLIP_SELECTED': {
      if (!state.selection) return state
      const { kind, id } = state.selection
      if (kind !== 'opening' && kind !== 'fixture') return state
      const next = updateActivePage(state.present, (p) => {
        if (kind === 'opening') {
          return {
            ...p,
            openings: p.openings.map((op) => (op.id === id ? { ...op, flip: !op.flip } : op)),
          }
        }
        return {
          ...p,
          fixtures: p.fixtures.map((fx) => (fx.id === id ? { ...fx, flip: !fx.flip } : fx)),
        }
      })
      return pushHistory(state, next)
    }
    case 'REORDER_SELECTED': {
      if (!state.selection) return state
      const { kind, id } = state.selection
      const move = <T extends { id: string }>(arr: T[]): T[] => {
        const idx = arr.findIndex((x) => x.id === id)
        if (idx === -1) return arr
        const item = arr[idx]
        const rest = arr.filter((x) => x.id !== id)
        return action.direction === 'front' ? [...rest, item] : [item, ...rest]
      }
      const next = updateActivePage(state.present, (p) => {
        if (kind === 'room') return { ...p, rooms: move(p.rooms) }
        if (kind === 'fixture') return { ...p, fixtures: move(p.fixtures) }
        if (kind === 'opening') return { ...p, openings: move(p.openings) }
        if (kind === 'wall') return { ...p, walls: move(p.walls) }
        if (kind === 'note') return { ...p, notes: move(p.notes) }
        return p
      })
      return pushHistory(state, next)
    }
    case 'ADD_PAGE': {
      const nextIndex = state.present.pages.length + 1
      const pageId = createId('page')
      const newPage: FloorPage = {
        id: pageId,
        name: action.name ?? `Page ${nextIndex}`,
        walls: [],
        rooms: [],
        openings: [],
        fixtures: [],
        notes: [],
        measurements: [],
      }
      const next: FloorPlanDocument = {
        ...state.present,
        activePageId: pageId,
        pages: [...state.present.pages, newPage],
      }
      return pushHistory(state, next, null)
    }
    case 'SWITCH_PAGE': {
      if (!state.present.pages.some((p) => p.id === action.pageId)) return state
      return {
        ...state,
        present: { ...state.present, activePageId: action.pageId },
        selection: null,
      }
    }
    case 'RENAME_PAGE': {
      return {
        ...state,
        present: {
          ...state.present,
          pages: state.present.pages.map((p) =>
            p.id === action.pageId ? { ...p, name: action.name } : p,
          ),
        },
      }
    }
    case 'DELETE_PAGE': {
      if (state.present.pages.length <= 1) return state
      const remaining = state.present.pages.filter((p) => p.id !== action.pageId)
      const nextActive =
        state.present.activePageId === action.pageId
          ? remaining[0].id
          : state.present.activePageId
      return pushHistory(
        state,
        { ...state.present, pages: remaining, activePageId: nextActive },
        null,
      )
    }
    case 'ADD_LAYER': {
      const layerId = createId('layer')
      const next: FloorPlanDocument = {
        ...state.present,
        activeLayerId: layerId,
        layers: [
          ...state.present.layers,
          { id: layerId, name: action.name.trim() || `Layer ${state.present.layers.length + 1}`, visible: true, locked: false },
        ],
      }
      return pushHistory(state, next)
    }
    case 'SET_ACTIVE_LAYER':
      return {
        ...state,
        present: { ...state.present, activeLayerId: action.layerId },
      }
    case 'TOGGLE_LAYER_VISIBILITY':
      return {
        ...state,
        present: {
          ...state.present,
          layers: state.present.layers.map((l) =>
            l.id === action.layerId ? { ...l, visible: !l.visible } : l,
          ),
        },
      }
    case 'TOGGLE_LAYER_LOCK':
      return {
        ...state,
        present: {
          ...state.present,
          layers: state.present.layers.map((l) =>
            l.id === action.layerId ? { ...l, locked: !l.locked } : l,
          ),
        },
      }
  }
}

export function createInitialHistoryState(): HistoryState {
  const saved = loadSavedDocument()
  return {
    past: [],
    present: saved ?? createDocumentFromTemplate('ranch-4bed'),
    future: [],
    selection: null,
  }
}

export function loadSavedDocument(): FloorPlanDocument | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as FloorPlanDocument
    if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length === 0) return null
    return parsed
  } catch {
    return null
  }
}

export function saveDocument(doc: FloorPlanDocument): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

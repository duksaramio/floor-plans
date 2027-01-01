import type {
  Fixture,
  FixtureKind,
  FloorPlanDocument,
  Opening,
  OpeningKind,
  Room,
  SelectionKind,
  TextNote,
  UnitSystem,
  Wall,
  WallKind,
} from '../types/floorplan'
import type { FloorPlanAction } from '../state/floorplan-reducer'
import { getActivePage } from '../state/floorplan-reducer'
import { OPENING_TYPE_OPTIONS, SYMBOLS, WALL_TYPE_OPTIONS } from '../data/symbols'
import {
  computeTotalArea,
  createId,
  formatArea,
  projectPointOntoNearestWall,
  wallLength,
  wallThicknessFt,
} from './units'

export type WebMCPToolAnnotations = {
  readOnlyHint?: boolean
  consequentialHint?: boolean
  untrustedContentHint?: boolean
}

export type WebMCPTool = {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  annotations?: WebMCPToolAnnotations
  execute: (input: Record<string, unknown>, context?: { signal?: AbortSignal }) => unknown | Promise<unknown>
}

export type ModelContextLike = {
  registerTool?: (
    tool: WebMCPTool,
    options?: { signal?: AbortSignal },
  ) => unknown | Promise<unknown>
  unregisterTool?: (name: string) => unknown
}

export type FloorPlanToolDeps = {
  getDoc: () => FloorPlanDocument
  dispatch: (action: FloorPlanAction) => void
  confirmAction: (message: string, signal?: AbortSignal) => Promise<boolean>
  onFitToWindow: () => void
  onNotify: (message: string) => void
}

const WALL_KINDS = WALL_TYPE_OPTIONS.map((o) => o.value)
const OPENING_KINDS = OPENING_TYPE_OPTIONS.map((o) => o.value)
const FIXTURE_SYMBOLS = SYMBOLS.filter(
  (s): s is Extract<(typeof SYMBOLS)[number], { itemType: 'fixture' }> =>
    s.itemType === 'fixture',
)
const FIXTURE_KINDS = FIXTURE_SYMBOLS.map((s) => s.kind)
const FIXTURE_DEFAULTS = new Map(FIXTURE_SYMBOLS.map((s) => [s.kind, s]))
const OPENING_DEFAULT_WIDTH = new Map(
  SYMBOLS.filter(
    (s): s is Extract<(typeof SYMBOLS)[number], { itemType: 'opening' }> =>
      s.itemType === 'opening',
  ).map((s) => [s.kind, s.defaultWidth]),
)

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isWallKind = (v: unknown): v is WallKind =>
  typeof v === 'string' && WALL_KINDS.includes(v as WallKind)
const isOpeningKind = (v: unknown): v is OpeningKind =>
  typeof v === 'string' && OPENING_KINDS.includes(v as OpeningKind)
const isFixtureKind = (v: unknown): v is FixtureKind =>
  typeof v === 'string' && FIXTURE_KINDS.includes(v as FixtureKind)
const isUnitSystem = (v: unknown): v is UnitSystem => v === 'imperial' || v === 'metric'

function normalizeRoom(input: Record<string, unknown>, activeLayerId: string): Room | string {
  const { name, x, y, width, height } = input
  if (typeof name !== 'string' || !name.trim()) return 'Room name must be a non-empty string.'
  if (!isNumber(x) || !isNumber(y) || !isNumber(width) || !isNumber(height)) {
    return 'Room x, y, width, and height must be finite numbers (feet).'
  }
  if (width <= 0 || height <= 0) return 'Room width and height must be greater than 0.'
  const dashed = Boolean(input.dashed)
  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : createId('rm'),
    name: name.trim(),
    x,
    y,
    width,
    height,
    fill:
      typeof input.fill === 'string' && input.fill.trim()
        ? input.fill.trim()
        : dashed
          ? 'transparent'
          : '#ffffff',
    dashed,
    showDimensions: input.showDimensions === undefined ? true : Boolean(input.showDimensions),
    excludeFromArea: Boolean(input.excludeFromArea),
    layerId: typeof input.layerId === 'string' && input.layerId ? input.layerId : activeLayerId,
  }
}

function normalizeWall(input: Record<string, unknown>, activeLayerId: string): Wall | string {
  const { x1, y1, x2, y2 } = input
  if (!isNumber(x1) || !isNumber(y1) || !isNumber(x2) || !isNumber(y2)) {
    return 'Wall x1, y1, x2, and y2 must be finite numbers (feet).'
  }
  if (Math.hypot(x2 - x1, y2 - y1) < 0.25) return 'Wall length must be at least 0.25 ft.'
  const kind: WallKind = isWallKind(input.kind) ? input.kind : 'interior-4'
  const thickness = isNumber(input.thicknessInches)
    ? Math.max(2, Math.min(24, input.thicknessInches)) / 12
    : wallThicknessFt(kind)
  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : createId('wall'),
    x1,
    y1,
    x2,
    y2,
    kind,
    thickness,
    layerId: typeof input.layerId === 'string' && input.layerId ? input.layerId : activeLayerId,
  }
}

function normalizeOpening(
  input: Record<string, unknown>,
  walls: Wall[],
  activeLayerId: string,
): Opening | string {
  if (!isOpeningKind(input.kind)) {
    return `Opening kind must be one of: ${OPENING_KINDS.join(', ')}.`
  }
  const { x, y } = input
  if (!isNumber(x) || !isNumber(y)) return 'Opening x and y must be finite numbers (feet).'
  const snap = input.snapToNearestWall !== false
  const snapped = snap ? projectPointOntoNearestWall(x, y, walls, 4) : null
  const finalX = snapped ? snapped.x : x
  const finalY = snapped ? snapped.y : y
  const rotation = isNumber(input.rotation)
    ? ((input.rotation % 360) + 360) % 360
    : snapped
      ? snapped.rotation
      : 0
  const width = isNumber(input.width)
    ? Math.max(1.5, Math.min(24, input.width))
    : (OPENING_DEFAULT_WIDTH.get(input.kind) ?? 3)

  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : createId('op'),
    kind: input.kind,
    x: finalX,
    y: finalY,
    width,
    rotation,
    flip: Boolean(input.flip),
    layerId: typeof input.layerId === 'string' && input.layerId ? input.layerId : activeLayerId,
  }
}

function normalizeFixture(input: Record<string, unknown>): Fixture | string {
  if (!isFixtureKind(input.kind)) {
    return `Fixture kind must be one of: ${FIXTURE_KINDS.join(', ')}.`
  }
  const { x, y } = input
  if (!isNumber(x) || !isNumber(y)) return 'Fixture x and y must be finite numbers (feet).'
  const defaults = FIXTURE_DEFAULTS.get(input.kind)!
  const width = isNumber(input.width) ? Math.max(0.5, input.width) : defaults.defaultWidth
  const height = isNumber(input.height) ? Math.max(0.5, input.height) : defaults.defaultHeight
  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : createId('fx'),
    kind: input.kind,
    label:
      typeof input.label === 'string' && input.label.trim() ? input.label.trim() : defaults.label,
    x,
    y,
    width,
    height,
    rotation: isNumber(input.rotation) ? ((input.rotation % 360) + 360) % 360 : 0,
    flip: Boolean(input.flip),
    layerId: typeof input.layerId === 'string' && input.layerId ? input.layerId : 'layer-fixtures',
  }
}

function normalizeNote(input: Record<string, unknown>): TextNote | string {
  const { text, x, y } = input
  if (typeof text !== 'string' || !text.trim()) return 'Note text must be a non-empty string.'
  if (!isNumber(x) || !isNumber(y)) return 'Note x and y must be finite numbers (feet).'
  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : createId('note'),
    text: text.trim(),
    x,
    y,
    fontSize: isNumber(input.fontSize) ? Math.max(10, Math.min(36, input.fontSize)) : 13,
    bold: Boolean(input.bold),
    color: typeof input.color === 'string' && input.color.trim() ? input.color.trim() : '#0f172a',
    layerId:
      typeof input.layerId === 'string' && input.layerId ? input.layerId : 'layer-annotations',
  }
}

function buildPerimeterWalls(room: Room, kind: WallKind): Wall[] {
  const thickness = wallThicknessFt(kind)
  const { x, y, width, height, layerId } = room
  return [
    { id: createId('wall'), x1: x, y1: y, x2: x + width, y2: y, kind, thickness, layerId },
    {
      id: createId('wall'),
      x1: x + width,
      y1: y,
      x2: x + width,
      y2: y + height,
      kind,
      thickness,
      layerId,
    },
    {
      id: createId('wall'),
      x1: x + width,
      y1: y + height,
      x2: x,
      y2: y + height,
      kind,
      thickness,
      layerId,
    },
    { id: createId('wall'), x1: x, y1: y + height, x2: x, y2: y, kind, thickness, layerId },
  ]
}

export function buildFloorPlanTools(deps: FloorPlanToolDeps): WebMCPTool[] {
  return [
    {
      name: 'get_floor_plan',
      description:
        'Read the active FloorCraft floor plan geometry in feet (rooms, walls, openings, fixtures, notes, measurements, layers) plus supported element kinds.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute: () => {
        const doc = deps.getDoc()
        const page = getActivePage(doc)
        const totalAreaSqFt = Math.round(computeTotalArea(page))
        return {
          title: doc.title,
          units: doc.units,
          activePage: { id: page.id, name: page.name },
          pages: doc.pages.map((p) => ({ id: p.id, name: p.name })),
          totalAreaSqFt,
          totalAreaFormatted: formatArea(totalAreaSqFt, doc.units),
          layers: doc.layers,
          rooms: page.rooms,
          walls: page.walls,
          openings: page.openings,
          fixtures: page.fixtures,
          notes: page.notes,
          measurements: page.measurements,
          supportedWallKinds: WALL_KINDS,
          supportedOpeningKinds: OPENING_KINDS,
          supportedFixtureKinds: FIXTURE_KINDS,
        }
      },
    },
    {
      name: 'add_room',
      description:
        'Add a rectangular room in feet (x, y top-left corner). Set autoWalls=true to generate its 4 perimeter walls in the same undo step.',
      inputSchema: {
        type: 'object',
        required: ['name', 'x', 'y', 'width', 'height'],
        properties: {
          name: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          fill: { type: 'string' },
          dashed: { type: 'boolean' },
          showDimensions: { type: 'boolean' },
          excludeFromArea: { type: 'boolean' },
          autoWalls: { type: 'boolean' },
          wallKind: { type: 'string', enum: WALL_KINDS },
        },
      },
      execute: (input) => {
        const doc = deps.getDoc()
        const room = normalizeRoom(input, doc.activeLayerId)
        if (typeof room === 'string') return { ok: false, error: room }
        const wallKind: WallKind = isWallKind(input.wallKind) ? input.wallKind : 'interior-4'
        if (input.autoWalls) {
          const walls = buildPerimeterWalls(room, wallKind)
          deps.dispatch({ type: 'APPLY_BATCH', replace: false, rooms: [room], walls })
          deps.dispatch({ type: 'SELECT', selection: { kind: 'room', id: room.id } })
          deps.onNotify(`Added ${room.name} with walls`)
          return { ok: true, id: room.id, room, wallIds: walls.map((w) => w.id) }
        }
        deps.dispatch({ type: 'ADD_ROOM', room })
        deps.onNotify(`Added ${room.name}`)
        return { ok: true, id: room.id, room, wallIds: [] }
      },
    },
    {
      name: 'add_wall',
      description: 'Add a wall segment between (x1, y1) and (x2, y2) in feet.',
      inputSchema: {
        type: 'object',
        required: ['x1', 'y1', 'x2', 'y2'],
        properties: {
          x1: { type: 'number' },
          y1: { type: 'number' },
          x2: { type: 'number' },
          y2: { type: 'number' },
          kind: { type: 'string', enum: WALL_KINDS },
          thicknessInches: { type: 'number' },
        },
      },
      execute: (input) => {
        const doc = deps.getDoc()
        const wall = normalizeWall(input, doc.activeLayerId)
        if (typeof wall === 'string') return { ok: false, error: wall }
        deps.dispatch({ type: 'ADD_WALL', wall })
        return { ok: true, id: wall.id, wall, lengthFt: Math.round(wallLength(wall) * 100) / 100 }
      },
    },
    {
      name: 'add_opening',
      description:
        'Add a door, window, or cased opening centered at (x, y) in feet. Snaps to the nearest wall by default.',
      inputSchema: {
        type: 'object',
        required: ['kind', 'x', 'y'],
        properties: {
          kind: { type: 'string', enum: OPENING_KINDS },
          x: { type: 'number' },
          y: { type: 'number' },
          width: { type: 'number' },
          rotation: { type: 'number' },
          flip: { type: 'boolean' },
          snapToNearestWall: { type: 'boolean' },
        },
      },
      execute: (input) => {
        const doc = deps.getDoc()
        const page = getActivePage(doc)
        const opening = normalizeOpening(input, page.walls, doc.activeLayerId)
        if (typeof opening === 'string') return { ok: false, error: opening }
        deps.dispatch({ type: 'ADD_OPENING', opening })
        return { ok: true, id: opening.id, opening }
      },
    },
    {
      name: 'add_fixture',
      description:
        'Add a kitchen, bathroom, bedroom, living, dining, office, or laundry fixture at top-left (x, y) in feet.',
      inputSchema: {
        type: 'object',
        required: ['kind', 'x', 'y'],
        properties: {
          kind: { type: 'string', enum: FIXTURE_KINDS },
          x: { type: 'number' },
          y: { type: 'number' },
          label: { type: 'string' },
          width: { type: 'number' },
          height: { type: 'number' },
          rotation: { type: 'number' },
          flip: { type: 'boolean' },
        },
      },
      execute: (input) => {
        const fixture = normalizeFixture(input)
        if (typeof fixture === 'string') return { ok: false, error: fixture }
        deps.dispatch({ type: 'ADD_FIXTURE', fixture })
        return { ok: true, id: fixture.id, fixture }
      },
    },
    {
      name: 'update_element',
      description:
        'Update properties of an existing wall, room, opening, fixture, or note by kind and id.',
      inputSchema: {
        type: 'object',
        required: ['kind', 'id', 'patch'],
        properties: {
          kind: { type: 'string', enum: ['wall', 'room', 'opening', 'fixture', 'note'] },
          id: { type: 'string' },
          patch: { type: 'object' },
        },
      },
      execute: (input) => {
        const { kind, id, patch } = input
        if (typeof id !== 'string' || !id.trim()) return { ok: false, error: 'Missing element id.' }
        if (!patch || typeof patch !== 'object') {
          return { ok: false, error: 'Patch must be an object.' }
        }
        const page = getActivePage(deps.getDoc())
        const record = patch as Record<string, unknown>

        if (kind === 'wall') {
          if (!page.walls.some((w) => w.id === id)) {
            return { ok: false, error: `Wall "${id}" not found.` }
          }
          deps.dispatch({
            type: 'UPDATE_WALL',
            id,
            patch: record as Partial<Wall>,
            recordHistory: true,
          })
          return { ok: true, kind, id }
        }
        if (kind === 'room') {
          if (!page.rooms.some((r) => r.id === id)) {
            return { ok: false, error: `Room "${id}" not found.` }
          }
          deps.dispatch({
            type: 'UPDATE_ROOM',
            id,
            patch: record as Partial<Room>,
            recordHistory: true,
          })
          return { ok: true, kind, id }
        }
        if (kind === 'opening') {
          if (!page.openings.some((o) => o.id === id)) {
            return { ok: false, error: `Opening "${id}" not found.` }
          }
          deps.dispatch({
            type: 'UPDATE_OPENING',
            id,
            patch: record as Partial<Opening>,
            recordHistory: true,
          })
          return { ok: true, kind, id }
        }
        if (kind === 'fixture') {
          if (!page.fixtures.some((f) => f.id === id)) {
            return { ok: false, error: `Fixture "${id}" not found.` }
          }
          deps.dispatch({
            type: 'UPDATE_FIXTURE',
            id,
            patch: record as Partial<Fixture>,
            recordHistory: true,
          })
          return { ok: true, kind, id }
        }
        if (kind === 'note') {
          if (!page.notes.some((n) => n.id === id)) {
            return { ok: false, error: `Note "${id}" not found.` }
          }
          deps.dispatch({
            type: 'UPDATE_NOTE',
            id,
            patch: record as Partial<TextNote>,
            recordHistory: true,
          })
          return { ok: true, kind, id }
        }
        return { ok: false, error: 'Unsupported element kind.' }
      },
    },
    {
      name: 'delete_element',
      description: 'Delete an element from the active floor plan by kind and id.',
      inputSchema: {
        type: 'object',
        required: ['kind', 'id'],
        properties: {
          kind: { type: 'string', enum: ['wall', 'room', 'opening', 'fixture', 'note', 'measurement'] },
          id: { type: 'string' },
        },
      },
      execute: (input) => {
        const { kind, id } = input
        if (typeof id !== 'string' || !id.trim()) return { ok: false, error: 'Missing element id.' }
        const validKinds: SelectionKind[] = [
          'wall',
          'room',
          'opening',
          'fixture',
          'note',
          'measurement',
        ]
        if (typeof kind !== 'string' || !validKinds.includes(kind as SelectionKind)) {
          return { ok: false, error: 'Unsupported element kind.' }
        }
        const page = getActivePage(deps.getDoc())
        const exists =
          (kind === 'wall' && page.walls.some((x) => x.id === id)) ||
          (kind === 'room' && page.rooms.some((x) => x.id === id)) ||
          (kind === 'opening' && page.openings.some((x) => x.id === id)) ||
          (kind === 'fixture' && page.fixtures.some((x) => x.id === id)) ||
          (kind === 'note' && page.notes.some((x) => x.id === id)) ||
          (kind === 'measurement' && page.measurements.some((x) => x.id === id))
        if (!exists) return { ok: false, error: `${kind} "${id}" not found.` }
        deps.dispatch({ type: 'DELETE_ELEMENT', kind: kind as SelectionKind, id })
        return { ok: true, kind, id }
      },
    },
    {
      name: 'set_floor_plan',
      description:
        'Create or append an entire floor plan in a single undoable step (coordinates in feet). Replacing a non-empty plan asks the user to confirm.',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          units: { type: 'string', enum: ['imperial', 'metric'] },
          pageName: { type: 'string' },
          replaceExisting: { type: 'boolean' },
          rooms: { type: 'array', items: { type: 'object' } },
          walls: { type: 'array', items: { type: 'object' } },
          openings: { type: 'array', items: { type: 'object' } },
          fixtures: { type: 'array', items: { type: 'object' } },
          notes: { type: 'array', items: { type: 'object' } },
        },
      },
      annotations: { consequentialHint: true },
      execute: async (input, context) => {
        const doc = deps.getDoc()
        const page = getActivePage(doc)
        const replace = input.replaceExisting !== false
        const hasExisting =
          page.rooms.length > 0 ||
          page.walls.length > 0 ||
          page.openings.length > 0 ||
          page.fixtures.length > 0 ||
          page.notes.length > 0

        if (replace && hasExisting) {
          const allowed = await deps.confirmAction(
            'Replace the current floor plan with the AI-generated layout?',
            context?.signal,
          )
          if (!allowed) {
            return { ok: false, error: 'User declined replacing the current floor plan.' }
          }
        }

        const walls: Wall[] = []
        const rawWalls = Array.isArray(input.walls) ? input.walls : []
        for (const item of rawWalls) {
          const normalized = normalizeWall((item ?? {}) as Record<string, unknown>, doc.activeLayerId)
          if (typeof normalized === 'string') return { ok: false, error: normalized }
          walls.push(normalized)
        }

        const rooms: Room[] = []
        const rawRooms = Array.isArray(input.rooms) ? input.rooms : []
        for (const item of rawRooms) {
          const rec = (item ?? {}) as Record<string, unknown>
          const normalized = normalizeRoom(rec, doc.activeLayerId)
          if (typeof normalized === 'string') return { ok: false, error: normalized }
          rooms.push(normalized)
          if (rec.autoWalls) {
            const wk: WallKind = isWallKind(rec.wallKind) ? rec.wallKind : 'interior-4'
            walls.push(...buildPerimeterWalls(normalized, wk))
          }
        }

        const snapWallPool = replace ? walls : [...page.walls, ...walls]
        const openings: Opening[] = []
        const rawOpenings = Array.isArray(input.openings) ? input.openings : []
        for (const item of rawOpenings) {
          const normalized = normalizeOpening(
            (item ?? {}) as Record<string, unknown>,
            snapWallPool,
            doc.activeLayerId,
          )
          if (typeof normalized === 'string') return { ok: false, error: normalized }
          openings.push(normalized)
        }

        const fixtures: Fixture[] = []
        const rawFixtures = Array.isArray(input.fixtures) ? input.fixtures : []
        for (const item of rawFixtures) {
          const normalized = normalizeFixture((item ?? {}) as Record<string, unknown>)
          if (typeof normalized === 'string') return { ok: false, error: normalized }
          fixtures.push(normalized)
        }

        const notes: TextNote[] = []
        const rawNotes = Array.isArray(input.notes) ? input.notes : []
        for (const item of rawNotes) {
          const normalized = normalizeNote((item ?? {}) as Record<string, unknown>)
          if (typeof normalized === 'string') return { ok: false, error: normalized }
          notes.push(normalized)
        }

        deps.dispatch({
          type: 'APPLY_BATCH',
          replace,
          title: typeof input.title === 'string' && input.title.trim() ? input.title.trim() : undefined,
          units: isUnitSystem(input.units) ? input.units : undefined,
          pageName:
            typeof input.pageName === 'string' && input.pageName.trim()
              ? input.pageName.trim()
              : undefined,
          rooms,
          walls,
          openings,
          fixtures,
          notes,
        })

        deps.onFitToWindow()
        deps.onNotify(replace ? 'Applied generated floor plan' : 'Added elements to floor plan')

        const areaRooms = replace ? rooms : [...page.rooms, ...rooms]
        const totalAreaSqFt = Math.round(
          areaRooms.reduce(
            (sum, rm) => (rm.dashed || rm.excludeFromArea ? sum : sum + rm.width * rm.height),
            0,
          ),
        )
        return {
          ok: true,
          counts: {
            rooms: rooms.length,
            walls: walls.length,
            openings: openings.length,
            fixtures: fixtures.length,
            notes: notes.length,
          },
          totalAreaSqFt,
        }
      },
    },
  ]
}

export function registerFloorPlanTools(deps: FloorPlanToolDeps): {
  tools: WebMCPTool[]
  unregister: () => void
} {
  const tools = buildFloorPlanTools(deps)
  const modelContext = (document as Document & { modelContext?: ModelContextLike }).modelContext
  const controller = new AbortController()

  if (typeof modelContext?.registerTool === 'function') {
    for (const tool of tools) {
      void modelContext.registerTool(tool, { signal: controller.signal })
    }
  }

  return {
    tools,
    unregister: () => {
      controller.abort()
      if (typeof modelContext?.unregisterTool === 'function') {
        for (const tool of tools) {
          modelContext.unregisterTool(tool.name)
        }
      }
    },
  }
}

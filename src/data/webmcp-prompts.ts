import type { createAgent } from '@ui-sdk/react/agent'
import type { WebMCPTool } from '../lib/webmcp'

export type SamplePromptId =
  | 'cottage-2bed'
  | 'sunroom-wing'
  | 'remodel-office'
  | 'upper-loft'

export type PromptRunEntry = {
  id: string
  toolName: string
  ok: boolean
  summary: string
  output: unknown
}

export type AgentBundle = {
  agent: ReturnType<typeof createAgent>
  tools: WebMCPTool[]
}

export type SamplePromptSpec = {
  id: SamplePromptId
  title: string
  badge: string
  prompt: string
  run: (bundle: AgentBundle) => Promise<PromptRunEntry[]>
}

function makeEntry(
  toolName: string,
  ok: boolean,
  summary: string,
  output: unknown,
): PromptRunEntry {
  return {
    id: `${toolName}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    toolName,
    ok,
    summary,
    output,
  }
}

function getTool(bundle: AgentBundle, name: string): WebMCPTool {
  const tool = bundle.tools.find((t) => t.name === name)
  if (!tool) throw new Error(`Tool "${name}" is not registered`)
  return tool
}

export const SAMPLE_PROMPTS: SamplePromptSpec[] = [
  {
    id: 'cottage-2bed',
    title: 'Craftsman 2-Bed Cottage',
    badge: 'set_floor_plan · confirms',
    prompt:
      'Replace the current plan with a 1,344 sq ft, 2-Bed / 2-Bath Craftsman Cottage (42\' × 32\') with Living & Dining, Kitchen, Guest Bedroom, Hall Bath, Primary Bath, Walk-In Closet, Primary Bedroom, exterior-8 walls, doors, windows, and built-in fixtures.',
    run: async (bundle) => {
      const setPlan = getTool(bundle, 'set_floor_plan')
      const res = (await setPlan.execute({
        title: 'Craftsman 2-Bed Cottage',
        units: 'imperial',
        pageName: 'Main Floor',
        replaceExisting: true,
        rooms: [
          { name: 'Living & Dining', x: 2, y: 2, width: 26, height: 16 },
          { name: 'Kitchen', x: 28, y: 2, width: 16, height: 16 },
          { name: 'Guest Bedroom', x: 2, y: 18, width: 13, height: 16 },
          { name: 'Hall Bath', x: 15, y: 18, width: 7, height: 16 },
          { name: 'Primary Bath', x: 22, y: 18, width: 8, height: 10 },
          { name: 'Walk-In Closet', x: 22, y: 28, width: 8, height: 6 },
          { name: 'Primary Bedroom', x: 30, y: 18, width: 14, height: 16 },
        ],
        walls: [
          { x1: 2, y1: 2, x2: 44, y2: 2, kind: 'exterior-8' },
          { x1: 44, y1: 2, x2: 44, y2: 34, kind: 'exterior-8' },
          { x1: 44, y1: 34, x2: 2, y2: 34, kind: 'exterior-8' },
          { x1: 2, y1: 34, x2: 2, y2: 2, kind: 'exterior-8' },
          { x1: 28, y1: 2, x2: 28, y2: 18, kind: 'interior-4' },
          { x1: 2, y1: 18, x2: 44, y2: 18, kind: 'interior-4' },
          { x1: 15, y1: 18, x2: 15, y2: 34, kind: 'interior-4' },
          { x1: 22, y1: 18, x2: 22, y2: 34, kind: 'interior-4' },
          { x1: 22, y1: 28, x2: 30, y2: 28, kind: 'interior-4' },
          { x1: 30, y1: 18, x2: 30, y2: 34, kind: 'interior-4' },
        ],
        openings: [
          { kind: 'door-single', x: 8, y: 2, width: 3 },
          { kind: 'door-sliding', x: 2, y: 10, width: 6 },
          { kind: 'window', x: 18, y: 2, width: 5 },
          { kind: 'window', x: 36, y: 2, width: 4 },
          { kind: 'opening-cased', x: 28, y: 11, width: 6 },
          { kind: 'door-single', x: 11, y: 18, width: 3 },
          { kind: 'door-single', x: 19.8, y: 18, width: 2.6 },
          { kind: 'door-single', x: 30, y: 23, width: 2.8 },
          { kind: 'door-single', x: 30, y: 31, width: 2.8 },
          { kind: 'door-single', x: 34, y: 18, width: 3 },
          { kind: 'window', x: 8.5, y: 34, width: 4.5 },
          { kind: 'window', x: 37, y: 34, width: 5 },
        ],
        fixtures: [
          { kind: 'sofa-3', x: 5, y: 5, label: 'Sofa' },
          { kind: 'table-dining', x: 16.5, y: 7.5, label: 'Dining Table' },
          { kind: 'counter-straight', x: 28.4, y: 2.4, width: 15.2, height: 2.2, label: 'Counter' },
          { kind: 'stove', x: 30.2, y: 2.4, label: 'Range' },
          { kind: 'sink-double', x: 35.4, y: 2.5, label: 'Kitchen Sink' },
          { kind: 'fridge', x: 40.6, y: 2.4, label: 'Fridge' },
          { kind: 'island', x: 32, y: 8.8, width: 7, height: 3, label: 'Island' },
          { kind: 'bed-queen', x: 5.5, y: 25.5, rotation: 180, label: 'Guest Bed' },
          { kind: 'vanity-single', x: 15.6, y: 19.2, label: 'Hall Vanity' },
          { kind: 'toilet', x: 19.5, y: 24.5, label: 'Hall Toilet' },
          { kind: 'bathtub', x: 15.6, y: 30.6, label: 'Hall Tub' },
          { kind: 'vanity-double', x: 22.8, y: 18.5, label: 'Primary Vanity' },
          { kind: 'shower', x: 22.4, y: 23.8, label: 'Primary Shower' },
          { kind: 'toilet', x: 27.6, y: 24.2, label: 'Primary Toilet' },
          { kind: 'bed-king', x: 36.2, y: 26.8, rotation: 180, label: 'King Bed' },
        ],
      })) as { ok: boolean; error?: string; totalAreaSqFt?: number }
      return [
        makeEntry(
          'set_floor_plan',
          res.ok,
          res.ok
            ? `Created Craftsman 2-Bed Cottage (${res.totalAreaSqFt ?? 1344} sq ft)`
            : res.error ?? 'Declined',
          res,
        ),
      ]
    },
  },
  {
    id: 'sunroom-wing',
    title: 'Add Furnished Sunroom Wing',
    badge: 'get → add_room · opening · fixture',
    prompt:
      'Inspect the current floor plan, find the rightmost room edge, and attach a 14\' × 12\' furnished Sunroom wing with exterior-6 walls, a 6\' sliding door on the shared wall, two 6\' windows, a 3-seat sofa, and an armchair.',
    run: async (bundle) => {
      const entries: PromptRunEntry[] = []
      const getPlan = getTool(bundle, 'get_floor_plan')
      const addRoom = getTool(bundle, 'add_room')
      const addOpening = getTool(bundle, 'add_opening')
      const addFixture = getTool(bundle, 'add_fixture')

      const plan = (await getPlan.execute({})) as {
        rooms: Array<{ name: string; x: number; y: number; width: number; height: number }>
      }
      const anchor =
        plan.rooms.find((r) => r.name === 'Master Bedroom') ??
        plan.rooms.reduce<
          { name: string; x: number; y: number; width: number; height: number } | undefined
        >((best, rm) => (!best || rm.x + rm.width > best.x + best.width ? rm : best), undefined)

      const rightEdge = anchor ? anchor.x + anchor.width : 20
      const topY = anchor ? Math.max(2, anchor.y + Math.max(0, (anchor.height - 12) / 2)) : 6
      entries.push(
        makeEntry(
          'get_floor_plan',
          true,
          anchor ? `Attaching east of "${anchor.name}" (x=${rightEdge})` : 'Using blank origin x=20',
          { anchorRoom: anchor?.name ?? null, rightEdge, topY },
        ),
      )

      const roomRes = (await addRoom.execute({
        name: 'Sunroom',
        x: rightEdge,
        y: topY,
        width: 14,
        height: 12,
        autoWalls: true,
        wallKind: 'exterior-6',
      })) as { ok: boolean; error?: string }
      entries.push(
        makeEntry('add_room', roomRes.ok, roomRes.ok ? 'Added Sunroom with 4 walls' : roomRes.error ?? 'Failed', roomRes),
      )

      const doorRes = (await addOpening.execute({
        kind: 'door-sliding',
        x: rightEdge,
        y: topY + 6,
        width: 6,
        snapToNearestWall: true,
      })) as { ok: boolean; error?: string }
      await addOpening.execute({ kind: 'window', x: rightEdge + 7, y: topY, width: 6 })
      await addOpening.execute({ kind: 'window', x: rightEdge + 14, y: topY + 6, width: 6 })
      entries.push(
        makeEntry('add_opening', doorRes.ok, 'Placed sliding door + 2 exterior windows', doorRes),
      )

      const fxRes = (await addFixture.execute({
        kind: 'sofa-3',
        x: rightEdge + 3.4,
        y: topY + 8,
        label: 'Sunroom Sofa',
      })) as { ok: boolean }
      await addFixture.execute({
        kind: 'armchair',
        x: rightEdge + 9.2,
        y: topY + 2.8,
        label: 'Sunroom Chair',
      })
      entries.push(makeEntry('add_fixture', fxRes.ok, 'Furnished Sunroom with sofa and armchair', fxRes))
      return entries
    },
  },
  {
    id: 'remodel-office',
    title: 'Remodel to Home Office + Metric',
    badge: 'update_element · act',
    prompt:
      'Find Bedroom 4 (or the last room in the plan), rename it to Home Office, place an Office Desk and Reading Chair inside its bounds, and switch Measurement units to metric (m).',
    run: async (bundle) => {
      const entries: PromptRunEntry[] = []
      const getPlan = getTool(bundle, 'get_floor_plan')
      const updateEl = getTool(bundle, 'update_element')
      const addFixture = getTool(bundle, 'add_fixture')

      const plan = (await getPlan.execute({})) as {
        rooms: Array<{ id: string; name: string; x: number; y: number }>
      }
      const target =
        plan.rooms.find((r) => r.name === 'Bedroom 4') ??
        plan.rooms.find((r) => /bedroom/i.test(r.name)) ??
        plan.rooms[plan.rooms.length - 1]

      if (!target) {
        return [makeEntry('get_floor_plan', false, 'No rooms found to remodel', plan)]
      }

      const upd = (await updateEl.execute({
        kind: 'room',
        id: target.id,
        patch: { name: 'Home Office' },
      })) as { ok: boolean; error?: string }
      entries.push(
        makeEntry(
          'update_element',
          upd.ok,
          upd.ok ? `Renamed "${target.name}" to "Home Office"` : upd.error ?? 'Failed',
          upd,
        ),
      )

      const fx1 = (await addFixture.execute({
        kind: 'desk',
        x: target.x + 1.5,
        y: target.y + 1.5,
        label: 'Office Desk',
      })) as { ok: boolean }
      await addFixture.execute({
        kind: 'armchair',
        x: target.x + 6.5,
        y: target.y + 6.5,
        label: 'Reading Chair',
      })
      entries.push(makeEntry('add_fixture', fx1.ok, 'Added Office Desk and Reading Chair', fx1))

      const actRes = await bundle.agent.act({
        steps: [{ ref: 'Measurement units', action: 'setValue', args: ['m'] }],
      })
      entries.push(
        makeEntry(
          'act',
          actRes.ok,
          actRes.ok ? 'Switched units to metric (m)' : actRes.error?.message ?? 'Failed',
          actRes,
        ),
      )
      return entries
    },
  },
  {
    id: 'upper-loft',
    title: 'Second-Story Upper Loft',
    badge: 'act · set_floor_plan (new page)',
    prompt:
      'Press Add floor page via ui-sdk act, then build an Upper Loft on the new empty floor (Loft Studio 22\' × 18\', Loft Bath 8\' × 10\', Storage 8\' × 8\') without touching Page 1.',
    run: async (bundle) => {
      const entries: PromptRunEntry[] = []
      const addPageRes = await bundle.agent.act({
        steps: [{ ref: 'Add floor page', action: 'press' }],
      })
      entries.push(
        makeEntry(
          'act',
          addPageRes.ok,
          addPageRes.ok ? 'Added new blank floor page' : addPageRes.error?.message ?? 'Failed',
          addPageRes,
        ),
      )
      if (!addPageRes.ok) return entries

      const setPlan = getTool(bundle, 'set_floor_plan')
      const res = (await setPlan.execute({
        pageName: 'Upper Loft',
        replaceExisting: true,
        rooms: [
          { name: 'Loft Studio', x: 2, y: 2, width: 22, height: 18, autoWalls: true, wallKind: 'exterior-8' },
          { name: 'Loft Bath', x: 24, y: 2, width: 8, height: 10, autoWalls: true, wallKind: 'interior-4' },
          { name: 'Storage', x: 24, y: 12, width: 8, height: 8, autoWalls: true, wallKind: 'interior-4' },
        ],
        openings: [
          { kind: 'door-single', x: 24, y: 7 },
          { kind: 'door-single', x: 24, y: 16 },
          { kind: 'window', x: 13, y: 2, width: 6 },
        ],
        fixtures: [
          { kind: 'bed-queen', x: 4, y: 5 },
          { kind: 'desk', x: 15, y: 14 },
          { kind: 'shower', x: 28, y: 2.4 },
          { kind: 'toilet', x: 25, y: 2.4 },
          { kind: 'vanity-single', x: 25, y: 9.6, rotation: 180 },
        ],
      })) as { ok: boolean; error?: string; totalAreaSqFt?: number }
      entries.push(
        makeEntry(
          'set_floor_plan',
          res.ok,
          res.ok ? `Created Upper Loft (${res.totalAreaSqFt ?? 540} sq ft)` : res.error ?? 'Failed',
          res,
        ),
      )
      return entries
    },
  },
]

export const ALL_TOOL_OPTIONS = [
  { value: 'get_floor_plan', label: 'get_floor_plan (read)' },
  { value: 'add_room', label: 'add_room' },
  { value: 'add_wall', label: 'add_wall' },
  { value: 'add_opening', label: 'add_opening' },
  { value: 'add_fixture', label: 'add_fixture' },
  { value: 'update_element', label: 'update_element' },
  { value: 'delete_element', label: 'delete_element' },
  { value: 'set_floor_plan', label: 'set_floor_plan (batch)' },
  { value: 'snapshot', label: 'snapshot (ui-sdk)' },
  { value: 'query', label: 'query (ui-sdk)' },
  { value: 'act', label: 'act (ui-sdk)' },
]

export const DEFAULT_TOOL_INPUTS: Record<string, string> = {
  get_floor_plan: '{}',
  add_room: JSON.stringify(
    { name: 'Study', x: 2, y: 44, width: 10, height: 10, autoWalls: true, wallKind: 'interior-4' },
    null,
    2,
  ),
  add_wall: JSON.stringify({ x1: 2, y1: 56, x2: 12, y2: 56, kind: 'interior-4' }, null, 2),
  add_opening: JSON.stringify(
    { kind: 'door-single', x: 7, y: 44, width: 3, snapToNearestWall: true },
    null,
    2,
  ),
  add_fixture: JSON.stringify({ kind: 'desk', x: 4, y: 46, label: 'Study Desk' }, null, 2),
  update_element: JSON.stringify(
    { kind: 'room', id: 'rm-bed4', patch: { name: 'Guest Suite' } },
    null,
    2,
  ),
  delete_element: JSON.stringify({ kind: 'room', id: 'rm-study' }, null, 2),
  set_floor_plan: JSON.stringify(
    {
      title: 'Minimal Studio',
      replaceExisting: true,
      rooms: [
        { name: 'Studio', x: 2, y: 2, width: 22, height: 18, autoWalls: true, wallKind: 'exterior-8' },
      ],
      openings: [{ kind: 'door-single', x: 10, y: 20 }],
      fixtures: [{ kind: 'bed-queen', x: 4, y: 4 }, { kind: 'sofa-3', x: 12, y: 12 }],
    },
    null,
    2,
  ),
  snapshot: '{}',
  query: JSON.stringify({ text: 'grid' }, null, 2),
  act: JSON.stringify(
    { steps: [{ ref: 'Measurement units', action: 'setValue', args: ['m'] }] },
    null,
    2,
  ),
}

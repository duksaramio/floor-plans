import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test } from 'vitest'
import App from '../App'
import { STORAGE_KEY } from '../state/floorplan-reducer'
import type { WebMCPTool } from './webmcp'

let tools: Map<string, WebMCPTool>

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEY)
  tools = new Map()
  Object.assign(document, {
    modelContext: {
      registerTool: async (tool: WebMCPTool) => {
        tools.set(tool.name, tool)
      },
      unregisterTool: (name: string) => {
        tools.delete(name)
      },
    },
  })
})

afterEach(() => {
  Reflect.deleteProperty(document, 'modelContext')
})

test('Prompt 1: designs a furnished 2-Bed / 2-Bath Craftsman Cottage from scratch', async () => {
  const user = userEvent.setup()
  render(<App />)

  const setPlan = tools.get('set_floor_plan')!
  const getPlan = tools.get('get_floor_plan')!

  let pending!: Promise<unknown>
  act(() => {
    pending = Promise.resolve(
      setPlan.execute({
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
          { kind: 'door-single', x: 18.5, y: 18, width: 2.8 },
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
          { kind: 'bed-king', x: 35.5, y: 25.5, rotation: 180, label: 'King Bed' },
        ],
      }),
    )
  })

  expect(await screen.findByText('Confirm agent action')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Allow' }))

  const res = (await pending) as {
    ok: boolean
    totalAreaSqFt: number
    counts: { rooms: number; walls: number; openings: number; fixtures: number }
  }
  expect(res.ok).toBe(true)
  expect(res.totalAreaSqFt).toBe(1344)
  expect(res.counts).toMatchObject({ rooms: 7, walls: 10, openings: 12, fixtures: 15 })

  const state = (await getPlan.execute({})) as { title: string; rooms: Array<{ name: string }> }
  expect(state.title).toBe('Craftsman 2-Bed Cottage')
  expect(screen.getAllByText('Living & Dining').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Primary Bedroom').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Guest Bedroom').length).toBeGreaterThan(0)
  expect(screen.getByRole('tab', { name: 'Main Floor' })).toBeTruthy()
})

test('Prompt 2: inspects Ranch plan and adds a furnished Sunroom wing', async () => {
  render(<App />)

  const getPlan = tools.get('get_floor_plan')!
  const addRoom = tools.get('add_room')!
  const addOpening = tools.get('add_opening')!
  const addFixture = tools.get('add_fixture')!

  const plan = (await getPlan.execute({})) as {
    rooms: Array<{ name: string; x: number; y: number; width: number; height: number }>
  }
  const master = plan.rooms.find((r) => r.name === 'Master Bedroom')!
  const rightEdge = master.x + master.width

  let roomRes!: { ok: boolean; wallIds: string[] }
  await act(async () => {
    roomRes = (await addRoom.execute({
      name: 'Sunroom',
      x: rightEdge,
      y: master.y + 2,
      width: 14,
      height: 12,
      autoWalls: true,
      wallKind: 'exterior-6',
    })) as typeof roomRes
  })
  expect(roomRes.ok).toBe(true)
  expect(roomRes.wallIds).toHaveLength(4)

  let doorRes!: { ok: boolean; opening: { x: number } }
  await act(async () => {
    doorRes = (await addOpening.execute({
      kind: 'door-sliding',
      x: rightEdge + 0.2,
      y: master.y + 8,
      width: 6,
      snapToNearestWall: true,
    })) as typeof doorRes
    await addOpening.execute({ kind: 'window', x: rightEdge + 7, y: master.y + 2, width: 6 })
    await addOpening.execute({ kind: 'window', x: rightEdge + 14, y: master.y + 8, width: 6 })
    await addFixture.execute({ kind: 'sofa-3', x: rightEdge + 3.5, y: master.y + 9.5 })
    await addFixture.execute({ kind: 'armchair', x: rightEdge + 9.5, y: master.y + 4.5 })
  })
  expect(doorRes.ok).toBe(true)
  expect(doorRes.opening.x).toBeCloseTo(rightEdge, 1)

  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Sunroom').length).toBeGreaterThan(0)
})

test('Prompt 3: remodels Bedroom 4 into Home Office and switches units to metric', async () => {
  render(<App />)

  const getPlan = tools.get('get_floor_plan')!
  const updateEl = tools.get('update_element')!
  const addFixture = tools.get('add_fixture')!
  const actTool = tools.get('act')!

  const plan = (await getPlan.execute({})) as {
    rooms: Array<{ id: string; name: string; x: number; y: number }>
  }
  const bed4 = plan.rooms.find((r) => r.name === 'Bedroom 4')!

  await act(async () => {
    const upd = (await updateEl.execute({
      kind: 'room',
      id: bed4.id,
      patch: { name: 'Home Office' },
    })) as { ok: boolean }
    expect(upd.ok).toBe(true)

    await addFixture.execute({ kind: 'desk', x: bed4.x + 2, y: bed4.y + 2, label: 'Office Desk' })
    await addFixture.execute({ kind: 'armchair', x: bed4.x + 7, y: bed4.y + 7, label: 'Reading Chair' })
  })

  const unitRes = (await actTool.execute({
    steps: [{ ref: 'Measurement units', action: 'setValue', args: ['m'] }],
  })) as { ok: boolean; error?: { message: string } }
  expect(unitRes.ok, unitRes.error?.message).toBe(true)

  expect(screen.queryByText('Bedroom 4')).toBeNull()
  expect(screen.getAllByText('Home Office').length).toBeGreaterThan(0)
  expect(screen.getAllByText(/m²/).length).toBeGreaterThan(0)
})

test('Prompt 4: builds a second-story Upper Loft without confirmation on an empty new page', async () => {
  const user = userEvent.setup()
  render(<App />)

  const actTool = tools.get('act')!
  const setPlan = tools.get('set_floor_plan')!

  const addPageRes = (await actTool.execute({
    steps: [{ ref: 'Add floor page', action: 'press' }],
  })) as { ok: boolean; error?: { message: string } }
  expect(addPageRes.ok, addPageRes.error?.message).toBe(true)

  let loftRes!: { ok: boolean; totalAreaSqFt: number }
  await act(async () => {
    loftRes = (await setPlan.execute({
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
    })) as typeof loftRes
  })

  expect(loftRes.ok).toBe(true)
  expect(loftRes.totalAreaSqFt).toBe(540)
  expect(screen.queryByText('Confirm agent action')).toBeNull()
  expect(screen.getByRole('tab', { name: 'Upper Loft' })).toBeTruthy()
  expect(screen.getAllByText('Loft Studio').length).toBeGreaterThan(0)

  await user.click(screen.getByRole('tab', { name: 'Page 1' }))
  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)
})

import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test } from 'vitest'
import App from '../App'
import { STORAGE_KEY } from '../state/floorplan-reducer'
import type { WebMCPTool } from './webmcp'

let registeredTools: Map<string, WebMCPTool>
let unregisteredNames: string[]

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEY)
  registeredTools = new Map()
  unregisteredNames = []

  Object.assign(document, {
    modelContext: {
      registerTool: async (tool: WebMCPTool) => {
        registeredTools.set(tool.name, tool)
      },
      unregisterTool: (name: string) => {
        unregisteredNames.push(name)
        registeredTools.delete(name)
      },
    },
  })
})

afterEach(() => {
  Reflect.deleteProperty(document, 'modelContext')
})

test('registers ui-sdk and FloorCraft domain WebMCP tools and cleans up on unmount', () => {
  const { unmount } = render(<App />)

  for (const name of [
    'snapshot',
    'query',
    'act',
    'get_floor_plan',
    'add_room',
    'add_wall',
    'add_opening',
    'add_fixture',
    'update_element',
    'delete_element',
    'set_floor_plan',
  ]) {
    expect(registeredTools.has(name), `missing tool ${name}`).toBe(true)
  }

  expect(registeredTools.get('get_floor_plan')?.annotations?.readOnlyHint).toBe(true)
  expect(registeredTools.get('set_floor_plan')?.annotations?.consequentialHint).toBe(true)

  unmount()
  expect(unregisteredNames).toContain('get_floor_plan')
  expect(unregisteredNames).toContain('set_floor_plan')
  expect(registeredTools.has('add_room')).toBe(false)
})

test('domain WebMCP tools read and mutate rooms, walls, openings, and fixtures', async () => {
  render(<App />)

  const getPlan = registeredTools.get('get_floor_plan')!
  const initial = (await getPlan.execute({})) as {
    title: string
    rooms: Array<{ id: string; name: string }>
    supportedFixtureKinds: string[]
  }
  expect(initial.rooms.some((r) => r.name === 'Master Bedroom')).toBe(true)
  expect(initial.supportedFixtureKinds).toContain('sofa-3')

  const addRoom = registeredTools.get('add_room')!
  let roomRes!: { ok: boolean; id: string; wallIds: string[] }
  await act(async () => {
    roomRes = (await addRoom.execute({
      name: 'Sunroom',
      x: 70,
      y: 10,
      width: 12,
      height: 10,
      autoWalls: true,
      wallKind: 'exterior-6',
    })) as typeof roomRes
  })
  expect(roomRes.ok).toBe(true)
  expect(roomRes.wallIds).toHaveLength(4)
  expect(screen.getAllByText('Sunroom').length).toBeGreaterThan(0)

  const addWall = registeredTools.get('add_wall')!
  let wallRes!: { ok: boolean; id: string; lengthFt: number }
  await act(async () => {
    wallRes = (await addWall.execute({
      x1: 70,
      y1: 22,
      x2: 82,
      y2: 22,
      kind: 'interior-4',
    })) as typeof wallRes
  })
  expect(wallRes.ok).toBe(true)
  expect(wallRes.lengthFt).toBe(12)

  const addOpening = registeredTools.get('add_opening')!
  let opRes!: { ok: boolean; id: string; opening: { y: number } }
  await act(async () => {
    opRes = (await addOpening.execute({
      kind: 'door-single',
      x: 76,
      y: 22.4,
      snapToNearestWall: true,
    })) as typeof opRes
  })
  expect(opRes.ok).toBe(true)
  expect(opRes.opening.y).toBeCloseTo(22, 1)

  const addFixture = registeredTools.get('add_fixture')!
  let fxRes!: { ok: boolean; id: string }
  await act(async () => {
    fxRes = (await addFixture.execute({
      kind: 'sofa-3',
      x: 72,
      y: 13,
      label: 'Lounge Sofa',
    })) as typeof fxRes
  })
  expect(fxRes.ok).toBe(true)

  const updateEl = registeredTools.get('update_element')!
  await act(async () => {
    const res = (await updateEl.execute({
      kind: 'room',
      id: roomRes.id,
      patch: { name: 'Garden Room' },
    })) as { ok: boolean }
    expect(res.ok).toBe(true)
  })
  expect(screen.getAllByText('Garden Room').length).toBeGreaterThan(0)

  const deleteEl = registeredTools.get('delete_element')!
  await act(async () => {
    const res = (await deleteEl.execute({ kind: 'room', id: roomRes.id })) as { ok: boolean }
    expect(res.ok).toBe(true)
  })
  expect(screen.queryByText('Garden Room')).toBeNull()

  const missing = (await deleteEl.execute({ kind: 'room', id: 'nope' })) as { ok: boolean }
  expect(missing.ok).toBe(false)
})

test('set_floor_plan requires user confirmation to replace existing plan and is undoable', async () => {
  const user = userEvent.setup()
  render(<App />)

  const setPlan = registeredTools.get('set_floor_plan')!
  const payload = {
    title: 'AI Studio Loft',
    replaceExisting: true,
    rooms: [
      { name: 'Loft Living', x: 2, y: 2, width: 20, height: 16, autoWalls: true, wallKind: 'exterior-8' },
      { name: 'Sleep Alcove', x: 22, y: 2, width: 12, height: 12, autoWalls: true, wallKind: 'interior-4' },
    ],
    openings: [{ kind: 'door-single', x: 22, y: 8 }],
    fixtures: [{ kind: 'bed-queen', x: 25, y: 5 }],
  }

  let deniedPromise!: Promise<unknown>
  act(() => {
    deniedPromise = Promise.resolve(setPlan.execute(payload))
  })

  expect(await screen.findByText('Confirm agent action')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Deny' }))
  const deniedResult = (await deniedPromise) as { ok: boolean; error?: string }
  expect(deniedResult.ok).toBe(false)
  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)

  let allowedPromise!: Promise<unknown>
  act(() => {
    allowedPromise = Promise.resolve(setPlan.execute(payload))
  })

  expect(await screen.findByText('Confirm agent action')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Allow' }))
  const allowedResult = (await allowedPromise) as {
    ok: boolean
    counts: { rooms: number; walls: number; openings: number; fixtures: number }
    totalAreaSqFt: number
  }
  expect(allowedResult.ok).toBe(true)
  expect(allowedResult.counts).toEqual({
    rooms: 2,
    walls: 8,
    openings: 1,
    fixtures: 1,
    notes: 0,
  })
  expect(allowedResult.totalAreaSqFt).toBe(464)
  expect(screen.getAllByText('Loft Living').length).toBeGreaterThan(0)
  expect(screen.queryByText('Master Bedroom')).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Undo action' }))
  expect(screen.getAllByText('Master Bedroom').length).toBeGreaterThan(0)
})

test('in-app AI / WebMCP drawer runs sample prompts and manual Tool Tester', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('button', { name: 'AI / WebMCP' }))
  expect(await screen.findByText('AI Prompts & WebMCP Runner')).toBeTruthy()
  expect(screen.getByText('Craftsman 2-Bed Cottage')).toBeTruthy()
  expect(screen.getByText('Add Furnished Sunroom Wing')).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Run Craftsman 2-Bed Cottage' }))
  expect(await screen.findByText('Confirm agent action')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Allow' }))

  expect((await screen.findAllByText('Living & Dining')).length).toBeGreaterThan(0)
  expect(screen.getByText(/Created Craftsman 2-Bed Cottage/)).toBeTruthy()

  await user.click(screen.getByRole('tab', { name: 'Tool Tester' }))
  await user.click(screen.getByRole('button', { name: 'Run tool' }))
  expect(screen.getByText(/"title": "Craftsman 2-Bed Cottage"/)).toBeTruthy()
})

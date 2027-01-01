import { describe, expect, test } from 'vitest'
import {
  computeTotalArea,
  formatArea,
  formatLength,
  snapEndpoint,
  snapValue,
  wallLength,
} from './units'
import { createDocumentFromTemplate } from '../data/templates'
import { floorplanReducer, getActivePage, type HistoryState } from '../state/floorplan-reducer'
import { parseImportedJson, serializeFloorPlanSvg } from './export'

describe('units & geometry helpers', () => {
  test('formatLength formats imperial feet and inches with rollover', () => {
    expect(formatLength(15, 'imperial')).toBe("15'")
    expect(formatLength(13.25, 'imperial')).toBe(`13' 3"`)
    expect(formatLength(5.583, 'imperial')).toBe(`5' 7"`)
    expect(formatLength(4.99, 'imperial')).toBe("5'")
  })

  test('formatLength formats metric meters', () => {
    expect(formatLength(10, 'metric')).toBe('3.05 m')
  })

  test('formatArea formats imperial and metric', () => {
    expect(formatArea(2532, 'imperial')).toBe('2,532 sq ft')
    expect(formatArea(100, 'metric')).toBe('9.3 m²')
  })

  test('snapValue and wallLength compute accurately', () => {
    expect(snapValue(3.4, 1, true)).toBe(3)
    expect(snapValue(3.4, 1, false)).toBe(3.4)
    expect(wallLength({ x1: 0, y1: 0, x2: 3, y2: 4 })).toBe(5)
  })

  test('snapEndpoint snaps to existing wall endpoint within threshold', () => {
    const walls = [
      {
        id: 'w1',
        x1: 10,
        y1: 20,
        x2: 20,
        y2: 20,
        kind: 'exterior-8' as const,
        thickness: 8 / 12,
        layerId: 'layer-structure',
      },
    ]
    const result = snapEndpoint(10.3, 19.7, walls, true, 1)
    expect(result).toEqual({ x: 10, y: 20, snappedToWall: true })
  })
})

describe('templates & reducer', () => {
  test('Ranch House template loads rooms, walls, openings, and fixtures', () => {
    const doc = createDocumentFromTemplate('ranch-4bed')
    const page = getActivePage(doc)
    expect(page.rooms.some((r) => r.name === 'Master Bedroom')).toBe(true)
    expect(page.rooms.some((r) => r.name === 'Kitchen')).toBe(true)
    expect(page.rooms.some((r) => r.name === 'Great Room' && r.dashed)).toBe(true)
    expect(page.rooms.some((r) => r.name === '2-Car Garage')).toBe(true)
    expect(page.walls.length).toBeGreaterThan(20)
    expect(page.openings.length).toBeGreaterThan(20)
    expect(page.fixtures.length).toBeGreaterThan(10)
    expect(computeTotalArea(page)).toBeGreaterThan(1500)
  })

  test('undo and redo restore mutations cleanly', () => {
    const doc = createDocumentFromTemplate('blank')
    let state: HistoryState = { past: [], present: doc, future: [], selection: null }

    state = floorplanReducer(state, {
      type: 'ADD_ROOM',
      room: {
        id: 'r1',
        name: 'Studio',
        x: 2,
        y: 2,
        width: 14,
        height: 12,
        fill: '#ffffff',
        showDimensions: true,
        layerId: 'layer-structure',
      },
    })
    expect(getActivePage(state.present).rooms).toHaveLength(1)

    state = floorplanReducer(state, { type: 'DUPLICATE_SELECTED' })
    expect(getActivePage(state.present).rooms).toHaveLength(2)

    state = floorplanReducer(state, { type: 'DELETE_SELECTED' })
    expect(getActivePage(state.present).rooms).toHaveLength(1)

    state = floorplanReducer(state, { type: 'UNDO' })
    expect(getActivePage(state.present).rooms).toHaveLength(2)

    state = floorplanReducer(state, { type: 'REDO' })
    expect(getActivePage(state.present).rooms).toHaveLength(1)
  })

  test('rotate and flip update selected fixture', () => {
    const doc = createDocumentFromTemplate('blank')
    let state: HistoryState = { past: [], present: doc, future: [], selection: null }
    state = floorplanReducer(state, {
      type: 'ADD_FIXTURE',
      fixture: {
        id: 'fx1',
        kind: 'sofa-3',
        label: 'Sofa',
        x: 4,
        y: 4,
        width: 7,
        height: 3,
        rotation: 0,
        flip: false,
        layerId: 'layer-fixtures',
      },
    })
    state = floorplanReducer(state, { type: 'ROTATE_SELECTED', deltaDeg: 90 })
    state = floorplanReducer(state, { type: 'FLIP_SELECTED' })
    const fx = getActivePage(state.present).fixtures[0]
    expect(fx.rotation).toBe(90)
    expect(fx.flip).toBe(true)
  })

  test('multi-page and layer actions manage state correctly', () => {
    const doc = createDocumentFromTemplate('blank')
    let state: HistoryState = { past: [], present: doc, future: [], selection: null }

    state = floorplanReducer(state, { type: 'ADD_PAGE', name: 'Upper Floor' })
    expect(state.present.pages).toHaveLength(2)
    expect(getActivePage(state.present).name).toBe('Upper Floor')

    state = floorplanReducer(state, { type: 'ADD_LAYER', name: 'Electrical' })
    expect(state.present.layers.some((l) => l.name === 'Electrical')).toBe(true)
    const elec = state.present.layers.find((l) => l.name === 'Electrical')!
    state = floorplanReducer(state, { type: 'TOGGLE_LAYER_VISIBILITY', layerId: elec.id })
    expect(state.present.layers.find((l) => l.id === elec.id)?.visible).toBe(false)
  })

  test('serializeFloorPlanSvg emits valid SVG with room names and JSON round-trips', () => {
    const doc = createDocumentFromTemplate('ranch-4bed')
    const svg = serializeFloorPlanSvg(doc)
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.includes('Master Bedroom')).toBe(true)
    expect(svg.includes('Kitchen')).toBe(true)
    expect(svg.endsWith('</svg>')).toBe(true)

    const parsed = parseImportedJson(JSON.stringify(doc))
    expect(parsed?.title).toBe(doc.title)
    expect(parseImportedJson('invalid json')).toBeNull()
  })
})

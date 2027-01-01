import type { FixtureKind, OpeningKind } from '../types/floorplan'

export type SymbolItem =
  | {
      id: string
      category: string
      itemType: 'room'
      label: string
      dashed: boolean
      keywords: string[]
      defaultWidth: number
      defaultHeight: number
    }
  | {
      id: string
      category: string
      itemType: 'opening'
      kind: OpeningKind
      label: string
      keywords: string[]
      defaultWidth: number
      defaultHeight: number
    }
  | {
      id: string
      category: string
      itemType: 'fixture'
      kind: FixtureKind
      label: string
      keywords: string[]
      defaultWidth: number
      defaultHeight: number
    }

export type SymbolCategory = {
  id: string
  label: string
}

export const SYMBOL_CATEGORIES: SymbolCategory[] = [
  { id: 'rooms', label: 'Room Outlines' },
  { id: 'doors-windows', label: 'Doors & Windows' },
  { id: 'kitchen', label: 'Countertops & Kitchen' },
  { id: 'bathrooms', label: 'Bathrooms' },
  { id: 'beds-living', label: 'Beds & Living' },
  { id: 'tables-utility', label: 'Tables & Utility' },
]

export const SYMBOLS: SymbolItem[] = [
  {
    id: 'room-rect',
    category: 'rooms',
    itemType: 'room',
    label: 'Room',
    dashed: false,
    keywords: ['outline', 'space', 'rectangle', 'bedroom', 'office'],
    defaultWidth: 12,
    defaultHeight: 10,
  },
  {
    id: 'room-zone',
    category: 'rooms',
    itemType: 'room',
    label: 'Open Zone',
    dashed: true,
    keywords: ['dashed', 'great room', 'concept', 'area'],
    defaultWidth: 12,
    defaultHeight: 14,
  },

  {
    id: 'door-single',
    category: 'doors-windows',
    itemType: 'opening',
    kind: 'door-single',
    label: 'Single Door',
    keywords: ['swing', 'hinged', 'entry'],
    defaultWidth: 3,
    defaultHeight: 3,
  },
  {
    id: 'door-double',
    category: 'doors-windows',
    itemType: 'opening',
    kind: 'door-double',
    label: 'Double Door',
    keywords: ['french', 'closet', 'swing', 'pair'],
    defaultWidth: 5,
    defaultHeight: 2.5,
  },
  {
    id: 'door-sliding',
    category: 'doors-windows',
    itemType: 'opening',
    kind: 'door-sliding',
    label: 'Sliding Door',
    keywords: ['patio', 'glass', 'deck'],
    defaultWidth: 6,
    defaultHeight: 1,
  },
  {
    id: 'door-garage',
    category: 'doors-windows',
    itemType: 'opening',
    kind: 'door-garage',
    label: 'Garage Door',
    keywords: ['2-car', 'overhead', 'roll-up'],
    defaultWidth: 16,
    defaultHeight: 1,
  },
  {
    id: 'window-standard',
    category: 'doors-windows',
    itemType: 'opening',
    kind: 'window',
    label: 'Window',
    keywords: ['glass', 'casement', 'opening'],
    defaultWidth: 4,
    defaultHeight: 1,
  },
  {
    id: 'window-bay',
    category: 'doors-windows',
    itemType: 'opening',
    kind: 'window-bay',
    label: 'Bay Window',
    keywords: ['bow', 'projection', 'glass'],
    defaultWidth: 6,
    defaultHeight: 1.5,
  },
  {
    id: 'opening-cased',
    category: 'doors-windows',
    itemType: 'opening',
    kind: 'opening-cased',
    label: 'Cased Opening',
    keywords: ['archway', 'pass-through', 'gap'],
    defaultWidth: 4,
    defaultHeight: 1,
  },

  {
    id: 'counter-l',
    category: 'kitchen',
    itemType: 'fixture',
    kind: 'counter-l',
    label: 'L-Counter',
    keywords: ['countertop', 'kitchen', 'cabinet'],
    defaultWidth: 8,
    defaultHeight: 6,
  },
  {
    id: 'counter-straight',
    category: 'kitchen',
    itemType: 'fixture',
    kind: 'counter-straight',
    label: 'Countertop',
    keywords: ['cabinet', 'kitchen', 'straight'],
    defaultWidth: 6,
    defaultHeight: 2,
  },
  {
    id: 'island',
    category: 'kitchen',
    itemType: 'fixture',
    kind: 'island',
    label: 'Kitchen Island',
    keywords: ['bar', 'prep', 'counter'],
    defaultWidth: 6,
    defaultHeight: 3,
  },
  {
    id: 'stove',
    category: 'kitchen',
    itemType: 'fixture',
    kind: 'stove',
    label: '4-Burner Stove',
    keywords: ['range', 'oven', 'cooktop', 'kitchen'],
    defaultWidth: 2.5,
    defaultHeight: 2.2,
  },
  {
    id: 'sink-double',
    category: 'kitchen',
    itemType: 'fixture',
    kind: 'sink-double',
    label: 'Double Sink',
    keywords: ['basin', 'kitchen', 'faucet'],
    defaultWidth: 2.8,
    defaultHeight: 1.8,
  },
  {
    id: 'fridge',
    category: 'kitchen',
    itemType: 'fixture',
    kind: 'fridge',
    label: 'Refrigerator',
    keywords: ['fridge', 'freezer', 'appliance'],
    defaultWidth: 3,
    defaultHeight: 2.5,
  },

  {
    id: 'bathtub',
    category: 'bathrooms',
    itemType: 'fixture',
    kind: 'bathtub',
    label: 'Bathtub',
    keywords: ['tub', 'bath', 'soaking'],
    defaultWidth: 5,
    defaultHeight: 2.6,
  },
  {
    id: 'shower',
    category: 'bathrooms',
    itemType: 'fixture',
    kind: 'shower',
    label: 'Shower',
    keywords: ['stall', 'walk-in', 'bath'],
    defaultWidth: 3.5,
    defaultHeight: 3.5,
  },
  {
    id: 'toilet',
    category: 'bathrooms',
    itemType: 'fixture',
    kind: 'toilet',
    label: 'Toilet',
    keywords: ['wc', 'commode', 'bath'],
    defaultWidth: 1.6,
    defaultHeight: 2.3,
  },
  {
    id: 'vanity-single',
    category: 'bathrooms',
    itemType: 'fixture',
    kind: 'vanity-single',
    label: 'Single Vanity',
    keywords: ['sink', 'washbasin', 'bath'],
    defaultWidth: 3.2,
    defaultHeight: 1.8,
  },
  {
    id: 'vanity-double',
    category: 'bathrooms',
    itemType: 'fixture',
    kind: 'vanity-double',
    label: 'Dual Vanity',
    keywords: ['double sink', 'master', 'bath'],
    defaultWidth: 6,
    defaultHeight: 1.9,
  },

  {
    id: 'bed-king',
    category: 'beds-living',
    itemType: 'fixture',
    kind: 'bed-king',
    label: 'King Bed',
    keywords: ['bedroom', 'master', 'sleep'],
    defaultWidth: 6.5,
    defaultHeight: 6.8,
  },
  {
    id: 'bed-queen',
    category: 'beds-living',
    itemType: 'fixture',
    kind: 'bed-queen',
    label: 'Queen Bed',
    keywords: ['bedroom', 'guest', 'sleep'],
    defaultWidth: 5.2,
    defaultHeight: 6.6,
  },
  {
    id: 'bed-twin',
    category: 'beds-living',
    itemType: 'fixture',
    kind: 'bed-twin',
    label: 'Twin Bed',
    keywords: ['bedroom', 'single', 'kids'],
    defaultWidth: 3.3,
    defaultHeight: 6.3,
  },
  {
    id: 'sofa-3',
    category: 'beds-living',
    itemType: 'fixture',
    kind: 'sofa-3',
    label: '3-Seat Sofa',
    keywords: ['couch', 'living', 'great room'],
    defaultWidth: 7.2,
    defaultHeight: 3,
  },
  {
    id: 'sofa-l',
    category: 'beds-living',
    itemType: 'fixture',
    kind: 'sofa-l',
    label: 'Sectional Sofa',
    keywords: ['couch', 'l-shape', 'living'],
    defaultWidth: 8,
    defaultHeight: 6.5,
  },
  {
    id: 'armchair',
    category: 'beds-living',
    itemType: 'fixture',
    kind: 'armchair',
    label: 'Armchair',
    keywords: ['chair', 'lounge', 'living'],
    defaultWidth: 2.8,
    defaultHeight: 2.8,
  },

  {
    id: 'table-dining',
    category: 'tables-utility',
    itemType: 'fixture',
    kind: 'table-dining',
    label: 'Dining Table',
    keywords: ['conference', '6-seat', 'chairs'],
    defaultWidth: 6.5,
    defaultHeight: 3.5,
  },
  {
    id: 'table-round',
    category: 'tables-utility',
    itemType: 'fixture',
    kind: 'table-round',
    label: 'Round Table',
    keywords: ['breakfast', 'nook', 'cafe'],
    defaultWidth: 4.5,
    defaultHeight: 4.5,
  },
  {
    id: 'desk',
    category: 'tables-utility',
    itemType: 'fixture',
    kind: 'desk',
    label: 'Office Desk',
    keywords: ['workstation', 'study', 'computer'],
    defaultWidth: 5,
    defaultHeight: 2.5,
  },
  {
    id: 'washer-dryer',
    category: 'tables-utility',
    itemType: 'fixture',
    kind: 'washer-dryer',
    label: 'Washer & Dryer',
    keywords: ['laundry', 'machines', 'utility'],
    defaultWidth: 5,
    defaultHeight: 2.6,
  },
]

export const OPENING_TYPE_OPTIONS: Array<{ value: OpeningKind; label: string }> = [
  { value: 'door-single', label: 'Single Swing Door' },
  { value: 'door-double', label: 'Double Swing Door' },
  { value: 'door-sliding', label: 'Sliding Door' },
  { value: 'door-garage', label: 'Garage Door' },
  { value: 'window', label: 'Standard Window' },
  { value: 'window-bay', label: 'Bay Window' },
  { value: 'opening-cased', label: 'Cased Opening' },
]

export const WALL_TYPE_OPTIONS: Array<{
  value: 'exterior-8' | 'exterior-6' | 'interior-4'
  label: string
}> = [
  { value: 'exterior-8', label: 'Exterior Wall (8")' },
  { value: 'exterior-6', label: 'Exterior Wall (6")' },
  { value: 'interior-4', label: 'Interior Wall (4")' },
]

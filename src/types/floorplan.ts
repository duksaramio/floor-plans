export const PIXELS_PER_FOOT = 24

export type UnitSystem = 'imperial' | 'metric'

export type ColorSchemeMode = 'system' | 'light' | 'dark'

export type ToolMode =
  | 'select'
  | 'wall'
  | 'room'
  | 'opening'
  | 'text'
  | 'measure'
  | 'pan'

export type WallKind = 'exterior-8' | 'exterior-6' | 'interior-4'

export type OpeningKind =
  | 'door-single'
  | 'door-double'
  | 'door-sliding'
  | 'door-garage'
  | 'window'
  | 'window-bay'
  | 'opening-cased'

export type FixtureKind =
  | 'counter-l'
  | 'counter-straight'
  | 'island'
  | 'stove'
  | 'sink-double'
  | 'fridge'
  | 'bathtub'
  | 'shower'
  | 'toilet'
  | 'vanity-single'
  | 'vanity-double'
  | 'bed-king'
  | 'bed-queen'
  | 'bed-twin'
  | 'sofa-3'
  | 'sofa-l'
  | 'armchair'
  | 'table-dining'
  | 'table-round'
  | 'desk'
  | 'washer-dryer'

export type Wall = {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  kind: WallKind
  thickness: number
  layerId: string
  locked?: boolean
}

export type Room = {
  id: string
  name: string
  x: number
  y: number
  width: number
  height: number
  fill: string
  dashed?: boolean
  showDimensions?: boolean
  excludeFromArea?: boolean
  layerId: string
  locked?: boolean
}

export type Opening = {
  id: string
  kind: OpeningKind
  x: number
  y: number
  width: number
  rotation: number
  flip?: boolean
  layerId: string
  locked?: boolean
}

export type Fixture = {
  id: string
  kind: FixtureKind
  label: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  flip?: boolean
  layerId: string
  locked?: boolean
}

export type TextNote = {
  id: string
  text: string
  x: number
  y: number
  fontSize: number
  bold?: boolean
  color: string
  layerId: string
  locked?: boolean
}

export type Measurement = {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  layerId: string
}

export type Layer = {
  id: string
  name: string
  visible: boolean
  locked: boolean
}

export type FloorPage = {
  id: string
  name: string
  walls: Wall[]
  rooms: Room[]
  openings: Opening[]
  fixtures: Fixture[]
  notes: TextNote[]
  measurements: Measurement[]
}

export type FloorPlanDocument = {
  id: string
  title: string
  units: UnitSystem
  gridStep: number
  showGrid: boolean
  showRulers: boolean
  snapToGrid: boolean
  showDimensions: boolean
  showAreaLabels: boolean
  activePageId: string
  activeLayerId: string
  layers: Layer[]
  pages: FloorPage[]
}

export type SelectionKind =
  | 'wall'
  | 'room'
  | 'opening'
  | 'fixture'
  | 'note'
  | 'measurement'

export type SelectionItem = {
  kind: SelectionKind
  id: string
}

export type SymbolDragPayload =
  | { itemType: 'room'; label: string; dashed: boolean; defaultWidth: number; defaultHeight: number }
  | { itemType: 'opening'; kind: OpeningKind; label: string; defaultWidth: number }
  | {
      itemType: 'fixture'
      kind: FixtureKind
      label: string
      defaultWidth: number
      defaultHeight: number
    }

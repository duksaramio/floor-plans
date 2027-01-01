import type {
  Fixture,
  FloorPlanDocument,
  Opening,
  Room,
  Wall,
  WallKind,
} from '../types/floorplan'
import { wallThicknessFt } from '../lib/units'

export type TemplateId =
  | 'ranch-4bed'
  | 'blank'
  | 'modern-apartment'
  | 'studio-office'

export type TemplateMeta = {
  id: TemplateId
  name: string
  subtitle: string
  badge: string
}

export const FLOOR_PLAN_TEMPLATES: TemplateMeta[] = [
  {
    id: 'ranch-4bed',
    name: '2,532 Sq Ft — 4 Bed, 4 Bath Ranch',
    subtitle: 'Single-story ranch plan with great room, master suite, and 2-car garage.',
    badge: '4 Bed · 4 Bath',
  },
  {
    id: 'blank',
    name: 'Blank Architectural Sheet',
    subtitle: 'Empty 1-foot drafting grid ready for custom walls, rooms, and fixtures.',
    badge: 'Starter',
  },
  {
    id: 'modern-apartment',
    name: 'Modern 1-Bed Apartment',
    subtitle: 'Furnished open-concept flat with kitchen island, sofa, queen bed, and bath.',
    badge: '1 Bed · 1 Bath',
  },
  {
    id: 'studio-office',
    name: 'Open Office Studio',
    subtitle: 'Collaborative workspace with conference room, desks, reception, and kitchenette.',
    badge: 'Commercial',
  },
]

const defaultLayers = () => [
  { id: 'layer-structure', name: 'Structure', visible: true, locked: false },
  { id: 'layer-fixtures', name: 'Fixtures', visible: true, locked: false },
  { id: 'layer-annotations', name: 'Annotations', visible: true, locked: false },
]

function w(id: string, x1: number, y1: number, x2: number, y2: number, kind: WallKind): Wall {
  return { id, x1, y1, x2, y2, kind, thickness: wallThicknessFt(kind), layerId: 'layer-structure' }
}

function r(
  id: string,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  opts?: { dashed?: boolean; fill?: string; excludeFromArea?: boolean; showDimensions?: boolean },
): Room {
  return {
    id,
    name,
    x,
    y,
    width,
    height,
    fill: opts?.fill ?? '#ffffff',
    dashed: opts?.dashed ?? false,
    excludeFromArea: opts?.excludeFromArea ?? false,
    showDimensions: opts?.showDimensions ?? true,
    layerId: 'layer-structure',
  }
}

function o(
  id: string,
  kind: Opening['kind'],
  x: number,
  y: number,
  width: number,
  rotation = 0,
  flip = false,
): Opening {
  return { id, kind, x, y, width, rotation, flip, layerId: 'layer-structure' }
}

function f(
  id: string,
  kind: Fixture['kind'],
  label: string,
  x: number,
  y: number,
  width: number,
  height: number,
  rotation = 0,
  flip = false,
): Fixture {
  return { id, kind, label, x, y, width, height, rotation, flip, layerId: 'layer-fixtures' }
}

function buildRanchPlan(): FloorPlanDocument {
  // Single-story layout matching SmartDraw reference: 2,532 sq ft living + 2-Car Garage
  const rooms: Room[] = [
    r('rm-bed2', 'Bedroom 2', 2, 2, 13.25, 14.42),
    r('rm-clo-top', 'Clo.', 15.25, 2, 3.25, 5.2, { showDimensions: false }),
    r('rm-kitchen', 'Kitchen', 18.5, 2, 11, 14),
    r('rm-nook', 'Nook / Dining', 29.5, 2, 11, 12.42),
    r('rm-hall-top', 'Entry Hall', 40.5, 2, 3.5, 14, { showDimensions: false, excludeFromArea: true }),

    r('rm-bath-ml', 'Bathroom', 2, 18.42, 7.5, 9.42),
    r('rm-clo-ml', 'Clo.', 9.5, 21.84, 3, 6, { showDimensions: false }),
    r('rm-pantry', 'Pantry', 15.25, 18.42, 4.25, 5.08),

    r('rm-bed3', 'Bedroom 3', 2, 27.84, 13.25, 15),
    r('rm-closet-mid', 'Closet', 15.25, 27.84, 8, 3.5, { showDimensions: false }),
    r('rm-bath-mid', 'Bathroom', 15.25, 31.34, 8, 7.5),
    r('rm-utility', 'Utility Closet', 15.25, 38.84, 8, 4, { showDimensions: false }),

    r('rm-great', 'Great Room', 25.5, 22, 12, 14, { dashed: true, fill: 'transparent' }),

    r('rm-garage', '2-Car Garage', 13, 42.84, 20, 25.83, {
      fill: '#f8fafc',
      excludeFromArea: true,
    }),
    r('rm-laundry', 'Laundry', 33, 42.84, 5.33, 14),
    r('rm-foyer', 'Foyer', 38.33, 42.84, 5.67, 14),
    r('rm-mud', 'Mud Room', 33, 56.84, 9, 9),

    r('rm-washroom', 'Washroom', 44, 6, 11, 5.58),
    r('rm-bath-topr', 'Bathroom', 55, 6, 6.67, 5.58),
    r('rm-master', 'Master Bedroom', 44, 11.58, 17.67, 18),
    r('rm-wic', 'Walk-In Closet', 46.67, 29.58, 7.5, 8, { showDimensions: false }),
    r('rm-master-bath', 'Master Bathroom', 54.17, 29.58, 7.5, 14.75),
    r('rm-bed4', 'Bedroom 4', 44, 37.58, 11.5, 13.83),
  ]

  const walls: Wall[] = [
    w('w-ext-n1', 2, 2, 44, 2, 'exterior-8'),
    w('w-ext-n2', 44, 2, 44, 6, 'exterior-8'),
    w('w-ext-n3', 44, 6, 61.67, 6, 'exterior-8'),
    w('w-ext-e1', 61.67, 6, 61.67, 44.33, 'exterior-8'),
    w('w-ext-e2', 61.67, 44.33, 55.5, 44.33, 'exterior-8'),
    w('w-ext-e3', 55.5, 44.33, 55.5, 51.41, 'exterior-8'),
    w('w-ext-s1', 55.5, 51.41, 44, 51.41, 'exterior-8'),
    w('w-ext-s2', 44, 51.41, 44, 56.84, 'exterior-8'),
    w('w-ext-s3', 44, 56.84, 42, 56.84, 'exterior-8'),
    w('w-ext-s4', 42, 56.84, 42, 65.84, 'exterior-8'),
    w('w-ext-s5', 42, 65.84, 33, 65.84, 'exterior-8'),
    w('w-ext-s6', 33, 65.84, 33, 68.67, 'exterior-8'),
    w('w-ext-gar-s', 33, 68.67, 13, 68.67, 'exterior-8'),
    w('w-ext-gar-w', 13, 68.67, 13, 42.84, 'exterior-8'),
    w('w-ext-s7', 13, 42.84, 2, 42.84, 'exterior-8'),
    w('w-ext-w1', 2, 42.84, 2, 2, 'exterior-8'),

    w('w-int-bed2-e', 15.25, 2, 15.25, 16.42, 'interior-4'),
    w('w-int-bed2-s', 2, 16.42, 15.25, 16.42, 'interior-4'),
    w('w-int-clo-top-e', 18.5, 2, 18.5, 7.2, 'interior-4'),
    w('w-int-clo-top-s', 15.25, 7.2, 18.5, 7.2, 'interior-4'),
    w('w-int-kit-e', 29.5, 2, 29.5, 16, 'interior-4'),
    w('w-int-nook-e', 40.5, 2, 40.5, 14.42, 'interior-4'),

    w('w-int-bathml-n', 2, 18.42, 9.5, 18.42, 'interior-4'),
    w('w-int-bathml-e', 9.5, 18.42, 9.5, 27.84, 'interior-4'),
    w('w-int-cloml-n', 9.5, 21.84, 12.5, 21.84, 'interior-4'),
    w('w-int-cloml-e', 12.5, 21.84, 12.5, 27.84, 'interior-4'),

    w('w-int-pantry-w', 15.25, 18.42, 15.25, 23.5, 'interior-4'),
    w('w-int-pantry-n', 15.25, 18.42, 19.5, 18.42, 'interior-4'),
    w('w-int-pantry-e', 19.5, 18.42, 19.5, 23.5, 'interior-4'),
    w('w-int-pantry-s', 15.25, 23.5, 23.25, 23.5, 'interior-4'),

    w('w-int-bed3-n', 2, 27.84, 23.25, 27.84, 'interior-4'),
    w('w-int-bed3-e', 15.25, 27.84, 15.25, 42.84, 'interior-4'),
    w('w-int-closetmid-s', 15.25, 31.34, 23.25, 31.34, 'interior-4'),
    w('w-int-bathmid-e', 23.25, 27.84, 23.25, 42.84, 'interior-4'),
    w('w-int-util-n', 15.25, 38.84, 23.25, 38.84, 'interior-4'),

    w('w-int-gar-n', 13, 42.84, 44, 42.84, 'exterior-6'),
    w('w-int-gar-e', 33, 42.84, 33, 65.84, 'exterior-6'),
    w('w-int-laundry-e', 38.33, 42.84, 38.33, 56.84, 'interior-4'),
    w('w-int-foyer-s', 33, 56.84, 42, 56.84, 'interior-4'),
    w('w-int-foyer-e', 44, 42.84, 44, 51.41, 'interior-4'),

    w('w-int-wash-s', 44, 11.58, 61.67, 11.58, 'interior-4'),
    w('w-int-wash-e', 55, 6, 55, 11.58, 'interior-4'),
    w('w-int-master-w', 44, 11.58, 44, 37.58, 'interior-4'),
    w('w-int-master-s', 44, 29.58, 61.67, 29.58, 'interior-4'),
    w('w-int-wic-w', 46.67, 29.58, 46.67, 37.58, 'interior-4'),
    w('w-int-wic-e', 54.17, 29.58, 54.17, 44.33, 'interior-4'),
    w('w-int-bed4-n', 44, 37.58, 54.17, 37.58, 'interior-4'),
  ]

  const openings: Opening[] = [
    o('op-gar-door', 'door-garage', 23, 68.67, 16, 0),
    o('op-mud-ext', 'door-single', 37.5, 65.84, 3, 0, true),
    o('op-mud-foyer', 'door-single', 37.5, 56.84, 3, 0),
    o('op-mud-gar', 'door-single', 33, 61.2, 3, 90),
    o('op-laundry-n', 'door-single', 35.6, 42.84, 2.8, 0),
    o('op-foyer-n', 'opening-cased', 41.2, 42.84, 4.2, 0),
    o('op-foyer-s', 'door-single', 40.5, 56.84, 3.2, 0, true),
    o('op-util-d', 'door-double', 19.25, 42.84, 4, 0, true),
    o('op-bathmid-d', 'door-single', 23.25, 34.8, 2.6, 90, true),
    o('op-bed3-d', 'door-single', 13, 27.84, 3, 0),
    o('op-bed2-d', 'door-single', 12, 16.42, 3, 0, true),
    o('op-bathml-d', 'door-single', 9.5, 20, 2.6, 90, true),
    o('op-pantry-d', 'door-single', 17.5, 23.5, 2.5, 0, true),
    o('op-master-d', 'door-single', 44, 24.5, 3, 90),
    o('op-master-bath-d', 'door-single', 54.17, 33, 2.8, 90),
    o('op-wic-d', 'door-single', 50.2, 29.58, 2.8, 0, true),
    o('op-bed4-d', 'door-single', 44, 40.5, 3, 90),
    o('op-wash-d', 'door-single', 44, 8.8, 2.8, 90),
    o('op-bathtopr-d', 'door-single', 55, 8.8, 2.5, 90),
    o('op-kit-pass', 'opening-cased', 24, 16, 4.5, 0),

    o('op-win-b2-n', 'window', 8.5, 2, 5, 0),
    o('op-win-b2-w', 'window', 2, 9.2, 4.5, 90),
    o('op-win-kit-n', 'window', 24, 2, 4, 0),
    o('op-win-nook-n', 'window', 35, 2, 5, 0),
    o('op-win-bathml-w', 'window', 2, 23, 3, 90),
    o('op-win-b3-w', 'window', 2, 35.5, 5, 90),
    o('op-win-b3-s', 'window', 7.5, 42.84, 4.5, 0),
    o('op-win-wash-n', 'window', 49.5, 6, 3.5, 0),
    o('op-win-mstr-e1', 'window', 61.67, 17, 4.5, 90),
    o('op-win-mstr-e2', 'window', 61.67, 24.5, 4.5, 90),
    o('op-win-mbath-e', 'window', 61.67, 36.5, 3.5, 90),
    o('op-win-b4-s', 'window', 49.8, 51.41, 4.5, 0),
    o('op-win-gar-w', 'window', 13, 55.5, 4, 90),
  ]

  const fixtures: Fixture[] = [
    f('fx-kit-counter', 'counter-l', 'Kitchen Counter', 18.7, 2.2, 9.2, 7.5, 0),
    f('fx-kit-stove', 'stove', 'Range', 18.7, 6.2, 2.4, 2.2, 90),
    f('fx-kit-sink', 'sink-double', 'Sink', 22.8, 2.3, 2.8, 1.8, 0),
    f('fx-kit-fridge', 'fridge', 'Fridge', 26.2, 2.3, 3, 2.5, 0),

    f('fx-bathml-vanity', 'vanity-single', 'Vanity', 2.4, 18.7, 3.6, 1.8, 0),
    f('fx-bathml-toilet', 'toilet', 'Toilet', 7.1, 18.8, 1.6, 2.2, 0),
    f('fx-bathml-tub', 'bathtub', 'Bathtub', 2.4, 24.9, 5, 2.6, 0),

    f('fx-bathmid-tub', 'bathtub', 'Bathtub', 15.6, 35.9, 5, 2.6, 0),
    f('fx-bathmid-toilet', 'toilet', 'Toilet', 21.1, 31.8, 1.6, 2.2, 0),
    f('fx-bathmid-vanity', 'vanity-single', 'Vanity', 20.5, 35.4, 3.2, 1.8, 270),

    f('fx-wash-vanity', 'vanity-double', 'Dual Vanity', 46.8, 9.4, 6, 1.9, 180),
    f('fx-bathtopr-toilet', 'toilet', 'Toilet', 55.8, 9.1, 1.6, 2.2, 180),
    f('fx-bathtopr-tub', 'bathtub', 'Bathtub', 57.5, 7.55, 4.9, 2.6, 90),

    f('fx-mbath-vanity', 'vanity-double', 'Dual Vanity', 57.3, 33.4, 6, 2, 270),
    f('fx-mbath-toilet', 'toilet', 'Toilet', 59.1, 38.6, 1.6, 2.2, 270),
    f('fx-mbath-tub', 'bathtub', 'Bathtub', 55.2, 41.3, 5.6, 2.6, 0),

    f('fx-laundry-wd', 'washer-dryer', 'Washer & Dryer', 33.4, 48.2, 4.6, 2.5, 0),
  ]

  return {
    id: 'doc-ranch-4bed',
    title: '2,532 Sq Ft — 4 Bed, 4 Bath Ranch Plan',
    units: 'imperial',
    gridStep: 1,
    showGrid: true,
    showRulers: true,
    snapToGrid: true,
    showDimensions: true,
    showAreaLabels: true,
    activePageId: 'page-1',
    activeLayerId: 'layer-structure',
    layers: defaultLayers(),
    pages: [
      {
        id: 'page-1',
        name: 'Page 1',
        walls,
        rooms,
        openings,
        fixtures,
        notes: [
          {
            id: 'note-title',
            text: '2532 Sq Ft · 4 Bed 4 Bath Ranch-Style House Plan',
            x: 2,
            y: 0.4,
            fontSize: 16,
            bold: true,
            color: '#0f172a',
            layerId: 'layer-annotations',
          },
        ],
        measurements: [],
      },
    ],
  }
}

function buildBlankPlan(): FloorPlanDocument {
  return {
    id: 'doc-blank',
    title: 'Untitled Floor Plan',
    units: 'imperial',
    gridStep: 1,
    showGrid: true,
    showRulers: true,
    snapToGrid: true,
    showDimensions: true,
    showAreaLabels: true,
    activePageId: 'page-1',
    activeLayerId: 'layer-structure',
    layers: defaultLayers(),
    pages: [
      {
        id: 'page-1',
        name: 'Page 1',
        walls: [],
        rooms: [],
        openings: [],
        fixtures: [],
        notes: [],
        measurements: [],
      },
    ],
  }
}

function buildModernApartment(): FloorPlanDocument {
  const rooms: Room[] = [
    r('apt-living', 'Living Room', 2, 2, 18, 16),
    r('apt-kitchen', 'Kitchen', 20, 2, 12, 12),
    r('apt-bed', 'Bedroom', 2, 18, 15, 13),
    r('apt-wic', 'Walk-In Closet', 17, 18, 7, 13),
    r('apt-bath', 'Bathroom', 24, 18, 8, 13),
    r('apt-hall', 'Entry', 20, 14, 12, 4, { showDimensions: false }),
  ]

  const walls: Wall[] = [
    w('apt-w-n', 2, 2, 32, 2, 'exterior-8'),
    w('apt-w-e', 32, 2, 32, 31, 'exterior-8'),
    w('apt-w-s', 32, 31, 2, 31, 'exterior-8'),
    w('apt-w-w', 2, 31, 2, 2, 'exterior-8'),
    w('apt-w-1', 20, 2, 20, 14, 'interior-4'),
    w('apt-w-2', 2, 18, 32, 18, 'interior-4'),
    w('apt-w-3', 17, 18, 17, 31, 'interior-4'),
    w('apt-w-4', 24, 18, 24, 31, 'interior-4'),
  ]

  const openings: Opening[] = [
    o('apt-op-entry', 'door-single', 26, 2, 3, 0, true),
    o('apt-op-win1', 'window', 8, 2, 6, 0),
    o('apt-op-win2', 'window', 15, 2, 4, 0),
    o('apt-op-slide', 'door-sliding', 2, 10, 6, 90),
    o('apt-op-win3', 'window', 9, 31, 5, 0),
    o('apt-op-bed-d', 'door-single', 14.5, 18, 3, 0, true),
    o('apt-op-wic-d', 'door-double', 20.5, 18, 4, 0, true),
    o('apt-op-bath-d', 'door-single', 27.5, 18, 2.8, 0, true),
  ]

  const fixtures: Fixture[] = [
    f('apt-sofa', 'sofa-3', 'Sofa', 4.5, 6.5, 7.2, 3, 0),
    f('apt-chair', 'armchair', 'Armchair', 13, 7, 2.8, 2.8, 90),
    f('apt-dining', 'table-round', 'Dining Table', 12, 12, 4.5, 4.5, 0),
    f('apt-counter', 'counter-l', 'Counter', 24.4, 3.1, 8.2, 6, 90),
    f('apt-island', 'island', 'Island', 22.5, 9.2, 6, 3, 0),
    f('apt-bed-q', 'bed-queen', 'Queen Bed', 5.5, 23.2, 5.2, 6.6, 180),
    f('apt-tub', 'bathtub', 'Bathtub', 26.5, 28, 5, 2.6, 0),
    f('apt-toilet', 'toilet', 'Toilet', 29.8, 24.4, 1.6, 2.2, 270),
    f('apt-vanity', 'vanity-single', 'Vanity', 29.8, 19.6, 1.8, 3.2, 270),
  ]

  return {
    id: 'doc-modern-apt',
    title: 'Modern 1-Bed Apartment',
    units: 'imperial',
    gridStep: 1,
    showGrid: true,
    showRulers: true,
    snapToGrid: true,
    showDimensions: true,
    showAreaLabels: true,
    activePageId: 'page-1',
    activeLayerId: 'layer-structure',
    layers: defaultLayers(),
    pages: [
      {
        id: 'page-1',
        name: 'Level 1',
        walls,
        rooms,
        openings,
        fixtures,
        notes: [],
        measurements: [],
      },
    ],
  }
}

function buildStudioOffice(): FloorPlanDocument {
  const rooms: Room[] = [
    r('off-open', 'Open Workspace', 2, 2, 24, 18),
    r('off-conf', 'Conference Room', 26, 2, 14, 12),
    r('off-rec', 'Reception', 2, 20, 14, 10),
    r('off-kitch', 'Kitchenette', 16, 20, 12, 10),
    r('off-rest', 'Restroom', 28, 20, 12, 10),
  ]

  const walls: Wall[] = [
    w('off-w-n', 2, 2, 40, 2, 'exterior-8'),
    w('off-w-e', 40, 2, 40, 30, 'exterior-8'),
    w('off-w-s', 40, 30, 2, 30, 'exterior-8'),
    w('off-w-w', 2, 30, 2, 2, 'exterior-8'),
    w('off-w-1', 26, 2, 26, 14, 'interior-4'),
    w('off-w-2', 26, 14, 40, 14, 'interior-4'),
    w('off-w-3', 2, 20, 40, 20, 'interior-4'),
    w('off-w-4', 16, 20, 16, 30, 'interior-4'),
    w('off-w-5', 28, 20, 28, 30, 'interior-4'),
  ]

  const openings: Opening[] = [
    o('off-op-entry', 'door-double', 9, 30, 6, 0),
    o('off-op-conf', 'door-double', 33, 14, 5, 0),
    o('off-op-rec', 'opening-cased', 9, 20, 6, 0),
    o('off-op-kitch', 'opening-cased', 22, 20, 5, 0),
    o('off-op-rest', 'door-single', 33, 20, 3, 0, true),
    o('off-op-w1', 'window', 8, 2, 7, 0),
    o('off-op-w2', 'window', 19, 2, 7, 0),
    o('off-op-w3', 'window', 33, 2, 6, 0),
    o('off-op-w4', 'window', 40, 25, 4, 90),
  ]

  const fixtures: Fixture[] = [
    f('off-desk1', 'desk', 'Desk 1', 5, 5, 5, 2.5, 0),
    f('off-desk2', 'desk', 'Desk 2', 13, 5, 5, 2.5, 0),
    f('off-desk3', 'desk', 'Desk 3', 5, 11, 5, 2.5, 0),
    f('off-desk4', 'desk', 'Desk 4', 13, 11, 5, 2.5, 0),
    f('off-conf-tbl', 'table-dining', 'Conference Table', 29.2, 6, 7.5, 3.8, 0),
    f('off-rec-sofa', 'sofa-3', 'Waiting Sofa', 4, 24, 6.5, 2.8, 90),
    f('off-kitch-ctr', 'counter-straight', 'Counter', 18, 27.5, 8, 2.2, 0),
    f('off-kitch-sink', 'sink-double', 'Sink', 20.5, 27.6, 2.8, 1.8, 0),
    f('off-kitch-fr', 'fridge', 'Fridge', 24.5, 20.4, 3, 2.4, 0),
    f('off-wc-toilet', 'toilet', 'Toilet', 37.5, 27.2, 1.6, 2.2, 0),
    f('off-wc-vanity', 'vanity-single', 'Sink', 31, 27.8, 3.4, 1.8, 0),
  ]

  return {
    id: 'doc-studio-office',
    title: 'Open Office Studio',
    units: 'imperial',
    gridStep: 1,
    showGrid: true,
    showRulers: true,
    snapToGrid: true,
    showDimensions: true,
    showAreaLabels: true,
    activePageId: 'page-1',
    activeLayerId: 'layer-structure',
    layers: defaultLayers(),
    pages: [
      {
        id: 'page-1',
        name: 'Suite 100',
        walls,
        rooms,
        openings,
        fixtures,
        notes: [],
        measurements: [],
      },
    ],
  }
}

export function createDocumentFromTemplate(templateId: TemplateId): FloorPlanDocument {
  switch (templateId) {
    case 'ranch-4bed':
      return buildRanchPlan()
    case 'blank':
      return buildBlankPlan()
    case 'modern-apartment':
      return buildModernApartment()
    case 'studio-office':
      return buildStudioOffice()
  }
}

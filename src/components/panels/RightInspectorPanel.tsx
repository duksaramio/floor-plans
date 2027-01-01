import { useEffect, useRef } from 'react'
import { Button } from '@ui-sdk/react/button'
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatchItem,
  ColorPickerSwatches,
} from '@ui-sdk/react/color-picker'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@ui-sdk/react/number-input'
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover'
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@ui-sdk/react/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import { Switch, SwitchThumb } from '@ui-sdk/react/switch'
import {
  CheckIcon,
  CopyIcon,
  FlipHorizontal2Icon,
  RotateCwIcon,
  Trash2Icon,
} from 'lucide-react'
import type {
  FloorPlanDocument,
  OpeningKind,
  SelectionItem,
  WallKind,
} from '../../types/floorplan'
import type { FloorPlanAction } from '../../state/floorplan-reducer'
import { getActivePage } from '../../state/floorplan-reducer'
import {
  computeTotalArea,
  formatArea,
  formatLength,
  wallLength,
  wallThicknessFt,
} from '../../lib/units'
import { OPENING_TYPE_OPTIONS, WALL_TYPE_OPTIONS } from '../../data/symbols'

type RightInspectorPanelProps = {
  doc: FloorPlanDocument
  selection: SelectionItem | null
  labelInputRef?: React.RefObject<HTMLInputElement | null>
  onDispatch: (action: FloorPlanAction) => void
  onFocusRoom: (roomId: string) => void
}

const ROOM_COLOR_PRESETS = [
  '#ffffff',
  '#f8fafc',
  '#eff6ff',
  '#f0fdf4',
  '#fefce8',
  '#fef2f2',
  '#f5f3ff',
  '#f1f5f9',
]

function CompactNumberField({
  label,
  value,
  min,
  max,
  step = 0.5,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (next: number) => void
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <NumberInput
        value={Math.round(value * 100) / 100}
        min={min}
        max={max}
        step={step}
        onValueChange={(next) => {
          if (next !== null) onChange(next)
        }}
      >
        <NumberInputGroup className="compact-num-group">
          <NumberInputDecrement aria-label={`Decrease ${label}`} />
          <NumberInputControl />
          <NumberInputIncrement aria-label={`Increase ${label}`} />
        </NumberInputGroup>
      </NumberInput>
    </Field>
  )
}

export function RightInspectorPanel({
  doc,
  selection,
  labelInputRef,
  onDispatch,
  onFocusRoom,
}: RightInspectorPanelProps) {
  const page = getActivePage(doc)
  const totalArea = computeTotalArea(page)
  const viewportRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (selection) {
      viewportRef.current?.scrollTo?.({ top: 0 })
    }
  }, [selection])

  const selectedWall =
    selection?.kind === 'wall' ? page.walls.find((w) => w.id === selection.id) : null
  const selectedRoom =
    selection?.kind === 'room' ? page.rooms.find((r) => r.id === selection.id) : null
  const selectedOpening =
    selection?.kind === 'opening' ? page.openings.find((o) => o.id === selection.id) : null
  const selectedFixture =
    selection?.kind === 'fixture' ? page.fixtures.find((f) => f.id === selection.id) : null
  const selectedNote =
    selection?.kind === 'note' ? page.notes.find((n) => n.id === selection.id) : null
  const selectedMeasurement =
    selection?.kind === 'measurement'
      ? page.measurements.find((m) => m.id === selection.id)
      : null

  const hasTransform = Boolean(selectedOpening || selectedFixture)

  return (
    <aside className="side-panel right-panel">
      <ScrollArea className="panel-scroll">
        <ScrollAreaViewport ref={viewportRef} role="region" aria-label="Properties inspector">
          <ScrollAreaContent className="panel-content">
            <section className="panel-section">
              <div className="inspector-header">
                <h2 className="panel-heading">
                  {selectedRoom
                    ? 'Room'
                    : selectedWall
                      ? 'Wall'
                      : selectedOpening
                        ? 'Opening'
                        : selectedFixture
                          ? 'Fixture'
                          : selectedNote
                            ? 'Text Note'
                            : selectedMeasurement
                              ? 'Measurement'
                              : 'Plan Summary'}
                </h2>
                {selection && (
                  <Button
                    aria-label="Deselect element"
                    className="mini-btn"
                    onClick={() => onDispatch({ type: 'SELECT', selection: null })}
                  >
                    Done
                  </Button>
                )}
              </div>

              {selection && (
                <div className="inspector-quick-actions">
                  {hasTransform && (
                    <>
                      <Button
                        aria-label="Rotate selection 90 degrees"
                        onClick={() => onDispatch({ type: 'ROTATE_SELECTED', deltaDeg: 90 })}
                        title="Rotate 90°"
                      >
                        <RotateCwIcon aria-hidden="true" />
                      </Button>
                      <Button
                        aria-label="Flip selection"
                        onClick={() => onDispatch({ type: 'FLIP_SELECTED' })}
                        title="Flip"
                      >
                        <FlipHorizontal2Icon aria-hidden="true" />
                      </Button>
                    </>
                  )}
                  <Button
                    aria-label="Duplicate selection"
                    onClick={() => onDispatch({ type: 'DUPLICATE_SELECTED' })}
                    title="Duplicate"
                  >
                    <CopyIcon aria-hidden="true" />
                  </Button>
                  <Button
                    aria-label="Delete selection"
                    data-variant="destructive"
                    onClick={() => onDispatch({ type: 'DELETE_SELECTED' })}
                    title="Delete"
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </div>
              )}

              {selectedRoom && (
                <div className="inspector-form">
                  <Field>
                    <FieldLabel>Room name</FieldLabel>
                    <Input
                      ref={labelInputRef}
                      value={selectedRoom.name}
                      onValueChange={(value) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { name: value },
                        })
                      }
                    />
                  </Field>
                  <div className="stat-banner">
                    <span className="stat-banner-label">Room area</span>
                    <strong className="stat-banner-value">
                      {formatArea(selectedRoom.width * selectedRoom.height, doc.units)}
                    </strong>
                  </div>
                  <div className="field-pair">
                    <CompactNumberField
                      label="Room width (ft)"
                      value={selectedRoom.width}
                      min={2}
                      max={120}
                      onChange={(width) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { width },
                          recordHistory: true,
                        })
                      }
                    />
                    <CompactNumberField
                      label="Room depth (ft)"
                      value={selectedRoom.height}
                      min={2}
                      max={120}
                      onChange={(height) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { height },
                          recordHistory: true,
                        })
                      }
                    />
                  </div>
                  <div className="field-pair">
                    <CompactNumberField
                      label="Room X (ft)"
                      value={selectedRoom.x}
                      onChange={(x) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { x },
                          recordHistory: true,
                        })
                      }
                    />
                    <CompactNumberField
                      label="Room Y (ft)"
                      value={selectedRoom.y}
                      onChange={(y) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { y },
                          recordHistory: true,
                        })
                      }
                    />
                  </div>
                  <Field className="field-inline">
                    <FieldLabel>Room fill color</FieldLabel>
                    <ColorPicker
                      aria-label="Room fill color"
                      space="srgb"
                      format="hex"
                      value={
                        selectedRoom.fill === 'transparent' ? '#ffffff' : selectedRoom.fill
                      }
                      onValueChange={(next) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { fill: next },
                        })
                      }
                    >
                      <Popover>
                        <PopoverTrigger aria-label="Choose room fill color" className="swatch-btn">
                          <ColorPickerSwatch />
                        </PopoverTrigger>
                        <PopoverContent className="color-popover">
                          <ColorPickerArea>
                            <ColorPickerAreaThumb />
                          </ColorPickerArea>
                          <ColorPickerSlider channel="hue">
                            <ColorPickerSliderThumb />
                          </ColorPickerSlider>
                          <ColorPickerSwatches aria-label="Room color presets">
                            {ROOM_COLOR_PRESETS.map((hex) => (
                              <ColorPickerSwatchItem key={hex} value={hex} />
                            ))}
                          </ColorPickerSwatches>
                          <ColorPickerInput aria-label="Room fill hex" />
                        </PopoverContent>
                      </Popover>
                    </ColorPicker>
                  </Field>
                  <Field className="field-inline">
                    <FieldLabel>Dashed open zone</FieldLabel>
                    <Switch
                      checked={Boolean(selectedRoom.dashed)}
                      onCheckedChange={(checked) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: {
                            dashed: checked,
                            fill: checked ? 'transparent' : '#ffffff',
                          },
                          recordHistory: true,
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                  <Field className="field-inline">
                    <FieldLabel>Show room dimensions</FieldLabel>
                    <Switch
                      checked={selectedRoom.showDimensions !== false}
                      onCheckedChange={(checked) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { showDimensions: checked },
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                  <Field className="field-inline">
                    <FieldLabel>Lock room</FieldLabel>
                    <Switch
                      checked={Boolean(selectedRoom.locked)}
                      onCheckedChange={(checked) =>
                        onDispatch({
                          type: 'UPDATE_ROOM',
                          id: selectedRoom.id,
                          patch: { locked: checked },
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                </div>
              )}

              {selectedWall && (
                <div className="inspector-form">
                  <div className="stat-banner">
                    <span className="stat-banner-label">Wall length</span>
                    <strong className="stat-banner-value">
                      {formatLength(wallLength(selectedWall), doc.units)}
                    </strong>
                  </div>
                  <Field>
                    <FieldLabel>Wall category</FieldLabel>
                    <Select
                      items={WALL_TYPE_OPTIONS}
                      value={selectedWall.kind}
                      onValueChange={(next) => {
                        if (!next) return
                        const kind = next as WallKind
                        onDispatch({
                          type: 'UPDATE_WALL',
                          id: selectedWall.id,
                          patch: { kind, thickness: wallThicknessFt(kind) },
                          recordHistory: true,
                        })
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WALL_TYPE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                            <SelectItemIndicator>
                              <CheckIcon aria-hidden="true" />
                            </SelectItemIndicator>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <CompactNumberField
                    label="Wall thickness (in)"
                    value={selectedWall.thickness * 12}
                    min={2}
                    max={24}
                    step={1}
                    onChange={(inches) =>
                      onDispatch({
                        type: 'UPDATE_WALL',
                        id: selectedWall.id,
                        patch: { thickness: inches / 12 },
                        recordHistory: true,
                      })
                    }
                  />
                  <div className="field-pair">
                    <CompactNumberField
                      label="Start X (ft)"
                      value={selectedWall.x1}
                      onChange={(x1) =>
                        onDispatch({
                          type: 'UPDATE_WALL',
                          id: selectedWall.id,
                          patch: { x1 },
                          recordHistory: true,
                        })
                      }
                    />
                    <CompactNumberField
                      label="Start Y (ft)"
                      value={selectedWall.y1}
                      onChange={(y1) =>
                        onDispatch({
                          type: 'UPDATE_WALL',
                          id: selectedWall.id,
                          patch: { y1 },
                          recordHistory: true,
                        })
                      }
                    />
                  </div>
                  <div className="field-pair">
                    <CompactNumberField
                      label="End X (ft)"
                      value={selectedWall.x2}
                      onChange={(x2) =>
                        onDispatch({
                          type: 'UPDATE_WALL',
                          id: selectedWall.id,
                          patch: { x2 },
                          recordHistory: true,
                        })
                      }
                    />
                    <CompactNumberField
                      label="End Y (ft)"
                      value={selectedWall.y2}
                      onChange={(y2) =>
                        onDispatch({
                          type: 'UPDATE_WALL',
                          id: selectedWall.id,
                          patch: { y2 },
                          recordHistory: true,
                        })
                      }
                    />
                  </div>
                  <Field className="field-inline">
                    <FieldLabel>Lock wall</FieldLabel>
                    <Switch
                      checked={Boolean(selectedWall.locked)}
                      onCheckedChange={(checked) =>
                        onDispatch({
                          type: 'UPDATE_WALL',
                          id: selectedWall.id,
                          patch: { locked: checked },
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                </div>
              )}

              {selectedOpening && (
                <div className="inspector-form">
                  <Field>
                    <FieldLabel>Opening type</FieldLabel>
                    <Select
                      items={OPENING_TYPE_OPTIONS}
                      value={selectedOpening.kind}
                      onValueChange={(next) => {
                        if (!next) return
                        onDispatch({
                          type: 'UPDATE_OPENING',
                          id: selectedOpening.id,
                          patch: { kind: next as OpeningKind },
                          recordHistory: true,
                        })
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {OPENING_TYPE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                            <SelectItemIndicator>
                              <CheckIcon aria-hidden="true" />
                            </SelectItemIndicator>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <div className="field-pair">
                    <CompactNumberField
                      label="Opening width (ft)"
                      value={selectedOpening.width}
                      min={1.5}
                      max={24}
                      step={0.5}
                      onChange={(width) =>
                        onDispatch({
                          type: 'UPDATE_OPENING',
                          id: selectedOpening.id,
                          patch: { width },
                          recordHistory: true,
                        })
                      }
                    />
                    <CompactNumberField
                      label="Opening angle (°)"
                      value={selectedOpening.rotation}
                      min={0}
                      max={359}
                      step={15}
                      onChange={(rotation) =>
                        onDispatch({
                          type: 'UPDATE_OPENING',
                          id: selectedOpening.id,
                          patch: { rotation: (rotation + 360) % 360 },
                          recordHistory: true,
                        })
                      }
                    />
                  </div>
                  <Field className="field-inline">
                    <FieldLabel>Flip swing direction</FieldLabel>
                    <Switch
                      checked={Boolean(selectedOpening.flip)}
                      onCheckedChange={(checked) =>
                        onDispatch({
                          type: 'UPDATE_OPENING',
                          id: selectedOpening.id,
                          patch: { flip: checked },
                          recordHistory: true,
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                  <Field className="field-inline">
                    <FieldLabel>Lock opening</FieldLabel>
                    <Switch
                      checked={Boolean(selectedOpening.locked)}
                      onCheckedChange={(checked) =>
                        onDispatch({
                          type: 'UPDATE_OPENING',
                          id: selectedOpening.id,
                          patch: { locked: checked },
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                </div>
              )}

              {selectedFixture && (
                <div className="inspector-form">
                  <Field>
                    <FieldLabel>Fixture label</FieldLabel>
                    <Input
                      value={selectedFixture.label}
                      onValueChange={(value) =>
                        onDispatch({
                          type: 'UPDATE_FIXTURE',
                          id: selectedFixture.id,
                          patch: { label: value },
                        })
                      }
                    />
                  </Field>
                  <div className="field-pair">
                    <CompactNumberField
                      label="Fixture width (ft)"
                      value={selectedFixture.width}
                      min={1}
                      max={24}
                      step={0.25}
                      onChange={(width) =>
                        onDispatch({
                          type: 'UPDATE_FIXTURE',
                          id: selectedFixture.id,
                          patch: { width },
                          recordHistory: true,
                        })
                      }
                    />
                    <CompactNumberField
                      label="Fixture depth (ft)"
                      value={selectedFixture.height}
                      min={1}
                      max={24}
                      step={0.25}
                      onChange={(height) =>
                        onDispatch({
                          type: 'UPDATE_FIXTURE',
                          id: selectedFixture.id,
                          patch: { height },
                          recordHistory: true,
                        })
                      }
                    />
                  </div>
                  <CompactNumberField
                    label="Fixture angle (°)"
                    value={selectedFixture.rotation}
                    min={0}
                    max={359}
                    step={15}
                    onChange={(rotation) =>
                      onDispatch({
                        type: 'UPDATE_FIXTURE',
                        id: selectedFixture.id,
                        patch: { rotation: (rotation + 360) % 360 },
                        recordHistory: true,
                      })
                    }
                  />
                  <Field className="field-inline">
                    <FieldLabel>Lock fixture</FieldLabel>
                    <Switch
                      checked={Boolean(selectedFixture.locked)}
                      onCheckedChange={(checked) =>
                        onDispatch({
                          type: 'UPDATE_FIXTURE',
                          id: selectedFixture.id,
                          patch: { locked: checked },
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                </div>
              )}

              {selectedNote && (
                <div className="inspector-form">
                  <Field>
                    <FieldLabel>Note text</FieldLabel>
                    <Input
                      ref={labelInputRef}
                      value={selectedNote.text}
                      onValueChange={(text) =>
                        onDispatch({
                          type: 'UPDATE_NOTE',
                          id: selectedNote.id,
                          patch: { text },
                        })
                      }
                    />
                  </Field>
                  <CompactNumberField
                    label="Note font size"
                    value={selectedNote.fontSize}
                    min={10}
                    max={36}
                    step={1}
                    onChange={(fontSize) =>
                      onDispatch({
                        type: 'UPDATE_NOTE',
                        id: selectedNote.id,
                        patch: { fontSize },
                      })
                    }
                  />
                  <Field className="field-inline">
                    <FieldLabel>Bold text</FieldLabel>
                    <Switch
                      checked={Boolean(selectedNote.bold)}
                      onCheckedChange={(bold) =>
                        onDispatch({
                          type: 'UPDATE_NOTE',
                          id: selectedNote.id,
                          patch: { bold },
                        })
                      }
                    >
                      <SwitchThumb />
                    </Switch>
                  </Field>
                </div>
              )}

              {selectedMeasurement && (
                <div className="inspector-form">
                  <div className="stat-banner">
                    <span className="stat-banner-label">Measured distance</span>
                    <strong className="stat-banner-value">
                      {formatLength(wallLength(selectedMeasurement), doc.units)}
                    </strong>
                  </div>
                </div>
              )}

              {!selection && (
                <div className="summary-stack">
                  <div className="stat-banner stat-banner-lg">
                    <span className="stat-banner-label">Total Living Area</span>
                    <strong className="stat-banner-value">
                      {formatArea(totalArea, doc.units)}
                    </strong>
                  </div>
                  <div className="counts-grid">
                    <div className="count-cell">
                      <span>{page.rooms.length}</span>
                      <small>Rooms</small>
                    </div>
                    <div className="count-cell">
                      <span>{page.walls.length}</span>
                      <small>Walls</small>
                    </div>
                    <div className="count-cell">
                      <span>{page.openings.length}</span>
                      <small>Openings</small>
                    </div>
                    <div className="count-cell">
                      <span>{page.fixtures.length}</span>
                      <small>Fixtures</small>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="panel-section">
              <h2 className="panel-heading">Room Schedule</h2>
              {page.rooms.length === 0 ? (
                <p className="empty-state">No rooms yet. Use Add room or drag from Symbols.</p>
              ) : (
                <div className="schedule-list">
                  {page.rooms.map((rm) => (
                    <Button
                      key={rm.id}
                      onClick={() => onFocusRoom(rm.id)}
                      className={`schedule-row ${selection?.kind === 'room' && selection.id === rm.id ? 'is-selected' : ''}`}
                    >
                      <span className="schedule-name">{rm.name}</span>
                      <span className="schedule-dim">
                        {formatLength(rm.width, doc.units)} × {formatLength(rm.height, doc.units)}
                      </span>
                    </Button>
                  ))}
                </div>
              )}
            </section>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
    </aside>
  )
}

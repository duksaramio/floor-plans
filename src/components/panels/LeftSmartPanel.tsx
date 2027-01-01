import { useMemo, useState } from 'react'
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@ui-sdk/react/accordion'
import { Button } from '@ui-sdk/react/button'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { Input, InputClear, InputGroup } from '@ui-sdk/react/input'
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
import { Toggle, ToggleGroup, ToggleIcon } from '@ui-sdk/react/toggle'
import {
  CheckIcon,
  DoorOpenIcon,
  HandIcon,
  MinusIcon,
  MousePointer2Icon,
  RulerIcon,
  SearchIcon,
  SquareIcon,
  TypeIcon,
  XIcon,
} from 'lucide-react'
import type {
  FloorPlanDocument,
  OpeningKind,
  SymbolDragPayload,
  ToolMode,
  WallKind,
} from '../../types/floorplan'
import {
  OPENING_TYPE_OPTIONS,
  SYMBOL_CATEGORIES,
  SYMBOLS,
  WALL_TYPE_OPTIONS,
  type SymbolItem,
} from '../../data/symbols'
import type { FloorPlanAction } from '../../state/floorplan-reducer'
import { getActivePage } from '../../state/floorplan-reducer'
import { computeTotalArea, formatArea } from '../../lib/units'
import { SymbolPreviewSvg } from '../symbols/SymbolGlyph'

type LeftSmartPanelProps = {
  doc: FloorPlanDocument
  tool: ToolMode
  wallKind: WallKind
  openingKind: OpeningKind
  onToolChange: (tool: ToolMode) => void
  onWallKindChange: (kind: WallKind) => void
  onOpeningKindChange: (kind: OpeningKind) => void
  onInsertSymbol: (item: SymbolItem) => void
  onDispatch: (action: FloorPlanAction) => void
}

const TOOL_BUTTONS: Array<{
  value: ToolMode
  label: string
  shortcut: string
  icon: typeof MousePointer2Icon
}> = [
  { value: 'select', label: 'Select', shortcut: 'V', icon: MousePointer2Icon },
  { value: 'wall', label: 'Add wall', shortcut: 'W', icon: MinusIcon },
  { value: 'room', label: 'Add room', shortcut: 'R', icon: SquareIcon },
  { value: 'opening', label: 'Wall opening', shortcut: 'O', icon: DoorOpenIcon },
  { value: 'text', label: 'Text label', shortcut: 'T', icon: TypeIcon },
  { value: 'measure', label: 'Measure', shortcut: 'M', icon: RulerIcon },
  { value: 'pan', label: 'Pan', shortcut: 'H', icon: HandIcon },
]

const GRID_STEP_OPTIONS = [
  { value: '0.5', label: '0.5 ft (6")' },
  { value: '1', label: '1 ft' },
  { value: '2', label: '2 ft' },
]

export function LeftSmartPanel({
  doc,
  tool,
  wallKind,
  openingKind,
  onToolChange,
  onWallKindChange,
  onOpeningKindChange,
  onInsertSymbol,
  onDispatch,
}: LeftSmartPanelProps) {
  const [query, setQuery] = useState('')
  const page = getActivePage(doc)
  const totalArea = computeTotalArea(page)

  const filteredByCategory = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SYMBOL_CATEGORIES.map((cat) => {
      const items = SYMBOLS.filter((s) => {
        if (s.category !== cat.id) return false
        if (!q) return true
        return (
          s.label.toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q) ||
          s.keywords.some((k) => k.toLowerCase().includes(q))
        )
      })
      return { ...cat, items }
    }).filter((cat) => cat.items.length > 0)
  }, [query])

  const handleDragStart = (e: React.DragEvent<HTMLButtonElement>, item: SymbolItem) => {
    let payload: SymbolDragPayload
    if (item.itemType === 'room') {
      payload = {
        itemType: 'room',
        label: item.label,
        dashed: item.dashed,
        defaultWidth: item.defaultWidth,
        defaultHeight: item.defaultHeight,
      }
    } else if (item.itemType === 'opening') {
      payload = {
        itemType: 'opening',
        kind: item.kind,
        label: item.label,
        defaultWidth: item.defaultWidth,
      }
    } else {
      payload = {
        itemType: 'fixture',
        kind: item.kind,
        label: item.label,
        defaultWidth: item.defaultWidth,
        defaultHeight: item.defaultHeight,
      }
    }
    e.dataTransfer.setData('application/floorcraft-symbol', JSON.stringify(payload))
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <aside className="side-panel left-panel">
      <ScrollArea className="panel-scroll">
        <ScrollAreaViewport role="region" aria-label="Tools and symbols">
          <ScrollAreaContent className="panel-content">
            <section className="panel-section">
              <h2 className="panel-heading">Tools</h2>
              <ToggleGroup
                value={[tool]}
                deselectable={false}
                orientation="horizontal"
                aria-label="Drawing tools"
                onValueChange={([next]) => {
                  if (next) onToolChange(next as ToolMode)
                }}
                className="tool-grid"
              >
                {TOOL_BUTTONS.map(({ value, label, shortcut, icon: Icon }) => (
                  <Toggle
                    key={value}
                    value={value}
                    className="tool-tile"
                    title={`${label} (${shortcut})`}
                  >
                    <ToggleIcon>
                      <Icon />
                    </ToggleIcon>
                    <span className="tool-tile-label">{label}</span>
                  </Toggle>
                ))}
              </ToggleGroup>

              {tool === 'wall' && (
                <div className="tool-suboption">
                  <Field>
                    <FieldLabel>Wall thickness type</FieldLabel>
                    <Select
                      items={WALL_TYPE_OPTIONS}
                      value={wallKind}
                      onValueChange={(next) => {
                        if (next) onWallKindChange(next as WallKind)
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
                </div>
              )}

              {tool === 'opening' && (
                <div className="tool-suboption">
                  <Field>
                    <FieldLabel>Opening style</FieldLabel>
                    <Select
                      items={OPENING_TYPE_OPTIONS}
                      value={openingKind}
                      onValueChange={(next) => {
                        if (next) onOpeningKindChange(next as OpeningKind)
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
                </div>
              )}
            </section>

            <Accordion
              multiple
              defaultValue={['dimensions']}
              aria-label="Drafting setup"
              className="panel-accordion"
            >
              <AccordionItem value="setup">
                <AccordionHeader>
                  <AccordionTrigger>Document Setup</AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>
                  <div className="accordion-body">
                    <Field>
                      <FieldLabel>Grid spacing</FieldLabel>
                      <Select
                        items={GRID_STEP_OPTIONS}
                        value={String(doc.gridStep)}
                        onValueChange={(next) => {
                          if (next) {
                            onDispatch({
                              type: 'UPDATE_DOC_SETTINGS',
                              patch: { gridStep: Number(next) },
                            })
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {GRID_STEP_OPTIONS.map((opt) => (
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
                    <Field className="field-inline">
                      <FieldLabel>Show area labels</FieldLabel>
                      <Switch
                        checked={doc.showAreaLabels}
                        onCheckedChange={(checked) =>
                          onDispatch({
                            type: 'UPDATE_DOC_SETTINGS',
                            patch: { showAreaLabels: checked },
                          })
                        }
                      >
                        <SwitchThumb />
                      </Switch>
                    </Field>
                  </div>
                </AccordionPanel>
              </AccordionItem>

              <AccordionItem value="dimensions">
                <AccordionHeader>
                  <AccordionTrigger>Dimensions &amp; Area</AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>
                  <div className="accordion-body">
                    <div className="stat-banner">
                      <span className="stat-banner-label">Living area</span>
                      <strong className="stat-banner-value">
                        {formatArea(totalArea, doc.units)}
                      </strong>
                    </div>
                    <Button
                      className="full-btn"
                      onClick={() => onToolChange('measure')}
                    >
                      <RulerIcon aria-hidden="true" />
                      Measure distance
                    </Button>
                  </div>
                </AccordionPanel>
              </AccordionItem>
            </Accordion>

            <section className="panel-section">
              <h2 className="panel-heading">Symbols</h2>
              <InputGroup className="symbol-search">
                <SearchIcon aria-hidden="true" className="search-icon" />
                <Input
                  type="search"
                  aria-label="Search symbols"
                  placeholder="Search symbols…"
                  value={query}
                  onValueChange={setQuery}
                />
                <InputClear aria-label="Clear symbol search">
                  <XIcon aria-hidden="true" />
                </InputClear>
              </InputGroup>

              <p className="panel-hint">Click to insert or drag onto the sheet.</p>

              {filteredByCategory.length === 0 ? (
                <p className="empty-state">No symbols match “{query}”.</p>
              ) : (
                <Accordion
                  multiple
                  defaultValue={['rooms', 'doors-windows', 'kitchen', 'bathrooms']}
                  value={query.trim() ? filteredByCategory.map((c) => c.id) : undefined}
                  aria-label="Symbol library"
                  className="panel-accordion"
                >
                  {filteredByCategory.map((cat) => (
                    <AccordionItem key={cat.id} value={cat.id}>
                      <AccordionHeader>
                        <AccordionTrigger>{cat.label}</AccordionTrigger>
                      </AccordionHeader>
                      <AccordionPanel>
                        <div className="symbol-grid">
                          {cat.items.map((item) => (
                            <Button
                              key={item.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, item)}
                              onClick={() => onInsertSymbol(item)}
                              className="symbol-card"
                            >
                              <SymbolPreviewSvg item={item} />
                              <span className="symbol-card-label">{item.label}</span>
                            </Button>
                          ))}
                        </div>
                      </AccordionPanel>
                    </AccordionItem>
                  ))}
                </Accordion>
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

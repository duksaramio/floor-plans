import { useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/react/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from '@ui-sdk/react/slider'
import { Switch, SwitchThumb } from '@ui-sdk/react/switch'
import { Toggle, ToggleIcon } from '@ui-sdk/react/toggle'
import {
  CheckIcon,
  LayersIcon,
  MapIcon,
  MinusIcon,
  PlusIcon,
} from 'lucide-react'
import type { FloorPlanDocument } from '../../types/floorplan'
import type { FloorPlanAction } from '../../state/floorplan-reducer'
import { getActivePage } from '../../state/floorplan-reducer'
import { computeTotalArea, formatArea, formatLength } from '../../lib/units'

type StatusBarProps = {
  doc: FloorPlanDocument
  zoom: number
  cursorWorld: { x: number; y: number } | null
  showMinimap: boolean
  onZoomChange: (zoom: number) => void
  onFitToWindow: () => void
  onToggleMinimap: (show: boolean) => void
  onDispatch: (action: FloorPlanAction) => void
}

const ZOOM_PRESETS = [
  { value: 'fit', label: 'Fit' },
  { value: '0.5', label: '50%' },
  { value: '0.75', label: '75%' },
  { value: '1', label: '100%' },
  { value: '1.5', label: '150%' },
  { value: '2', label: '200%' },
]

export function StatusBar({
  doc,
  zoom,
  cursorWorld,
  showMinimap,
  onZoomChange,
  onFitToWindow,
  onToggleMinimap,
  onDispatch,
}: StatusBarProps) {
  const [newLayerName, setNewLayerName] = useState('')
  const page = getActivePage(doc)
  const totalArea = computeTotalArea(page)
  const activeLayer = doc.layers.find((l) => l.id === doc.activeLayerId) ?? doc.layers[0]
  const zoomPct = Math.round(zoom * 100)

  const handleAddLayer = () => {
    const trimmed = newLayerName.trim()
    if (!trimmed) return
    onDispatch({ type: 'ADD_LAYER', name: trimmed })
    setNewLayerName('')
  }

  return (
    <footer className="status-bar">
      <div className="status-left">
        <Popover>
          <PopoverTrigger className="layer-trigger">
            <LayersIcon aria-hidden="true" />
            <span>Layer: {activeLayer.name}</span>
          </PopoverTrigger>
          <PopoverContent side="top" align="start" sideOffset={8} className="layers-popover">
            <PopoverTitle>Layers</PopoverTitle>
            <div className="layers-list">
              {doc.layers.map((layer) => (
                <div key={layer.id} className="layer-row">
                  <Button
                    className={`layer-select-btn ${layer.id === doc.activeLayerId ? 'is-active' : ''}`}
                    onClick={() => onDispatch({ type: 'SET_ACTIVE_LAYER', layerId: layer.id })}
                  >
                    {layer.name}
                  </Button>
                  <Switch
                    aria-label={`Toggle ${layer.name} visibility`}
                    checked={layer.visible}
                    onCheckedChange={() =>
                      onDispatch({ type: 'TOGGLE_LAYER_VISIBILITY', layerId: layer.id })
                    }
                  >
                    <SwitchThumb />
                  </Switch>
                </div>
              ))}
            </div>
            <div className="layer-add-row">
              <Field className="layer-add-field">
                <FieldLabel className="sr-only">New layer name</FieldLabel>
                <Input
                  placeholder="New layer…"
                  value={newLayerName}
                  onValueChange={setNewLayerName}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddLayer()
                  }}
                />
              </Field>
              <Button onClick={handleAddLayer} disabled={!newLayerName.trim()}>
                Add
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="status-center">
        <span className="status-readout">
          Area: <strong>{formatArea(totalArea, doc.units)}</strong>
        </span>
        {cursorWorld && (
          <span className="status-readout mono">
            X {formatLength(Math.max(0, cursorWorld.x), doc.units)} · Y{' '}
            {formatLength(Math.max(0, cursorWorld.y), doc.units)}
          </span>
        )}
      </div>

      <div className="status-right">
        <Button
          aria-label="Zoom out"
          className="zoom-step-btn"
          onClick={() => onZoomChange(Math.max(0.2, Math.round((zoom - 0.1) * 100) / 100))}
        >
          <MinusIcon aria-hidden="true" />
        </Button>

        <Slider
          min={20}
          max={250}
          step={5}
          value={zoomPct}
          onValueChange={(next) => {
            if (typeof next === 'number') onZoomChange(next / 100)
          }}
          className="zoom-slider"
        >
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb aria-label="Canvas zoom percentage" />
            </SliderTrack>
          </SliderControl>
        </Slider>

        <Button
          aria-label="Zoom in"
          className="zoom-step-btn"
          onClick={() => onZoomChange(Math.min(3, Math.round((zoom + 0.1) * 100) / 100))}
        >
          <PlusIcon aria-hidden="true" />
        </Button>

        <Select
          items={ZOOM_PRESETS}
          value={ZOOM_PRESETS.find((p) => p.value === String(zoom))?.value ?? null}
          placeholder={`${zoomPct}%`}
          onValueChange={(next) => {
            if (next === 'fit') {
              onFitToWindow()
            } else if (next) {
              onZoomChange(Number(next))
            }
          }}
        >
          <SelectTrigger aria-label="Zoom preset" className="zoom-select">
            <SelectValue placeholder={`${zoomPct}%`} />
          </SelectTrigger>
          <SelectContent side="top" align="end">
            {ZOOM_PRESETS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
                <SelectItemIndicator>
                  <CheckIcon aria-hidden="true" />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Toggle
          aria-label="Overview map"
          pressed={showMinimap}
          onPressedChange={onToggleMinimap}
          title="Toggle overview minimap"
        >
          <ToggleIcon>
            <MapIcon />
          </ToggleIcon>
        </Toggle>
      </div>
    </footer>
  )
}

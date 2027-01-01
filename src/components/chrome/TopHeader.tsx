import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@ui-sdk/react/alert-dialog'
import { Button } from '@ui-sdk/react/button'
import { Input } from '@ui-sdk/react/input'
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@ui-sdk/react/menu'
import { Menubar } from '@ui-sdk/react/menubar'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import { Toggle, ToggleIcon } from '@ui-sdk/react/toggle'
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from '@ui-sdk/react/toolbar'
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  EraserIcon,
  FlipHorizontal2Icon,
  Grid3x3Icon,
  KeyboardIcon,
  LayoutTemplateIcon,
  MagnetIcon,
  MonitorIcon,
  MoonIcon,
  Redo2Icon,
  RotateCwIcon,
  RulerIcon,
  SunIcon,
  SparklesIcon,
  Trash2Icon,
  Undo2Icon,
  ScanIcon,
} from 'lucide-react'
import type {
  ColorSchemeMode,
  FloorPlanDocument,
  SelectionItem,
  UnitSystem,
} from '../../types/floorplan'
import type { FloorPlanAction } from '../../state/floorplan-reducer'

type TopHeaderProps = {
  doc: FloorPlanDocument
  canUndo: boolean
  canRedo: boolean
  selection: SelectionItem | null
  colorScheme: ColorSchemeMode
  onColorSchemeChange: (mode: ColorSchemeMode) => void
  onDispatch: (action: FloorPlanAction) => void
  onOpenTemplates: () => void
  onOpenExport: () => void
  onOpenShortcuts: () => void
  onOpenWebMCP: () => void
  onFitToWindow: () => void
  onQuickInsert: (kind: 'room' | 'wall' | 'note') => void
  onToast: (message: string) => void
}

const THEME_ITEMS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

export function TopHeader({
  doc,
  canUndo,
  canRedo,
  selection,
  colorScheme,
  onColorSchemeChange,
  onDispatch,
  onOpenTemplates,
  onOpenExport,
  onOpenShortcuts,
  onOpenWebMCP,
  onFitToWindow,
  onQuickInsert,
  onToast,
}: TopHeaderProps) {
  const canTransform =
    selection?.kind === 'opening' || selection?.kind === 'fixture'

  return (
    <header className="top-header">
      <div className="top-bar">
        <div className="brand">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            className="brand-mark"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="20" height="20" rx="3" stroke="currentColor" strokeWidth="2.2" />
            <line x1="2" y1="12" x2="14" y2="12" stroke="currentColor" strokeWidth="2" />
            <line x1="14" y1="2" x2="14" y2="18" stroke="currentColor" strokeWidth="2" />
            <path d="M14 18 A4 4 0 0 1 18 22" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span className="brand-name">FloorCraft</span>
        </div>

        <Menubar aria-label="Application menu" className="app-menubar">
          <Menu>
            <MenuTrigger>File</MenuTrigger>
            <MenuContent>
              <MenuItem value="templates" onSelect={onOpenTemplates}>
                Browse Templates…
              </MenuItem>
              <MenuItem
                value="new-blank"
                onSelect={() => {
                  onDispatch({ type: 'LOAD_TEMPLATE', templateId: 'blank' })
                  onToast('Opened blank architectural sheet')
                }}
              >
                New Blank Sheet
              </MenuItem>
              <MenuItem
                value="new-ranch"
                onSelect={() => {
                  onDispatch({ type: 'LOAD_TEMPLATE', templateId: 'ranch-4bed' })
                  onToast('Loaded 4-Bedroom Ranch plan')
                }}
              >
                Load Ranch House Sample
              </MenuItem>
              <MenuSeparator />
              <MenuItem value="export" onSelect={onOpenExport}>
                Export / Import…
              </MenuItem>
            </MenuContent>
          </Menu>

          <Menu>
            <MenuTrigger>Edit</MenuTrigger>
            <MenuContent>
              <MenuItem
                value="undo"
                shortcut="mod+z"
                disabled={!canUndo}
                onSelect={() => onDispatch({ type: 'UNDO' })}
              >
                Undo
              </MenuItem>
              <MenuItem
                value="redo"
                shortcut="mod+shift+z"
                disabled={!canRedo}
                onSelect={() => onDispatch({ type: 'REDO' })}
              >
                Redo
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                value="duplicate"
                shortcut="mod+d"
                disabled={!selection}
                onSelect={() => onDispatch({ type: 'DUPLICATE_SELECTED' })}
              >
                Duplicate Selected
              </MenuItem>
              <MenuItem
                value="rotate"
                disabled={!canTransform}
                onSelect={() => onDispatch({ type: 'ROTATE_SELECTED', deltaDeg: 90 })}
              >
                Rotate 90°
              </MenuItem>
              <MenuItem
                value="flip"
                disabled={!canTransform}
                onSelect={() => onDispatch({ type: 'FLIP_SELECTED' })}
              >
                Flip Horizontal
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                value="front"
                disabled={!selection}
                onSelect={() => onDispatch({ type: 'REORDER_SELECTED', direction: 'front' })}
              >
                Bring to Front
              </MenuItem>
              <MenuItem
                value="back"
                disabled={!selection}
                onSelect={() => onDispatch({ type: 'REORDER_SELECTED', direction: 'back' })}
              >
                Send to Back
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                value="delete"
                disabled={!selection}
                onSelect={() => onDispatch({ type: 'DELETE_SELECTED' })}
              >
                Delete Selected
              </MenuItem>
            </MenuContent>
          </Menu>

          <Menu>
            <MenuTrigger>View</MenuTrigger>
            <MenuContent>
              <MenuCheckboxItem
                value="show-grid"
                checked={doc.showGrid}
                onCheckedChange={(checked) =>
                  onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { showGrid: checked === true } })
                }
              >
                <MenuItemIndicator>
                  <CheckIcon aria-hidden="true" />
                </MenuItemIndicator>
                Show Grid
              </MenuCheckboxItem>
              <MenuCheckboxItem
                value="show-rulers"
                checked={doc.showRulers}
                onCheckedChange={(checked) =>
                  onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { showRulers: checked === true } })
                }
              >
                <MenuItemIndicator>
                  <CheckIcon aria-hidden="true" />
                </MenuItemIndicator>
                Show Rulers
              </MenuCheckboxItem>
              <MenuCheckboxItem
                value="snap-to-grid"
                checked={doc.snapToGrid}
                onCheckedChange={(checked) =>
                  onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { snapToGrid: checked === true } })
                }
              >
                <MenuItemIndicator>
                  <CheckIcon aria-hidden="true" />
                </MenuItemIndicator>
                Snap to Grid
              </MenuCheckboxItem>
              <MenuCheckboxItem
                value="show-dimensions"
                checked={doc.showDimensions}
                onCheckedChange={(checked) =>
                  onDispatch({
                    type: 'UPDATE_DOC_SETTINGS',
                    patch: { showDimensions: checked === true },
                  })
                }
              >
                <MenuItemIndicator>
                  <CheckIcon aria-hidden="true" />
                </MenuItemIndicator>
                Show Dimensions
              </MenuCheckboxItem>
              <MenuSeparator />
              <MenuItem value="fit" shortcut="mod+0" onSelect={onFitToWindow}>
                Fit Plan to Window
              </MenuItem>
              <MenuSeparator />
              <MenuRadioGroup
                value={colorScheme}
                onValueChange={(next) => {
                  if (next === 'system' || next === 'light' || next === 'dark') {
                    onColorSchemeChange(next)
                  }
                }}
              >
                <MenuGroupLabel>Appearance</MenuGroupLabel>
                <MenuRadioItem value="system">
                  <MenuItemIndicator />
                  System
                </MenuRadioItem>
                <MenuRadioItem value="light">
                  <MenuItemIndicator />
                  Light
                </MenuRadioItem>
                <MenuRadioItem value="dark">
                  <MenuItemIndicator />
                  Dark
                </MenuRadioItem>
              </MenuRadioGroup>
            </MenuContent>
          </Menu>

          <Menu>
            <MenuTrigger>Insert</MenuTrigger>
            <MenuContent>
              <MenuItem value="room" onSelect={() => onQuickInsert('room')}>
                New Room
              </MenuItem>
              <MenuItem value="wall" onSelect={() => onQuickInsert('wall')}>
                New Wall Segment
              </MenuItem>
              <MenuItem value="note" onSelect={() => onQuickInsert('note')}>
                Text Annotation
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                value="page"
                onSelect={() => {
                  onDispatch({ type: 'ADD_PAGE' })
                  onToast('Added new floor page')
                }}
              >
                Add Floor Page
              </MenuItem>
            </MenuContent>
          </Menu>
        </Menubar>

        <div className="title-field">
          <Input
            aria-label="Plan title"
            value={doc.title}
            onValueChange={(value) =>
              onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { title: value } })
            }
            className="plan-title-input"
          />
        </div>

        <div className="top-bar-actions">
          <Button onClick={onOpenWebMCP}>
            <SparklesIcon aria-hidden="true" />
            AI / WebMCP
          </Button>
          <Button onClick={onOpenTemplates}>
            <LayoutTemplateIcon aria-hidden="true" />
            Templates
          </Button>
          <Button data-variant="solid" onClick={onOpenExport}>
            <DownloadIcon aria-hidden="true" />
            Export
          </Button>
          <AlertDialog>
            <AlertDialogTrigger data-variant="destructive">
              <EraserIcon aria-hidden="true" />
              Clear canvas
            </AlertDialogTrigger>
            <AlertDialogBackdrop />
            <AlertDialogContent>
              <AlertDialogTitle>Clear this floor plan?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes every wall, room, door, window, fixture, and annotation on the current
                floor. You can undo this right after.
              </AlertDialogDescription>
              <div className="dialog-actions">
                <AlertDialogClose>Keep plan</AlertDialogClose>
                <AlertDialogClose
                  value="confirm"
                  data-variant="destructive"
                  data-agent-confirm="Erases all walls, rooms, doors, windows, and fixtures on the current floor"
                  onClick={() => {
                    onDispatch({ type: 'CLEAR_PAGE' })
                    onToast('Cleared current floor')
                  }}
                >
                  Erase floor plan
                </AlertDialogClose>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <Toolbar aria-label="Drafting toolbar" className="ribbon-toolbar">
        <ToolbarGroup aria-label="History">
          <ToolbarButton
            aria-label="Undo action"
            disabled={!canUndo}
            onClick={() => onDispatch({ type: 'UNDO' })}
            title="Undo (Ctrl/Cmd+Z)"
          >
            <Undo2Icon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            aria-label="Redo action"
            disabled={!canRedo}
            onClick={() => onDispatch({ type: 'REDO' })}
            title="Redo (Ctrl/Cmd+Shift+Z)"
          >
            <Redo2Icon aria-hidden="true" />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarSeparator />

        <ToolbarGroup aria-label="Arrange selection">
          <ToolbarButton
            aria-label="Rotate clockwise"
            disabled={!canTransform}
            onClick={() => onDispatch({ type: 'ROTATE_SELECTED', deltaDeg: 90 })}
            title="Rotate 90°"
          >
            <RotateCwIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            aria-label="Flip horizontal"
            disabled={!canTransform}
            onClick={() => onDispatch({ type: 'FLIP_SELECTED' })}
            title="Flip"
          >
            <FlipHorizontal2Icon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            aria-label="Duplicate item"
            disabled={!selection}
            onClick={() => onDispatch({ type: 'DUPLICATE_SELECTED' })}
            title="Duplicate (Ctrl/Cmd+D)"
          >
            <CopyIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            aria-label="Delete item"
            disabled={!selection}
            onClick={() => onDispatch({ type: 'DELETE_SELECTED' })}
            title="Delete"
          >
            <Trash2Icon aria-hidden="true" />
          </ToolbarButton>
        </ToolbarGroup>

        <ToolbarSeparator />

        <div className="toolbar-toggles">
          <Toggle
            pressed={doc.showGrid}
            onPressedChange={(pressed) =>
              onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { showGrid: pressed } })
            }
          >
            <ToggleIcon>
              <Grid3x3Icon />
            </ToggleIcon>
            Show grid
          </Toggle>
          <Toggle
            pressed={doc.showRulers}
            onPressedChange={(pressed) =>
              onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { showRulers: pressed } })
            }
          >
            <ToggleIcon>
              <RulerIcon />
            </ToggleIcon>
            Show rulers
          </Toggle>
          <Toggle
            pressed={doc.snapToGrid}
            onPressedChange={(pressed) =>
              onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { snapToGrid: pressed } })
            }
          >
            <ToggleIcon>
              <MagnetIcon />
            </ToggleIcon>
            Snap to grid
          </Toggle>
          <Toggle
            pressed={doc.showDimensions}
            onPressedChange={(pressed) =>
              onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { showDimensions: pressed } })
            }
          >
            <ToggleIcon>
              <ScanIcon />
            </ToggleIcon>
            Show dimensions
          </Toggle>
        </div>

        <div className="toolbar-spacer" />

        <SegmentedControl
          aria-label="Measurement units"
          value={doc.units}
          onValueChange={(next) => {
            if (next === 'imperial' || next === 'metric') {
              onDispatch({ type: 'UPDATE_DOC_SETTINGS', patch: { units: next as UnitSystem } })
            }
          }}
          className="unit-segmented"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="imperial">ft / in</SegmentedControlItem>
          <SegmentedControlItem value="metric">m</SegmentedControlItem>
        </SegmentedControl>

        <Select
          items={THEME_ITEMS}
          value={colorScheme}
          onValueChange={(next) => {
            if (next === 'system' || next === 'light' || next === 'dark') {
              onColorSchemeChange(next)
            }
          }}
        >
          <ToolbarButton render={<SelectTrigger />} aria-label="Color theme" className="theme-trigger">
            {colorScheme === 'light' ? (
              <SunIcon aria-hidden="true" />
            ) : colorScheme === 'dark' ? (
              <MoonIcon aria-hidden="true" />
            ) : (
              <MonitorIcon aria-hidden="true" />
            )}
            <SelectValue />
          </ToolbarButton>
          <SelectContent>
            {THEME_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
                <SelectItemIndicator>
                  <CheckIcon aria-hidden="true" />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <ToolbarButton onClick={onOpenShortcuts}>
          <KeyboardIcon aria-hidden="true" />
          Shortcuts
        </ToolbarButton>
      </Toolbar>
    </header>
  )
}

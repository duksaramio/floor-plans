import { Button } from '@ui-sdk/react/button'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import { shortcuts } from '@ui-sdk/react/shortcuts'
import { XIcon } from 'lucide-react'

type ShortcutsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const STATIC_HINTS = [
  { hint: 'Space + Drag', description: 'Pan the canvas temporarily' },
  { hint: 'Wheel / Pinch', description: 'Zoom around cursor' },
  { hint: 'Shift + Drag Wall', description: 'Snap wall to 45° increments' },
  { hint: 'Double-click Room', description: 'Rename room in inspector' },
]

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const registered = open ? shortcuts.list() : []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent className="compact-dialog">
        <div className="dialog-header">
          <div>
            <DialogTitle>Keyboard Shortcuts</DialogTitle>
            <DialogDescription>
              Speed up drafting with keyboard tools and canvas navigation.
            </DialogDescription>
          </div>
          <DialogClose aria-label="Close shortcuts dialog">
            <XIcon aria-hidden="true" />
          </DialogClose>
        </div>

        <ul className="shortcuts-list">
          {registered.map((item) => (
            <li key={`${item.keys}-${item.description ?? ''}`} className="shortcut-row">
              <span>{item.description ?? item.keys}</span>
              <kbd>{item.hint}</kbd>
            </li>
          ))}
          {STATIC_HINTS.map((item) => (
            <li key={item.hint} className="shortcut-row">
              <span>{item.description}</span>
              <kbd>{item.hint}</kbd>
            </li>
          ))}
        </ul>

        <div className="dialog-actions">
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

import { Button } from '@ui-sdk/react/button'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import { XIcon } from 'lucide-react'
import {
  createDocumentFromTemplate,
  FLOOR_PLAN_TEMPLATES,
  type TemplateId,
} from '../../data/templates'
import { computePageBounds } from '../../lib/units'

type TemplatesDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectTemplate: (templateId: TemplateId) => void
}

function TemplateThumbnail({ templateId }: { templateId: TemplateId }) {
  const doc = createDocumentFromTemplate(templateId)
  const page = doc.pages[0]
  if (page.walls.length === 0 && page.rooms.length === 0) {
    return (
      <svg viewBox="0 0 160 110" className="template-thumb" aria-hidden="true">
        <defs>
          <pattern id="tpl-grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#cbd5e1" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="160" height="110" fill="#ffffff" />
        <rect width="160" height="110" fill="url(#tpl-grid)" />
        <text x="80" y="58" textAnchor="middle" fontSize="11" fill="#64748b">
          Blank 1&apos; Grid
        </text>
      </svg>
    )
  }

  const bounds = computePageBounds(page)
  const pad = 4
  const vx = bounds.minX - pad
  const vy = bounds.minY - pad
  const vw = Math.max(10, bounds.maxX - bounds.minX + pad * 2)
  const vh = Math.max(10, bounds.maxY - bounds.minY + pad * 2)

  return (
    <svg
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      className="template-thumb"
      aria-hidden="true"
    >
      <rect x={vx} y={vy} width={vw} height={vh} fill="#ffffff" />
      {page.rooms.map((rm) => (
        <rect
          key={rm.id}
          x={rm.x}
          y={rm.y}
          width={rm.width}
          height={rm.height}
          fill={rm.dashed ? 'none' : '#f1f5f9'}
          stroke="#94a3b8"
          strokeWidth={0.4}
          strokeDasharray={rm.dashed ? '1 1' : undefined}
        />
      ))}
      {page.walls.map((w) => (
        <line
          key={w.id}
          x1={w.x1}
          y1={w.y1}
          x2={w.x2}
          y2={w.y2}
          stroke="#0f172a"
          strokeWidth={Math.max(0.55, w.thickness)}
          strokeLinecap="square"
        />
      ))}
    </svg>
  )
}

export function TemplatesDialog({
  open,
  onOpenChange,
  onSelectTemplate,
}: TemplatesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent className="wide-dialog">
        <div className="dialog-header">
          <div>
            <DialogTitle>Floor Plan Templates</DialogTitle>
            <DialogDescription>
              Start from a blank architectural drafting grid or load a ready-made floor plan.
            </DialogDescription>
          </div>
          <DialogClose aria-label="Close templates dialog">
            <XIcon aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="templates-grid">
          {FLOOR_PLAN_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="template-card">
              <TemplateThumbnail templateId={tpl.id} />
              <div className="template-meta">
                <span className="template-badge">{tpl.badge}</span>
                <h3 className="template-title">{tpl.name}</h3>
                <p className="template-desc">{tpl.subtitle}</p>
                <Button
                  data-variant="solid"
                  className="full-btn"
                  onClick={() => {
                    onSelectTemplate(tpl.id)
                    onOpenChange(false)
                  }}
                >
                  Use {tpl.name}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

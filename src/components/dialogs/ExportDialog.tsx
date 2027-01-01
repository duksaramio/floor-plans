import { useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
} from '@ui-sdk/react/file-input'
import { FileCodeIcon, FileJsonIcon, ImageIcon, UploadIcon, XIcon } from 'lucide-react'
import type { FloorPlanDocument } from '../../types/floorplan'
import { downloadJson, downloadPng, downloadSvg, parseImportedJson } from '../../lib/export'

type ExportDialogProps = {
  doc: FloorPlanDocument
  open: boolean
  onOpenChange: (open: boolean) => void
  onImportDocument: (doc: FloorPlanDocument) => void
  onToast: (message: string) => void
}

export function ExportDialog({
  doc,
  open,
  onOpenChange,
  onImportDocument,
  onToast,
}: ExportDialogProps) {
  const [importError, setImportError] = useState('')

  const handleFiles = async (files: File[]) => {
    setImportError('')
    const file = files[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseImportedJson(text)
      if (!parsed) {
        setImportError('That file is not a valid FloorCraft JSON plan.')
        return
      }
      onImportDocument(parsed)
      onToast(`Imported ${parsed.title}`)
      onOpenChange(false)
    } catch {
      setImportError('Could not read the selected file.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent className="compact-dialog">
        <div className="dialog-header">
          <div>
            <DialogTitle>Export &amp; Import</DialogTitle>
            <DialogDescription>
              Download your floor plan as crisp vector SVG, high-resolution PNG, or editable JSON.
            </DialogDescription>
          </div>
          <DialogClose aria-label="Close export dialog">
            <XIcon aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="export-grid">
          <Button
            className="export-card"
            onClick={() => {
              downloadSvg(doc)
              onToast('Exported SVG blueprint')
            }}
          >
            <FileCodeIcon aria-hidden="true" />
            <span className="export-card-title">SVG Blueprint</span>
            <span className="export-card-sub">Crisp vector CAD markup</span>
          </Button>

          <Button
            className="export-card"
            onClick={async () => {
              try {
                await downloadPng(doc)
                onToast('Exported PNG image')
              } catch {
                onToast('Could not export PNG')
              }
            }}
          >
            <ImageIcon aria-hidden="true" />
            <span className="export-card-title">PNG Image</span>
            <span className="export-card-sub">High-res 2x raster sheet</span>
          </Button>

          <Button
            className="export-card"
            onClick={() => {
              downloadJson(doc)
              onToast('Exported JSON plan file')
            }}
          >
            <FileJsonIcon aria-hidden="true" />
            <span className="export-card-title">JSON Project</span>
            <span className="export-card-sub">Re-open &amp; edit anytime</span>
          </Button>
        </div>

        <div className="import-section">
          <h3 className="panel-heading">Import Floor Plan JSON</h3>
          <FileInput
            accept=".json,application/json"
            onValueChange={(files) => {
              void handleFiles(files)
            }}
          >
            <FileInputDropzone className="import-dropzone">
              <UploadIcon aria-hidden="true" />
              <p>Drop a FloorCraft .json file here</p>
              <FileInputTrigger>Browse JSON File</FileInputTrigger>
            </FileInputDropzone>
          </FileInput>
          {importError && <p className="import-error">{importError}</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

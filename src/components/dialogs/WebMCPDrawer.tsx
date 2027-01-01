import { useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@ui-sdk/react/drawer'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select'
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import { Textarea } from '@ui-sdk/react/textarea'
import { CheckIcon, CopyIcon, PlayIcon, SparklesIcon, Trash2Icon, XIcon } from 'lucide-react'
import {
  ALL_TOOL_OPTIONS,
  DEFAULT_TOOL_INPUTS,
  SAMPLE_PROMPTS,
  type AgentBundle,
  type PromptRunEntry,
  type SamplePromptSpec,
} from '../../data/webmcp-prompts'

type WebMCPDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  getAgentBundle: () => AgentBundle | null
  onToast: (message: string) => void
}

function formatJson(value: unknown): string {
  try {
    const str = JSON.stringify(value, null, 2)
    return str.length > 2400 ? `${str.slice(0, 2400)}\n… (truncated)` : str
  } catch {
    return String(value)
  }
}

export function WebMCPDrawer({
  open,
  onOpenChange,
  getAgentBundle,
  onToast,
}: WebMCPDrawerProps) {
  const [selectedTool, setSelectedTool] = useState('get_floor_plan')
  const [toolInput, setToolInput] = useState(DEFAULT_TOOL_INPUTS.get_floor_plan)
  const [log, setLog] = useState<PromptRunEntry[]>([])
  const [runningId, setRunningId] = useState<string | null>(null)

  const hasBrowserModelContext =
    typeof document !== 'undefined' &&
    typeof (document as Document & { modelContext?: { registerTool?: unknown } }).modelContext
      ?.registerTool === 'function'

  const appendEntries = (entries: PromptRunEntry[]) => {
    setLog((prev) => [...entries.reverse(), ...prev].slice(0, 30))
  }

  const handleRunPrompt = async (spec: SamplePromptSpec) => {
    const bundle = getAgentBundle()
    if (!bundle) return
    setRunningId(spec.id)
    try {
      const entries = await spec.run(bundle)
      appendEntries(entries)
      const allOk = entries.every((e) => e.ok)
      onToast(allOk ? `Ran "${spec.title}"` : `"${spec.title}" stopped or declined`)
    } catch (err) {
      appendEntries([
        {
          id: `err-${Date.now()}`,
          toolName: spec.id,
          ok: false,
          summary: err instanceof Error ? err.message : 'Prompt failed',
          output: null,
        },
      ])
    } finally {
      setRunningId(null)
    }
  }

  const handleCopyPrompt = async (spec: SamplePromptSpec) => {
    try {
      await navigator.clipboard.writeText(spec.prompt)
      onToast(`Copied "${spec.title}" prompt`)
    } catch {
      onToast('Clipboard unavailable in this browser context')
    }
  }

  const handleRunTool = async () => {
    const bundle = getAgentBundle()
    if (!bundle) return
    let parsed: Record<string, unknown> = {}
    try {
      parsed = toolInput.trim() ? (JSON.parse(toolInput) as Record<string, unknown>) : {}
    } catch (err) {
      appendEntries([
        {
          id: `json-err-${Date.now()}`,
          toolName: selectedTool,
          ok: false,
          summary: 'Invalid JSON input',
          output: err instanceof Error ? err.message : String(err),
        },
      ])
      return
    }

    setRunningId(selectedTool)
    try {
      let result: unknown
      let ok = true
      if (selectedTool === 'snapshot') {
        result = bundle.agent.snapshot()
      } else if (selectedTool === 'query') {
        result = await bundle.agent.query(parsed as Parameters<typeof bundle.agent.query>[0])
      } else if (selectedTool === 'act') {
        const res = await bundle.agent.act(parsed as Parameters<typeof bundle.agent.act>[0])
        result = res
        ok = res.ok
      } else {
        const tool = bundle.tools.find((t) => t.name === selectedTool)
        if (!tool) throw new Error(`Tool "${selectedTool}" not found`)
        result = await tool.execute(parsed)
        if (result && typeof result === 'object' && 'ok' in result) {
          ok = Boolean((result as { ok: unknown }).ok)
        }
      }
      appendEntries([
        {
          id: `${selectedTool}-${Date.now()}`,
          toolName: selectedTool,
          ok,
          summary: ok ? 'Executed successfully' : 'Returned ok: false',
          output: result,
        },
      ])
    } catch (err) {
      appendEntries([
        {
          id: `${selectedTool}-${Date.now()}`,
          toolName: selectedTool,
          ok: false,
          summary: err instanceof Error ? err.message : 'Tool error',
          output: null,
        },
      ])
    } finally {
      setRunningId(null)
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="right" modal={false}>
      <DrawerContent className="webmcp-drawer">
        <div className="dialog-header webmcp-header">
          <div>
            <DrawerTitle className="webmcp-title">
              <SparklesIcon aria-hidden="true" />
              AI Prompts &amp; WebMCP Runner
            </DrawerTitle>
            <DrawerDescription>
              Run sample agent workflows or invoke WebMCP tools directly on the live canvas.
            </DrawerDescription>
          </div>
          <DrawerClose aria-label="Close WebMCP drawer">
            <XIcon aria-hidden="true" />
          </DrawerClose>
        </div>

        <div className="webmcp-status">
          <span className="status-pill">11 tools ready (3 ui-sdk · 8 FloorCraft)</span>
          <span className="status-pill">
            {hasBrowserModelContext ? 'modelContext active' : 'In-app runner mode'}
          </span>
        </div>

        <div className="webmcp-body" data-drawer-no-drag>
          <Tabs defaultValue="prompts" className="webmcp-tabs">
            <TabsList aria-label="WebMCP runner views">
              <TabsTab value="prompts">Sample Prompts</TabsTab>
              <TabsTab value="tools">Tool Tester</TabsTab>
              <TabsIndicator />
            </TabsList>

            <TabsPanel value="prompts" className="webmcp-panel">
              <div className="prompt-list">
                {SAMPLE_PROMPTS.map((spec) => (
                  <article key={spec.id} className="prompt-card">
                    <div className="prompt-card-top">
                      <h3 className="prompt-title">{spec.title}</h3>
                      <span className="template-badge">{spec.badge}</span>
                    </div>
                    <p className="prompt-text">{spec.prompt}</p>
                    <div className="prompt-actions">
                      <Button
                        data-variant="solid"
                        disabled={runningId !== null}
                        onClick={() => void handleRunPrompt(spec)}
                      >
                        <PlayIcon aria-hidden="true" />
                        Run {spec.title}
                      </Button>
                      <Button onClick={() => void handleCopyPrompt(spec)}>
                        <CopyIcon aria-hidden="true" />
                        Copy {spec.title}
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </TabsPanel>

            <TabsPanel value="tools" className="webmcp-panel">
              <div className="tool-tester-form">
                <Field>
                  <FieldLabel>WebMCP tool</FieldLabel>
                  <Select
                    items={ALL_TOOL_OPTIONS}
                    value={selectedTool}
                    onValueChange={(next) => {
                      if (!next) return
                      setSelectedTool(next)
                      setToolInput(DEFAULT_TOOL_INPUTS[next] ?? '{}')
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_TOOL_OPTIONS.map((opt) => (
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

                <Field>
                  <FieldLabel>Tool JSON input</FieldLabel>
                  <Textarea
                    rows={8}
                    value={toolInput}
                    onValueChange={setToolInput}
                    className="json-textarea"
                  />
                </Field>

                <Button
                  data-variant="solid"
                  disabled={runningId !== null}
                  onClick={() => void handleRunTool()}
                >
                  <PlayIcon aria-hidden="true" />
                  Run tool
                </Button>
              </div>
            </TabsPanel>
          </Tabs>

          <section className="exec-log-section" aria-label="Execution log">
            <div className="exec-log-header">
              <h3 className="panel-heading">Execution Log ({log.length})</h3>
              <Button
                className="mini-btn"
                disabled={log.length === 0}
                onClick={() => setLog([])}
              >
                <Trash2Icon aria-hidden="true" />
                Clear log
              </Button>
            </div>

            {log.length === 0 ? (
              <p className="empty-state">Run a prompt or tool above to see live JSON results.</p>
            ) : (
              <div className="exec-log">
                {log.map((entry) => (
                  <div key={entry.id} className="exec-entry">
                    <div className="exec-entry-top">
                      <code className="exec-tool">{entry.toolName}</code>
                      <span className={entry.ok ? 'exec-badge-ok' : 'exec-badge-err'}>
                        {entry.ok ? 'OK' : 'Error'}
                      </span>
                    </div>
                    <p className="exec-summary">{entry.summary}</p>
                    <pre className="exec-pre">{formatJson(entry.output)}</pre>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

import { createAgent, registerTools } from '@ui-sdk/react/agent'
import { registerFloorPlanTools, type FloorPlanToolDeps, type WebMCPTool } from './webmcp'

declare global {
  interface Window {
    floorcraft?: {
      agent: ReturnType<typeof createAgent>
      tools: WebMCPTool[]
    }
  }
}

export function createFloorPlanAgent(deps: FloorPlanToolDeps) {
  const agent = createAgent({
    allow: (step, { signal }) =>
      step.confirm ? deps.confirmAction(step.confirm, signal) : true,
  })
  const unregisterUiSdk = registerTools(agent, { allow: () => true })
  const { tools, unregister: unregisterDomain } = registerFloorPlanTools(deps)

  window.floorcraft = { agent, tools }

  return {
    agent,
    tools,
    unregister: () => {
      unregisterUiSdk()
      unregisterDomain()
      if (window.floorcraft?.agent === agent) {
        delete window.floorcraft
      }
    },
  }
}

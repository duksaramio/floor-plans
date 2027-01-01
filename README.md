# FloorCraft — Floor Plan Studio

Interactive architectural floor plan web application built with **React 19**, **Vite**, **TypeScript**, **`@ui-sdk/react` / `@ui-sdk/core`**, and **WebMCP** — deployed on Cloudflare Workers.

**Live:** [https://floorplan.duklee.net](https://floorplan.duklee.net)

## Features

- **Interactive 2D SVG drafting canvas** with synchronized rulers, toggleable grid, endpoint/angle wall snapping, auto-aligning doors & windows, resize/rotation handles, pan/zoom, and an interactive **Overview** minimap.
- **4 starter templates**:
  - *2,532 Sq Ft — 4 Bed, 4 Bath Ranch* (default)
  - *Blank Architectural Sheet*
  - *Modern 1-Bed Apartment*
  - *Open Office Studio*
- **Categorized symbol library** (Room Outlines, Doors & Windows, Countertops & Kitchen, Bathrooms, Beds & Living, Tables & Utility) with search, click-to-insert, and drag-and-drop.
- **Full `ui-sdk` editor chrome**: `Menubar`, `Toolbar`, `ToggleGroup`, `SegmentedControl` (`ft / in` ↔ `m`), `Resizable` 3-pane layout, `Accordion`, `ScrollArea`, `ColorPicker`, `Dialog`, `AlertDialog`, `Drawer`, `Popover`, `ToastRegion`, and keyboard shortcuts via `useShortcut`.
- **Multi-floor pages & layers**, full **Undo / Redo** history, `localStorage` persistence, **SVG / PNG / JSON export + JSON import**, and **Light / Dark / System** theming.
- **WebMCP & AI Agent support**:
  - Exposes `ui-sdk`'s `snapshot`, `query`, and `act` tools alongside 8 FloorCraft domain tools (`get_floor_plan`, `add_room`, `add_wall`, `add_opening`, `add_fixture`, `update_element`, `delete_element`, `set_floor_plan`) through `document.modelContext`.
  - Interactive **Confirm agent action** `AlertDialog` gates destructive operations (`Clear canvas`, replacing a non-empty plan via `set_floor_plan`).
  - Built-in **AI / WebMCP** right-side drawer with 4 runnable sample prompts, a JSON **Tool Tester**, and a live **Execution Log**.

## Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start local Vite dev server
npm test           # Run Vitest unit, UI, agent, and WebMCP tests
npm run lint       # Run oxlint
npm run build      # Typecheck (tsc -b) and build production bundle to dist/
npm run deploy     # Build and deploy to Cloudflare Workers (wrangler deploy)
```

## Notes

- Before using `ui-sdk`, follow the `ui-sdk` skill and read `node_modules/@ui-sdk/react/docs/llms.txt` (see [AGENTS.md](AGENTS.md)).
- Deployment configuration lives in [wrangler.jsonc](wrangler.jsonc) using Workers Static Assets with SPA fallback and observability logs/traces enabled.

# Plugin registration and boundaries

Optional workspace plugins extend the platform exclusively through the public SDK. Use this reference when structuring a plugin, registering pages and actions, or verifying dependency boundaries.

## Structure

Every plugin under `packages/plugins/<id>/` is self-contained:

| Path | Role |
| --- | --- |
| `plugin.json` | Declares `id`, `apiVersion`, `version`, `entry`, optional `stylesheet`, `pages`, `commands`, `actions`, `settings`, and `capabilities` |
| `package.json` | Uses scope `@lyrelabs/<id>` and defines `test` and `test:browser` scripts |
| `src/` | Implements plugin views and logic against `@lyrelabs/core/sdk/plugin-sdk/` |
| `styles/` | Holds plugin stylesheets loaded alongside the plugin |
| `tests/` | Stores plugin-owned unit, integration, contract (`tests/contracts/discovery.test.mjs`), browser, and fixture suites |
| `stage-ui.mjs` (optional) | Stages third-party UI bundles such as JupyterLite |

Application examples belonging to the owning app live centrally under `examples/apps/<app>/`.

## Registration and boundaries

`scripts/generate/generate-plugins.mjs` validates every `plugin.json`, emits typed loaders into `packages/plugin-host/generated.tsx`, and discovers directory contributions via `scripts/generate/generate-contributions.mjs`. `scripts/audit/check-plugin-boundaries.mjs` verifies that plugins never import private `src/` internals, `packages/plugin-host/`, or sibling plugins. Run `npm run test:absence` to verify operation with optional pages (such as Flows) and recipes removed, and run `npm run test:plugins` to execute full plugin suites in the workbench or registration checks in standalone apps.

## Link to a workspace page

Set `page` on any navigation action in `plugin.json` to a page ID owned by the same plugin so the host hides the action automatically whenever that plugin or page is unavailable (omit `page` for actions that run without navigating). Render registered slots with `PluginActionSlot`, inspect availability for companion controls with `usePluginActions(slot, resourceKind)` (such as pairing **Load IDE edits** with **Edit in IDE** in Flows), and read direct page destinations via `useWorkspacePages()`. Both hooks react live whenever enabled plugins change.

## Filter actions by project scope

Declare domain resources and their classifications inside a recipe, then bind plugin actions via `scopeResource` (`kind` and `id`) so the host checks both plugin enablement and project scope before showing shortcuts (for example circuit links and walkthrough targets share `kind: "flow-feature"` with `id: "electrical-circuits"`). Inside plugin code, guard single controls with `useResourceEnabled(kind, id)` and filter lists with `useProjectResources()`. Saved graphs and execution registries stay independent of scope filters so changing scope preserves existing work.

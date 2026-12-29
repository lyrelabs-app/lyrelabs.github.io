---
title: Project commands and visual feedback
---

# Project commands and visual feedback

The project command contract is the unified capability dispatcher used by Project Chat to inspect resources, run user-approved operations, and author project assets. Integration tests invoke this same dispatcher directly without fabricating synthetic UI state.

## Discover capabilities

Every command pairs an `action` identifier with an `arguments` object. Query the active catalogue first to discover available operations for the current project and enabled plugins:

```json
{
  "action": "core.workspace.list_capabilities",
  "arguments": {"query": "walkthrough"}
}
```

Inspect the full parameter schema for a specific action before calling it:

```json
{
  "action": "core.workspace.describe_capability",
  "arguments": {"id": "core.walkthroughs.publish_media"}
}
```

The dispatcher validates arguments against the schema and enforces active project scope, while Chat prompts the user for approval before invoking any protected or mutating operation.

## Edit questionnaires and participant settings

Find the saved form Flow with `core.flows.list_flows`, then call `core.flows.read_form` with its ID. Read large page lists in sections with `path` and `offset`. Submit the complete page list and the revision to `core.flows.update_form`. The editor and Chat use the same page compiler. Keep scene entity IDs for header images and viewers, and preserve each answer value when you edit its label.

Use `core.flows.read_participant_display` with a saved environment, circuit or CAD Flow ID to inspect the defaults for new participant views. To edit an existing experiment, supply its experiment Flow ID. Pass the returned revision and display to `core.flows.update_participant_display`. Experiment Flows also accept `attempts` and `instructions`.

For a custom grid, set `layout` to `grid` and supply `navigation.placements` in visible view order. Each rectangle uses zero-based `column` and `row` with positive `columns` and `rows` on a 24-column grid. Question viewers use the same rectangles in `viewerLayout`. Form fields use the existing one-based `grid` with `column`, `span`, `row` and optional `rows`. Set page or field `align` to `start` or `end` to follow the participant’s writing direction. Reopen the participant preview to verify the choices and schedule before sharing.

## Work with circuit and Modelica Flows

Call `core.flows.list_importers` to inspect enabled file extensions in the project, then pass an attachment ID (or both `filename` and `source`) to `core.flows.inspect_source` to preview generated blocks, notes, and extra analyses before calling `core.flows.import_source`, which stores one source revision and publishes all resulting Flows together.

### Preview a Modelica block

`core.flows.validate_modelica` runs translation with parameter overrides so callers can inspect output channels without mutating saved Flows:

```json
{
  "action": "core.flows.validate_modelica",
  "arguments": {
    "source": "model Bank parameter Integer n=2; output Real x[n](each start=1, each fixed=true); equation for i in 1:n loop der(x[i])=-i*x[i]; end for; end Bank;",
    "dimension": "n",
    "size": 4
  }
}
```

Pass `parameters` for additional named scalars, or supply `id`, `revision`, and `node` to preview a saved block alongside its connected inputs. To create or update a saved block, invoke `core.flows.save_modelica_block` with source text and a name (adding `id` and `revision` to insert into an existing Flow, plus `node` to update an existing block). At runtime, a wired File input overrides stored source text while Size and Parameters apply to that execution.

### Wire a circuit

When electrical circuits are enabled in project scope, the Environments plugin registers circuit authoring commands. Search parts with `environments.circuit_parts` (then query by `key` for pin names and parameters) and validate a proposed schematic with `environments.validate_circuit`, which automatically introduces electrical junctions wherever two unconnected terminals meet:

```json
{
  "action": "environments.validate_circuit",
  "arguments": {
    "name": "Resistive load",
    "parts": [
      {"ref": "V", "part": "physical.voltage", "settings": {"voltage": 5}},
      {"ref": "R", "part": "physical.resistor", "settings": {"resistance": 250}},
      {"ref": "G", "part": "physical.ground"}
    ],
    "wires": [
      {"from": "V", "out": "p", "to": "R", "in": "p"},
      {"from": "G", "out": "net", "to": "V", "in": "n"},
      {"from": "G", "out": "net", "to": "R", "in": "n"}
    ]
  }
}
```

Check `errors`, `missingInputs`, and `topology`, then commit the same payload via `environments.save_circuit` (local `ref` names are scoped to one call). Inspect saved schematics via `environments.list_circuits` and `environments.read_circuit` to obtain persistent node IDs, pin positions, edges, and revisions. When patching an existing circuit, pass a persistent node ID as `ref` without `part`, use `disconnect` for edge IDs, `remove` for node IDs, and query solver options through `core.flows.execution_profiles`. Open schematics with `environments.open_circuit` and attach a circuit Flow to an environment timeline via `environments.link_circuit` (passing `null` to unlink, and running `core.flows.run_flow` with `retainRun` enabled to populate timeline traces).

## Open a resource and inspect a view

Read a saved Flow and its revision with `core.flows.read_flow`, execute it through `core.flows.run_flow`, and inspect outputs via `core.flows.open_run`. Navigate to a registered page with `core.workspace.open_page`:

```json
{
  "action": "core.workspace.open_page",
  "arguments": {"page": "explore"}
}
```

From the full Chat page, navigation returns a clickable resource card so the user chooses when to leave the page, whereas from an overlay on another page it navigates directly. Query `core.workspace.list_views` to discover inspectable and capturable views along with their required resource schemas (obtaining valid dataset, record, or run IDs from project discovery or `core.workspace.list_workspace`), mount a view via `core.workspace.show_view`, inspect its structured state with `core.workspace.inspect_view`, and capture a visual PNG attachment when `canCapture` is true:

```json
{
  "action": "core.workspace.inspect_view",
  "arguments": {"id": "explore"}
}
```

```json
{
  "action": "core.workspace.capture_view",
  "arguments": {"id": "explore"}
}
```

Sending captured attachments to an external AI provider requires explicit data-sharing approval.

View inspection and capture do not provide an arbitrary mouse, keyboard, or playback remote control across every viewer. Use registered project commands for declared capabilities and ordinary workspace UI controls for interactive playback or scrubbing.

## Publish a walkthrough illustration

1. Inspect valid targets and schemas with `core.walkthroughs.describe`.
2. Load the current guide and revision with `core.walkthroughs.read` (or start from a new-file state).
3. Validate edits using `core.walkthroughs.validate` and persist them with `core.walkthroughs.save` using the expected revision.
4. Obtain an approved image, saved recording, or bounded frame-source attachment.
5. Attach media using `core.walkthroughs.publish_media` or render a saved presentation session via `core.walkthroughs.render_media`.

Both media commands enforce revision checks so concurrent edits are never silently overwritten. See [Author and publish project walkthroughs](project-walkthroughs.md) for full step and attachment schemas.

## Exercise the contract in a browser

The capture driver in `scripts/capture/native-publication.mjs` calls the compiled `ProjectChatCapabilities.execute` dispatcher directly. Capture plans invoke registered actions with `op: "command"` and optional `expect` assertions on scalar response fields:

```json
{
  "op": "command",
  "command": {
    "action": "core.workspace.list_workspace",
    "arguments": {}
  },
  "expect": {"page": "explore"}
}
```

Use semantic UI actions (clicks, keys, drags) whenever a guide needs to demonstrate a visible control or when an operation has no registered command. Both paths act on the same disposable browser project: the browser supplies raw frames while the native recorder tracks cursor events, focus regions, and notes, and the native publisher applies shared pacing and encodes the finished clip. Run a full local verification pass with:

```sh
npm run compile
npm run capture:doctor
npm run capture:docs:screenshots -- --only simulation-play --theme dark
npm run capture:docs:walkthroughs -- --only simulation-play --theme dark
npm run test:ui:walkthrough-zoom
npm run test:ui:command-feedback
```

The `simulation-play` scenario verifies command state, steps and plays the simulation transport, and publishes the recording through the walkthrough commands. Always inspect the rendered clip to confirm zoom settles before clicks and scene state remains readable afterward, tuning [capture timing options](documentation.md#adjust-the-walkthrough-pacing) without rewriting semantic steps.

<Walkthrough id="simulation-play" />

The command-feedback test exercises the full Chat dispatcher on a disposable project to open Explore and retrieve a real PNG attachment without sending data to an external provider. Whenever you add a new capability, define its schema and handler in the owning layer with tests covering validation, project scope, permissions, and return values, never adding capture-only backdoors or bypassing user approvals.

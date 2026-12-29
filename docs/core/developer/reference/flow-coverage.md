# Flow capability and ownership reference

Use this boundary guide to decide whether a new capability belongs in a Flow block, a viewer control, a domain recipe, or the platform orchestration layer so interactive and batch workflows share one implementation.

Across the workspace, recipe manifests declare 346 Flow node contributions across 107 recipe packages, alongside 46 workflows, 30 viewers, 87 annotators, 16 environment components, 6 simulation providers, and 5 execution toolchains. Viewers present data and emit structured observations without duplicating computation nodes.

## Execution and interaction boundaries

| Domain | Execution mechanism | Owning layer |
| --- | --- | --- |
| Media and scientific data | Typed media, signal, field, numerical, and artifact blocks | Domain recipes and shared codec/transform helpers |
| Recording and live acquisition | Stream, clock, observation, and replay blocks | Streaming adapters and recording providers |
| Analysis and models | Preprocessing, inference, training, and evaluation blocks | Model providers, recipes, and evaluation contracts |
| Environment and simulation | Environment graphs, input bindings, physics engines, and controller blocks | Environment editor, runtime, and provider contracts |
| IDE and notebooks | Tasks, callable task blocks, and typed ports | IDE plugin and shared execution service |
| Dataset processing | Batch Flow execution across collections | Dataset plugin and shared batch execution journal |
| Presentation and annotation | Viewport controls, drawing tools, timeline transport, and annotation schemas | Shared viewer, session, and annotation services |
| Project lifecycle | Storage backends, revisioned files, export/import, and permissions | Project, account, and workspace services |
| Chat and walkthroughs | Scoped authoring actions and registered walkthrough actions | Authoring contracts, project resources, and approval service |

Promote an operation to a Flow node whenever it is reusable and expresses clear typed inputs, outputs, and settings. Keep node logic decoupled from React views, use existing artifact contracts, and register it beside related domain nodes so interactive UI commands call the exact same execution interface. Selection state, keyboard focus, dock geometry, zoom level, permission modals, and CRUD forms belong in views and services, outside Flow graphs.

## Media analysis

The media transformations recipe provides image editing, frame extraction, audio editing, waveform rendering, and video transforms, including the image intensity histogram block (with optional comparison input against an original source). That block emits a primary Plotly figure alongside a structured bin table reporting percentages of non-transparent pixels in encoded luminance or RGB channels (intended for relative image comparison rather than calibrated radiometry). It reuses the shared image decoder, pixel budget, bounded canvas strip reads, and cancellation signals, as demonstrated in the photographic inspection example.

Non-destructive presentation effects, crops, and animations stay inside shared session composition services so the media editor remains an interactive authoring surface while export renders the final composition. Where reproducible batch rendering is needed, expose the same composition renderer through standard media artifact contracts.

## Review checklist

Before introducing a new execution path, check the existing node and artifact registries for reusable blocks and share data adapters with current viewers. Prioritize primary visual outputs for preview panels while keeping structured tables or artifacts wired for downstream blocks, and test every operation both through its Flow contract and through any interactive UI that calls it.

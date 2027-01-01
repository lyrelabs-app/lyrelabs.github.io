# Workspace architecture

An IDE script and a Flow block can run the same file. Both submit the saved project revision to the Core task runner. The runner checks the requested toolchain against the registry and starts the selected browser worker or contacts a paired Chelys host. Results return to the project that started the run.

[![IDE and Flow requests use one task runner, which selects a browser worker or a Chelys service.](/img/architecture/workspace.png)](/img/architecture/workspace.png)

[Edit the execution diagram in draw.io](/img/architecture/workspace.drawio)

## Compose a workspace

The `lyrelabs` workspace combines Core, nine application packs and the examples in `examples/apps/<app>/`. Each application selects its pages, account modes, languages and theme in `lyrelabs.app.ts`. It exports reusable features in `lyrelabs.pack.ts`. When you combine packs, the host application sets the branding and deployment policy.

Keep sibling checkouts side by side and build the workbench with `npm run build:local`. Inside `lyrelabs.packs.json`, pack sources accept npm semver ranges, tagged GitHub references, or local `file:` paths, with `--local` activating declared `localOverride` directories. Before staging files, the CLI validates each pack's package name, version, and compatible core range.

| Repository | Primary contributions |
| --- | --- |
| `core` | Project shell, accounts, storage services, Flow engine, base IDE, Chat, Explore, Sessions, Flows, SDKs, layouts, and palettes |
| `texlyre` | Publication providers, bibliography tools, document viewers, and writing language integrations |
| `codelyre` | Development tasks, notebooks, debuggers, and language runtimes |
| `data` | Datasets, media editors, and signal viewers |
| `mlyre` | Models, Evaluation dashboards, inference, training, and authored speech/conversation studios |
| `scilyre` | Scientific viewers and spatial data tools |
| `cadlyre` | Parametric CAD editing and geometry viewers |
| `circlyre` | Circuit schematics, netlist/model importers, and physical/numerical solvers |
| `simlyre` | Interactive scenes, robotics replay, and physics simulation |
| `explyre` | Experimental protocols, PsychoPy import, and Chromium extension entry points |
| `examples` | Centralized versioned example catalogues (`apps/<app>/`), templates, and catalogue validator |
| `lyrelabs.github.io` | Centralized documentation portal (`docs/<app>/`), Plotly benchmarks, and offline downloads |
| `chelys-recipes` | Unified Chelys recipe registry (`recipes/<app>/`) for remote endpoints, typesetters, LSPs, and agents |
| `lyrelabs` | Full workbench composition profile and cross-pack integration tests |

For deployment profiles and UI theming, read [Accounts and guest sessions](authentication.md) and [Layouts and palettes](themes.mdx).

## Network services

Two collaborators can edit a document and request a build through different connections. WebRTC peers use signaling to find one another, then exchange project changes directly. If the project uses WebSocket, the Yjs relay distributes those changes. The repository proxy handles archive imports, and BusyTeX requests missing packages from the configured TeX server.

[![Browser connections for collaboration, repository imports, remote execution and TeX packages.](/img/architecture/infrastructure.png)](/img/architecture/infrastructure.png)

[Edit the network diagram in draw.io](/img/architecture/infrastructure.drawio) · [Service configuration](https://github.com/lyrelabs-app/infrastructure#start-a-local-installation) · [Chelys service connections](chelys.md)

## Find the implementation

| Directory | Responsibility |
| --- | --- |
| `src/` | Project and account scopes, data/session stores, Flow executor, shared viewers, annotations, and capability dispatch |
| `packages/recipes/` | Domain-owned Flow blocks, viewers, analyses, and execution providers |
| `packages/plugin-sdk/` | Public TypeScript API surface for optional workspace plugins |
| `packages/plugin-host/` | Plugin registration, page mounting, and generated host bindings |
| `packages/plugins/` | Optional workspace pages, editor extensions, and domain tools |

Define shared data and rendering interfaces in `core`. Implement domain features in the pack or recipe that declares them. Plugins can import their own files and the public `@lyrelabs/core/sdk/...` modules. Run `npm run lint:plugin-boundaries` to check these imports.

## Register capabilities at build time

Recipes declare capabilities in `recipe.json`, and plugins declare pages, commands, actions, settings, and capabilities in `plugin.json`. After modifying any manifest, run `npm run generate` so the CLI rebuilds typed registries and SDK host bindings inside `.lyrelabs/generated/`. The next build replaces this directory, so edit the original manifests in the pack repository.

## Preserve project scope

Workspace pages share project-scoped selection, view state, and run status. Turning off the Flows plugin hides the graph canvas while keeping the Flow executor and saved graphs active for other pages. Pass the project ID to each lookup and asynchronous task. When the user switches projects, cancel outstanding requests and discard late responses.

Project Chat validates calls against the capability catalogue and authoring schemas extracted by `scripts/generate/generate-authoring-contracts.mjs`, and integration tests invoke the same `ProjectChatCapabilities.execute` dispatcher directly. Mutating actions go through the standard chat approval gate.

## Keep execution and presentation separate

Flow and task services store run state and results. Viewers display those results and report user actions through typed interfaces. Custom web components bundle revisioned HTML, CSS, and JavaScript inside an isolated preview iframe, exchanging messages with typed Flow ports only across the validated bridge. Read [Execution](execution.md) for backend lifecycles, [Data and storage](data-and-storage.md) for byte ownership, and [Project walkthroughs](project-walkthroughs.md) for publication and capture contracts.

### Expose settings in Explore

A Flow node lists the settings available in Explore in its `explore` field. For example, `"explore": {"gain": {"min": 0, "max": 2, "step": 0.1}}` exposes a gain control. Omit a key to keep that setting private to the editor. The inspector derives number fields, switches, and choices from the block defaults and setting controls. A project can narrow the block limits.

Live capture reads the latest settings between packets and keeps the previous packet’s feedback. A block that reads its settings in `execute` needs no separate live handler. Keep input selection, service bindings, and scheduling in the run setup. For continuous audio, use an `AudioParam` with the same name as the setting. A worklet receives a choice as its zero-based index and a switch as zero or one.

When several blocks share one audio processor, return `bind(block)` with the processor. The binding declares the live fields and applies validated settings. For example, CircLyre recalculates the circuit coefficients outside the audio thread and transfers them to the running worklet. The solver keeps its capacitor voltages and inductor currents between updates.

Explore can repeat a completed calculation when all blocks meet the existing pure sampled or parallel execution contracts and the Flow requires no external inputs, feedback, or execution profile. Preview changes leave the archived result intact.

### Share live media

Use `publishMedia` and `mediaSubscriber` in `src/streaming/broadcast/session.ts` for a single publisher and viewer. Supply a private channel for each subscription. The producer receives the requested quality limits and an abort signal. It can return a camera, display or processed `MediaStream`. Release tracks created for the subscription when the signal fires. Leave devices owned by Explore running.

The experiment adapter captures only the participant’s task surface. It paints the visible layout and media layers locally and sends the resulting video track. Text input values, file pickers, embedded frames and editable code are excluded from this capture. Shared code follows its own collaboration policy.

Peers exchange signaling messages and transfer references in the invitation room before opening a separate WebRTC connection for media. Participant activity and multiplayer state use a separate data channel. Each peer receives the latest state when its channel opens. The optional WebSocket adapter uses an encrypted topic on the configured signaling service. The receiver acknowledges progress and discards incomplete video sequences before requesting a fresh stream. Keep recording and final session delivery independent of the monitor.

Chat attachments and saved Flow collections use content hashes and chunked file transfer. Experiment versions and session returns also use the storage protocol. A WebSocket project can use authorized project storage or request verified ranges over the encrypted relay. Keep revision checks and live data subscriptions separate.

For project calls and link sharing, pass a connected acquisition to `publishInput`. The Chat and Explore controls use the same provider and source picker. Project awareness advertises available feeds and call invitations. Each broadcast has a separate key and a subscription per viewer. The configured signaling service handles discovery, including for standalone links. Media and sensor samples stay out of the project document.

WebRTC negotiates each viewer’s bitrate and frame rate within the selected quality limits. The WebSocket relay uses receiver acknowledgements to pace video frames before encoding. It keeps the frame size fixed for each subscription. Separate VP8 and Opus tracks share one MediaSource clock so pacing changes leave audio continuous. If the queue fills, the viewer resubscribes for a fresh keyframe. WebSocket video requires VP8 WebM recording on the sender and Media Source playback on the receiver.

Use `connectInputSource` with the `broadcast` source type to consume a feed. It supplies the ordinary acquisition bindings for video, audio and typed packets. Keep link credentials in the active connection and persist only the device configuration. Experiment monitors and local inputs share one upstream subscription per invitation. Disconnecting a viewer releases its subscription without stopping the source.

### Broadcast a workspace page

The workspace marks the active page with `data-broadcast-page`. The broadcast provider resolves that element inside the workspace and gives `surfaceSource` a silent capture target. It stops capture when the page changes. Keep sensitive content outside the target or mark its container with `data-private` before rendering. For a canvas with sensitive pixels, exclude the whole canvas.

The sender reuses one rendered surface across viewers. Layout changes invalidate the display list. Moving images and canvases can update between layout changes. Each paint completes before the next starts, and the scheduler reduces the capture rate when rendering takes longer. Monitor input latency and delivered frames separately, since a responsive workspace can still have a slow network feed.

Each viewer renews its subscription every three seconds. The publisher releases an inactive subscription after fifteen seconds at the next renewal check. A returning viewer negotiates again when the publisher creates a new subscription. Only a deliberate end to the broadcast closes the remote view. Viewers discard missed frames and resume live playback.

Run `tests/browser/media/project-broadcast.browser.mjs` from the composed workspace to check independent viewers, audio, sensor packets and recovery after twenty seconds offline. The test keeps the video element mounted and checks for advancing playback on both transports. Use `tests/browser/media/live-broadcast.browser.mjs` to check experiment playback and receiver backpressure.

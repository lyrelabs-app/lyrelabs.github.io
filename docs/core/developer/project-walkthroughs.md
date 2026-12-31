# Author and publish project walkthroughs

Walkthroughs are ordinary revisioned project resources shared by the in-app editor, Project Chat, example projects, and documentation capture scripts. Automated capture is an integration test of that shared platform pipeline and reuses the same rendering path.

## Understand the guide contract

A project stores walkthroughs inside a file project named `walkthrough`: the initial guide is stored at `walkthrough.json`, extra guides are stored under `guides/<id>.json`, and an optional `walkthrough-main.json` (for example `{"path":"guides/intro.json"}`) selects which guide opens automatically on first visit. Without `walkthrough-main.json`, `walkthrough.json` wins, followed by the first remaining guide. Keeping paths fixed across main-guide changes preserves references and per-reader progress. Version 1 manifests specify a title, optional `autoOpen`, and between 1 and 24 steps:

```json
{
  "version": 1,
  "title": "Inspect the result",
  "autoOpen": true,
  "steps": [{
    "id": "open-results",
    "title": "Open Explore",
    "text": "Open the source and inspect its active result layer.",
    "presentation": "spotlight",
    "target": "navigation.explore",
    "action": {"kind": "page", "page": "explore", "label": "Open Explore"}
  }]
}
```

Each step defines a stable `id`, plain-text instructions, and an optional project-local PNG, JPEG, WebP, GIF, MP4, or WebM illustration (with playback controls, muted autoplay, and looping for video). Modal steps introduce concepts or workflows, while spotlight steps highlight a live registered UI element without blocking interaction.

| Action kind | Behaviour |
| --- | --- |
| `page` | Navigates to an installed workspace page |
| `download` | Opens a user-clicked HTTPS download link |
| `link-native` | Prompts for a local file or folder matching a validated native dataset schema |
| `open-linked` | Opens the first indexed record from an earlier link step |

Direct actions never trigger silent imports, arbitrary script execution, or automatic file permissions. Always pair a direct action with clear instructions showing how to complete the step through standard UI controls, and set `optional: true` when a step may be skipped safely. Progress is stored locally per account, project, and guide path, reconciled by step ID after edits, and omitted from exported archives. <UIPath path="Skip for now" /> preserves progress, while <UIPath path="Don't show again" /> disables auto-open.

## Use semantic targets

Registered spotlight targets come from `src/projects/walkthrough-targets.ts` and plugin page manifests, attached via `data-walkthrough-target` on the visible owning element. Always reference stable semantic IDs in walkthrough manifests and avoid pixel coordinates, translated labels, and CSS selectors.

In capture plans, address controls through `target: {"id":"navigation.explore"}` or `target: {"control":"viewer.primary"}`, adding `key` for repeated entities and `within` for nested scopes (such as `{"control":"flow.preview-expand","within":{"control":"flow.block","key":"tracking"}}`). Accessible native controls can also be targeted via `role` plus locale-resolved `label` or `message`, reserving `content` or `contentContains` for authored data values like filenames. Setting `ready: true` on a render surface waits for live media or finished graph layout. `npm run capture:audit` rejects raw CSS selectors, child selector strings, and untyped text matches in production plans, and project setup always resolves immutable catalogue IDs instead of display titles.

For translated labels with placeholders, pass the values in `args`. The target `{"role":"textbox","label":"Prediction {{0}} JSON","args":[1]}` finds the first prediction field in the capture language. When an action reloads the workspace, set `waitAfter` to a target on the next page so recording resumes when that control appears.

## Invoke the same commands as Chat

Walkthrough authoring is exposed in the core capability registry and executed via `ProjectChatCapabilities.execute`:

| Command | Purpose |
| --- | --- |
| `core.walkthroughs.describe` | Returns valid targets, manifest template, and supported action kinds |
| `core.walkthroughs.read` | Reads a walkthrough manifest alongside its current revision |
| `core.walkthroughs.validate` | Validates a candidate manifest without saving |
| `core.walkthroughs.save` | Persists a validated guide checked against an expected revision |
| `core.walkthroughs.render_media` | Renders a saved presentation session or Explore edit and attaches it |
| `core.walkthroughs.publish_media` | Publishes an approved image or bounded frame-source attachment and optionally binds it to a step |

After reading a guide and acquiring an approved source asset ID, attach published media like this (omitting `stepId` and `revision` returns a standalone attachment instead):

```json
{
  "action": "core.walkthroughs.publish_media",
  "arguments": {
    "sourceAssetId": "approved-attachment-id",
    "options": {"quality": "high"},
    "stepId": "open-results",
    "revision": "current-revision"
  }
}
```

Both media commands validate scope, options, size budgets, and revisions to prevent overwriting concurrent edits.

:::warning
Walkthrough commands never grant screen, device, or account permissions or initiate screen sharing. Interactive capture always requires an explicit browser picker selection by the user, and Chat follows standard approval policies.
:::

## Capture publication media

The web application records events, composes and frames each image, encodes video with WebCodecs on a fixed clock and combines the streams into WebM. The external capture runner provides only a disposable browser profile, semantic user gestures, timing hints, and raw high-density stills or compositor frames, importing the compiled app modules to submit real project commands against a disposable guide. Pre-login screens such as sign-in and gallery views lack a project scope and invoke the identical application publication service directly.

Frame-source attachments use `application/x-lyrelabs-presentation-frames`: a little-endian 32-bit JSON manifest length, a version 1 manifest (`fps`, `track`, `sizes`), and sequential encoded frames (PNG by default, or WebP/JPEG via `encoding`), where zero-length frames repeat the prior frame. This transient interchange format respects standard source budgets and is never persisted inside projects. The browser writes WebM directly, while FFmpeg verifies decode integrity and extracts posters.

## Create automated capture plans

1. Build the application and stage any runtime engines or viewers required by the example.
2. Add the versioned walkthrough source under `examples/apps/<app>/sources/walkthrough-<id>/<version>/` alongside its `<project-id>.capture.json` plan, binding `stepId`, output `path`, and descriptive `alt` text (one clip per step).
3. Reference an existing shared scenario by ID or write a declarative sequence performing an authentic task (running a Flow, manipulating a 3D scene, or replaying telemetry) and waiting for visible output.
4. Set `motion: true` and explicit holds on dynamic scenes so the runner samples real compositor frames against wall time and each clip stays focused on one task at normal playback speed.
5. Record, inspect the rendered media, and package the illustrated copy.

To scroll over a preview, use `"op": "scroll"` with a semantic `target` and a nonzero `deltaY` in pixels. Positive values scroll down and negative values scroll up. For a paged preview, send one wheel event per slide and set `motion: true` during the hold to record animated content.

For simulations, wait on `{"control": "viewer.surface", "ready": true}` so both renderer readiness and drawable pixels are verified. Prefer semantic control IDs and stable option values over translated labels so plans run identically across languages, use standard camera tracking controls when objects move out of frame, and drag `transport.position` past stationary intros before pressing Play with `motion: true`.

```sh
npm run capture:doctor
npm run capture:examples -- --list
npm run capture:examples -- --project photographic-inspection-starter
npm run capture:examples -- --package-only --project photographic-inspection-starter
```

Package-only runs assemble clips from `.lyrelabs/captures/walkthroughs/` into illustrated archives under `.lyrelabs/captures/projects/` within normal file-project size budgets without re-encoding or modifying canonical archives (failing on missing clips unless `--allow-partial` is passed). Shared scenario IDs let one capture plan feed both example walkthroughs and the [documentation portal](documentation.md).

### Replay recorded inputs

A clip can supply a recording through a camera, a microphone or the Explore file picker. The hand control walkthrough uses a video of someone counting on their fingers. Chrome sends the frames through the camera interface, so the project runs hand tracking and joint mapping during capture. The speech walkthrough uses the same approach with a LibriVox reading.

Use `--download-inputs` on the first run to cache the selected recordings. The vehicle walkthrough downloads a 1.32 GB MCAP file. Subsequent runs verify the cached files against the SHA-256 digests in the plans. Set `LYRELABS_CAPTURE_CACHE` to change the default directory at `$XDG_CACHE_HOME/lyrelabs/capture` or `~/.cache/lyrelabs/capture`.

```sh
LYRELABS_CAPTURE_HEADED=1 LYRELABS_CAPTURE_GPU=hardware npm run capture:examples -- --project athlete-starter --theme dark --download-inputs
```

Set the clip’s `input` fields to `kind` (`camera`, `microphone` or `file`), `name`, `url` and `sha256`. For camera and microphone inputs, use `start` and `duration` in seconds to select an excerpt. Set `square` to `true` for a centred square camera crop. For file inputs, add a `file` setup action targeting `viewer.file` and omit its path. The runner supplies the verified local path.

Credit the recording and link its licence in the guide. The original file stays in the cache. For a microphone clip, connect the microphone during setup and allow enough time in the excerpt for model loading and playback. The runner records the active test microphone alongside the workspace and encodes the audio as Opus. Select <UIPath path="Play" /> to hear the recording. Silent clips play automatically.

Set `webgpu: true` on clips that need GPU inference. In hardware mode the runner checks for a WebGPU adapter after navigation. On Linux with X11 it enables Vulkan for inference and keeps OpenGL for screen capture.

### Configure a readable clip

Set presentation defaults at the plan level and override individual clips as needed:

```json
{
  "stepId": "play",
  "path": "interface.webm",
  "alt": "The simulation advances as the agent moves across the grid.",
  "scenario": "simulation-play",
  "presentation": {
    "frameRate": 60,
    "strength": 1.8,
    "pacing": {
      "preClick": true,
      "leadMs": 2200,
      "lingerMs": 1200
    }
  }
}
```

Use `focus: false` to stay in overview framing during transitions, `hold` to extend reading time without shortening pre-click dwell, `motion: true` for compositor streaming during dynamic updates, and `motionBefore: true` when a live simulation must keep moving during pointer approach and pre-click dwell (such as clicking Pause). Scripted frame sources mark themselves as pre-paced so the publisher avoids inserting duplicate pauses, while silent interactive recordings receive non-destructive output-time pre-click holds and audio recordings keep original timing. Each generated clip stores an adjacent profile and digest so `--skip-existing` reuses only exact matches.

### Maintain a canonical example guide

Canonical project archives hold written steps only, while illustrated builds attach rendered media separately. After editing a guide in `examples/apps/<app>/sources/`, update its canonical archive via the source-only packager:

```sh
npm run generate
cd .lyrelabs/generated
python3 scripts/examples/projects/package-walkthroughs.py --source-only --project photographic-inspection-starter
```

Copy the refreshed archive back into `examples/apps/<app>/projects/<id>/<version>/`, update byte size and SHA-256 metadata via `npm run build:api` in `examples/`, and verify with `npm test` before committing. Illustrated archives stage automatically only while their source archive, guide, and capture plan digests still match.

## Work with appearance variants

Capture appearance variants under real themes and installed locales. Canonical dark-English paths remain at the archive root for compatibility, while extra variants are stored at `variants/<theme>/<language>/<media-path>`, with the player selecting an exact match before falling back to a compatible theme or canonical asset. Author-written project text stays separate from UI translation catalogues, and partial preview locales must never be labelled as fully translated.

## Record and edit inside the application

The in-app editor captures stills, video, or imported media through the shared input source manager: display capture prompts via the browser picker, while project views, cameras, microphones, network streams, and recorded channels reuse existing connectors and session storage. Capture controls hide before recording starts and pause when reopened. Presentation edits adjust focus windows, callouts, frame rate, and pacing non-destructively using the same output clock as native publication, while Explore composition edits save a revised illustration and source-session link through the revision-checked writer.

## Link device originals

<UIPath path="Link device file" /> in Explore and Datasets shares the same read-only native dataset mount as walkthrough actions, exposing scoped byte-range readers and metadata indexes without copying multi-gigabyte files. Snapshot tokens detect routine modifications without acting as cryptographic digests or write grants. CSV/TSV tables stream by page, local media plays directly, PDFs issue range requests, and MCAP files read summary indexes (or scan metadata) and decompress chunks within bounded buffers while failing explicitly on unsupported codecs and preserving recorded local coordinate frames for point clouds. Linked sessions store locators to the original file (requiring renewed permission on reconnect), and project ZIP device-reference exports preserve compatible native schemas while full review evidence requires full export. Automated regression tests verify large-file paths using bounded virtual fixtures and compressed chunks without bundling multi-gigabyte external bags.

## Presentation and UI integration

Modal steps use the shared `Modal` component, spotlight steps render inside a non-modal viewport overlay, and header actions open dialogs in a stable portal outside responsive action slots so chevrons, presentation controls, and layouts stay uniform across the app.

### Reuse a published example in the documentation

Run `npm run capture:reuse-example-media -- --dry-run --project <project-id>` to check whether an example clip matches a documentation scenario across checkpoint, action sequence, entry stage, presentation pacing, and quality. Existing complete clips are preserved by default unless `--replace` is passed after manual review. Viewer rendering stays decoupled from capture: mesh renderers reallocate buffers only when dimensions or pixel density change, and simulation views reuse existing drawables across state snapshots so no capture-only GPU path is needed.

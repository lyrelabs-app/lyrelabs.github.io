# Build, test and validate changes

Use Node.js 24 or later. Run `npm run build:local` inside `lyrelabs/` for the full workbench (with `LYRELABS_USE_LOCAL_PACKS=1` for sibling checkouts) or `npm run build` inside any standalone application after editing source files. Invoke direct `node tests/...` or `node scripts/...` paths from `.lyrelabs/generated/` after a build, and use the full workbench tree whenever a test spans multiple packs or the combined gallery. For workspace UI, layout, or rendering edits, run the matching Chromium browser suites.

## Repository layout

| Path | Responsibility |
| --- | --- |
| `src/` | Shared core runtime |
| `packages/recipes/<id>/` | Domain recipes and manifests owned by the pack |
| `packages/plugins/<name>/` | Optional workspace plugins and plugin-local tests |
| `packages/plugin-sdk/`, `packages/plugin-host/` | Plugin public SDK and host bindings |
| `packages/lyrelabs-sdk/` | Public JavaScript/TypeScript and Python SDK |
| `assets/application/` | Static branding assets staged into `app/assets/` |
| `../examples/apps/<app>/` | Centralized versioned projects, datasets, environments, evaluations, imports, sessions, and walkthrough sources |
| `../lyrelabs.github.io/docs/<app>/` | Centralized user guides, developer docs, benchmarks, and `docs.manifest.json` |
| `scripts/` | `pm.mjs` plus `cli/`, `audit/`, `browser/`, `build/`, `capture/`, `docs/`, `examples/`, `generate/`, `i18n/`, `maintenance/`, `numerical/`, `release/`, `runtime/`, and `test/` |
| `tests/` | `unit/`, `integration/`, `contracts/`, `examples/`, `browser/`, `acceptance/`, `fixtures/`, and `helpers/` |

## Test naming and runner

Keep every test beside the code that owns its contract: shared platform suites and test utilities belong in `core`, plugin tests belong inside `packages/plugins/<name>/`, application tests are in each app's `tests/`, and multi-pack integration suites are in `lyrelabs/tests/`. For instance, `circlyre` owns Modelica solver tests, while `lyrelabs` verifies the handoff between CircLyre and CodeLyre's Octave runtime. During composition, the CLI mirrors tests into `.lyrelabs/generated/tests/`, logs ownership in `.lyrelabs/generated/composition.json`, and aborts on duplicate paths. Always edit test files in their owning repository using imports relative to the composed tree.

In a standalone app, `npm test` runs local unit, integration, and contract tests together with shared checks for profiles, plugin registration, navigation, and Flow execution (`npm test -- --list` prints the active selection, and `npm test -- --match modelica-events` filters by name). In `lyrelabs`, `npm test` aggregates suites from every installed pack alongside cross-pack tests. From `core`, run `npm run test:install -- ../texlyre` to verify clean installation and tests from packed tarballs.

- Node suites (`unit`, `integration`, `contracts`, `examples`) follow `tests/<suite>/<domain>/<feature>.test.mjs`
- Browser suites follow `tests/browser/<domain>/<feature>.browser.mjs`
- Acceptance suites follow `tests/acceptance/<feature>.acceptance.mjs`
- Shared helpers are located in `tests/helpers/*.mjs` (`stylesheet.mjs`, `plugin-discovery.mjs`, `browser-module-loader.mjs`, CDP runners), `tests/helpers/*.cjs` (browser test helpers), and `tests/helpers/python/*.py`

## Common commands

| Command | Purpose |
| --- | --- |
| `npm run generate` | Builds configuration, recipe, plugin, theme, and authoring contract registries |
| `npm run lint:check` | Runs generation, plugin boundary validation, and Biome lint/format checks |
| `npm run typecheck` | Typechecks app and pack declarations alongside composed sources |
| `npm run build` | Stages assets, compiles core, bundles UI, and writes `dist/web` (use `npm run build:full` in `lyrelabs` to include `dist/extension`) |
| `npm test` | Runs Node test suites for the active application |
| `npm run test:plugins` | Verifies plugin registration in standalone apps or runs full plugin test suites in the workbench |
| `npm run test:all` | Runs both application and plugin suites |
| `npm run test:browser` | Runs navigation or cuboid smoke tests (`-- --list`, `-- --match <path>`, or `-- --all` for full root suites) |
| `npm --prefix .lyrelabs/generated/packages/plugins/ide run benchmark:editor` | Measures [typing and scrolling latency](execution.md#preview-navigation) on 30,000-line files with and without tracked edits |
| `npm run test:browser:ide` | Verifies IDE layouts, explorer actions, and notebook execution |
| `npm run test:browser:publication` | Verifies document compilation, [browser LaTeX](testing-publication.md#deploy-busytex-for-browser-compilation), Flow settings, and notebook exports |
| `npm run clean:cache` | Clears `.cache/`, `dist/`, and local staging outputs while preserving the shared user cache |

## Check offline access

Run `node tests/browser/platform/offline-access.browser.mjs` to exercise network modes, cancelled downloads, worker fetches, range reads, and cold-start recovery. See [Offline typesetting](testing-publication.md) for testing BusyTeX and Typst behind the production service worker.

## Check file compatibility

Run `npm run docs:benchmarks -- --list` in any app or the workbench to view registered suites, and run `npm run docs:benchmarks` (adding `-- --browser` for live preview checks) to execute them. The initial run caches public test files locally, after which `-- --offline` or `LYRELABS_COMPAT_CACHE` reads from the cache only.

Each app declares its `benchmarks` inside `lyrelabs.github.io/docs/<app>/docs.manifest.json`: `imports` lists adapter suites under `scripts/docs/compatibility/`, `viewers` groups declare titles, formats, fixture JSON inventories, and readers under `scripts/docs/viewers/<app-id>.mjs` (with optional `<app-id>-sample.json` public surveys), and `reports` maps generator scripts under `scripts/docs/` to Markdown/MDX outputs under `developer/reference/`. Filter runs with `--compatibility-only`, `--viewers-only`, `--suite=circuits`, `--report=physical`, or `--browser --viewer-group=geometry`. Standalone runs refresh only their own chapters, whereas a full workbench run updates shared summary pages too.

### Verify viewer references

Standard viewer benchmarks verify source bytes and summary checksums pinned in `scripts/docs/viewers/manifest.mjs`. To cross-check those reference values independently with Python libraries, populate the cache via `npm run docs:benchmarks -- --viewers-only --browser`, then run the verifiers from `.lyrelabs/generated/` inside an isolated Python environment (with `ffprobe` on `PATH` and WebGL 2 plus H.264/AAC browser decoders for the full suite):

```sh
python -m pip install numpy==2.3.5 nibabel==5.5.0 astropy==8.0.3 biopython==1.89 trimesh==5.2.5 assimp_py==1.2.0 vtk==9.7.2 usd-core==26.11 plyfile==1.1.5 gemmi==0.7.5
python -m pip install Pillow==13.0.0 PyMuPDF==1.26.6
python scripts/docs/viewers/verify.py
python scripts/docs/viewers/verify_documents.py
python scripts/docs/viewers/verify_media.py
```

Each verifier processes one fixture at a time in a temporary directory, checks SHA-256 digests before loading, recomputes geometry or document summaries (including direct face counts on AMF volumes and instanced glTF meshes), and leaves caches and manifests unmodified. Domain-specific suites are documented in [experiment replays](testing-experiments.md), [model checks](testing-models.md), [CAD imports](testing-cad.md), and [media playback](testing-media.md).

## Documentation and capture tests

See [Build the documentation](documentation.md) for portal builds and media capture, and run `npm run capture:audit` to validate capture plans, semantic targets, and indexed media.

## Review responsive controls

Run `npm run test:ui:layout` to check field widths and alignment, then measure compiled surfaces across themes and viewport sizes:

```sh
npm run audit:ui-layout -- --output test-artifacts/ui-layout --theme both
npm run audit:ui-layout -- --shot ide-workspace --shot flow-canvas --resize 720x870 --resize 390x844
npm run test:ui:walkthrough-zoom
```

Select shots from `scripts/docs/user-guide-captures.json` with `--shot` and add viewports with repeated `--resize` flags. Inspect both rendered screenshots and `results.json` for clipped labels, mismatched control widths, or horizontal overflow, and verify interactive controls in Chromium.

## Pre-submission checklist

Run the unit and integration tests for the components you changed. For interface or renderer changes, run the relevant Chromium checks. Verify any storage, execution or permission contracts you changed. For documentation changes, run `npm run typecheck`, `npm run build` and `npm run test:browser` in `lyrelabs.github.io/`. Keep logs for skipped or failing checks.

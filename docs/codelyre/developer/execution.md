# Execution and backends

Flows, development tasks, model inference, policy training, and native endpoints all execute through declared backend contracts. Each backend implements the concrete computation while the platform manages project scope, worker lifecycles, artifacts, and user approvals.

## Select a browser toolchain

Browser runtimes execute inside isolated Web Workers or sandboxed iframes using verified assets staged under `app/vendor/` at build time.

| Language or workload | Owning recipe | Browser runtime |
| --- | --- | --- |
| JavaScript | `lyrelabs.development-javascript` | Isolated worker and Acorn parser |
| TypeScript | `lyrelabs.development-typescript` | Transpiler and worker |
| Python | `lyrelabs.development-python` | Pyodide 0.27.7 |
| R | `lyrelabs.development-r` | webR with isolated R session and notebook graphics |
| Julia | `lyrelabs.development-julia` | Keno and Whisk for Julia source, WasmGC for precompiled functions |
| GNU Octave | `lyrelabs.development-octave` | xOctave 11.3.0 full and channel builds |
| Neural training | `lyrelabs.continuous-learning` | ONNX Runtime Web / WebGPU and worker |

Every task declares typed inputs, outputs, runtime constraints, and settings independently of the UI so direct IDE runs and Flow blocks share one contract.

## Register a document compiler

Implement the `Compiler` interface from `core/src/publication/types.ts` and export metadata plus the compile function from a `*.provider.ts` entry. TeXlyre organizes each provider and its workers inside its own directory under `texlyre/packages/publication-engine/`, registering directories in `compilers` inside `lyrelabs.pack.ts` and matching the `compiler` ID in `downloads.json`. Hosts narrow installed providers through `enabledCompilers` in `lyrelabs.app.ts`, and `npm run compile` builds the active catalogue. Declare stable IDs, accepted extensions, notebook cell aliases, output formats, default fields, and visibility rules.

The IDE, Evaluation, and Flow inspectors render controls from this single declaration. Each compile invocation receives an immutable project snapshot, relative entry path, target format, options, log callback, and `AbortSignal`, returning a named `Blob` with MIME type plus optional sidecar artifacts and multi-page preview images. Keep engine binaries outside UI chunks and terminate workers immediately on cancellation. Account-provided remote services expose `discover` and `watch`, verify target hosts before sending snapshots, discard cached sessions when account, project, or service changes, and keep credentials out of saved Flow definitions.

### Editor navigation

`pageNavigation` in the plugin SDK binds page-owned routes into workspace history while keeping page selection and project fragments inside the shell. `workspace/editor-address.ts` serializes file project IDs, relative paths, split pane groups, and one-based cursor selections without including file bytes or secrets. Restore project roots before applying selections, recheck addresses after asynchronous loads, preserve dirty drafts across visits, and cancel stale restores when a newer visit arrives. Verify history, reload, and delayed transfer handling with `node packages/plugins/ide/tests/browser/navigation.browser.mjs`.

### Editor languages

Add language support under `packages/ide-editor/contributions/languages/<id>/` with extensions declared in `contribution.json`, lazy grammar imports exported from `index.ts`, and toolbar wrappers in `LanguageTools.wrap` (the shared toolbar handles selections, undo and overflow). Whole-file formatters implement `LanguageTools.format(source, options)` with `formatter` metadata (default line width, indent width, tab support, and provider options exposed automatically in **Source** and **Settings**). Run WebAssembly formatters in `format.worker.ts` via `workerFormatter`, stage modules and licences in `scripts/build/vendor.mjs`, return formatted text without mutating editor state directly (so selections and review anchors remap accurately), and verify with `node tests/browser/authoring/editor-languages.browser.mjs`.

Define `outline` patterns with a named `name` capture and `outlineLevel` (or `'indent'` for indentation-based languages), reference patterns in `references` (`continuesReference`, `indexSymbols`, `sourceIdentity`, and `complete`), per-format compilation preferences in `publicationFormats`, and accepted attachment types in `media`. Heavy parsers can ship a `parser.worker.ts` calling `serveParser` (with `{ incremental: true }` for Lezer trees) wired through `backgroundLanguage`, which sends incremental edits and transfers packed syntax trees while deferring decode during active scrolling. Built-in parsers come from `codemirror-lang-latex` (AGPL-3.0-or-later), `codemirror-lang-typst` (Apache-2.0), and `codemirror-lang-bib` (MIT), with licences staged to `app/vendor/`. Alternate CodeMirror grammars are located under `grammars/<id>.ts`, while TextMate grammars load Oniguruma once from `vendor/grammars/grammars.json` and `embedded.ts` resolves fenced cell languages. Optional `LanguageTools.statistics(source, signal, project)` hooks (TeXcount via WebPerl for LaTeX, Wordometer for Typst) debounce 650 ms after edits and cancel stale runs when panels close. Run `npm run test:browser:publication` to verify language integrations in Chromium.

### File viewer formats

Declare custom file viewers in each viewer's `contribution.json` (shared media/PDF viewers are in `core/packages/plugins/ide/src/contributions/viewers/`, while BibTeX, Draw.io, Markdown, and TikZ are in `texlyre/packages/plugins/texlyre-viewers/src/viewers/`). Place viewer strings in the owning repo's `translations/`. Map MIME types to dotless lowercase extensions in `fileTypes` and run `npm run generate:plugins` so imports, search, and history resolve types without loading viewer bundles. Use `FileViewer.icon` for file badges, `panel.toggle(id, title)` to render controls into the start dock while preserving viewer state across pane switches, and `<task>.worker.ts` with `ModuleWorkerClient` for cancellable CPU-heavy tasks like the BibTeX cleaner.

### Reference providers

Register bibliography search providers under `texlyre/packages/plugins/references/src/providers/<id>/` with a unique ID and `sourceField` in `contribution.json`, exporting a cancellable `ReferenceProvider` using `referenceData` (passing API keys solely in request headers outside project state) and running `npm run generate:plugins`. Languages with citations provide a citation scanner so the BibTeX cleaner updates keys atomically through workspace undo batches. Run `npm --prefix .lyrelabs/generated/packages/plugins/ide run test:live:crossref` for live Crossref checks. Regular CI tests use local fixtures.

### Preview navigation

Language contributions optionally expose a `preview` loader returning `PreviewFeatures` for animations, links, and project media, while `src/components/publication/renderers/` implements page layout, playback surfaces, and disposal via registered `PreviewRenderer` entries (`accepts`, `open`, `dispose`, and optional `OutputGeometry`). Pass `remoteMedia` through `previewPolicy` and `downloadPreviewMedia`, checking offline network mode and aborting requests via `networkRequestSignal`.

`DocumentPreview` and `VisualFilePreview` coordinate main page rendering and thumbnail batches. Renderers can implement `PreviewDocument.matches` to reuse open documents, while `src/document/pdf-damage.ts` diffs PDF.js drawing operators and resources across rebuilds to repaint only damaged regions into clipped offscreen tiles before publishing updated rectangles and widget appearances together (falling back to a full page redraw for unbounded effects). Browser tests compare incremental repaints against fresh renders pixel by pixel, and benchmarks report both copied pixels and offscreen scratch area. Interactive compiles set `sourceMapping` to populate `CompileResult.mapping` (SyncTeX for LaTeX, compiler span queries for Typst, include-aware AST positions for Quarto), resolved bidirectionally by lazy `sourceMap` providers via `OutputIndex` without leaking preview metadata into exported files.

Verify preview navigation, source links, multi-cursor edits, CRLF preservation, and 30,000-line file handling with `npm run test:browser:publication` and `npm --prefix .lyrelabs/generated/packages/plugins/ide run test:browser`. Measure typing and scrolling latency across 30,000-line documents with `npm --prefix .lyrelabs/generated/packages/plugins/ide run benchmark:editor` (typing 201 characters near line 29,000 plus a 100-character key-repeat pass and wheel scrolling), optionally measuring review overhead or comparing against a sibling TeXlyre checkout via `LYRELABS_BENCHMARK_TEXLYRE`:

```sh
npm --prefix .lyrelabs/generated/packages/plugins/ide run benchmark:editor -- --review=passive --threads=1000
npm --prefix .lyrelabs/generated/packages/plugins/ide run benchmark:editor -- --review=panel --threads=1000
npm --prefix .lyrelabs/generated/packages/plugins/ide run benchmark:editor -- --review=tracking --threads=1000
```

The benchmark runner reports median, p95, p99, and maximum `beforeinput`-to-frame latencies alongside long animation frames on an idle host. With `pdflatex`, `animate`, `tikz`, and `xcolor` installed locally, verify PDF animations via `node tests/browser/authoring/latex-animation.browser.mjs`.

### Document services

Account settings keep active and disabled configs per service type while sharing one transport resolver across typesetters and language servers. Typesetters separate `ui.compile` and `ui.export`, saved Flows default omitted operations to `compile`, and the scheduler serializes updates per shared incremental cache. Language servers communicate via JSON-RPC over the `lsp` channel and store `clientConfig` as a JSON string in account settings. Multiple active servers merge completions, hover, and diagnostics per `languageGroup` while routing navigation, formatting, and refactoring to the primary server. Embedded code cells get virtual documents with UTF-16 offset mapping and boundary validation (verify with `npm run test:browser:language-panes -- --embedded`).

For `textDocument/rename`, `textDocument/codeAction`, and `workspace/willRenameFiles`, `planWorkspaceEdit` snapshots matching text files, verifies document versions and UTF-16 ranges, previews file/folder moves and explicit overwrites before applying through standard draft undo batches, and clears undo stacks on save or close. Run `npm run test:browser:language-panes` (with TypeScript, `vtsls`, `pyright-langserver`, and `basedpyright-langserver`) and `npm run test:browser:language-servers` (with `typescript-language-server` and `vscode-langservers-extracted`) to test multi-pane and multi-file refactoring in Chromium.

### Execute Quarto cells

`browser.quarto` executes `.qmd` and `.Rmd` cells and inline expressions in source order using notebook toolchains that declare `interactive.document`. It requests consent covering document revision, parameters, runtime, and package origins, opens one console per toolchain, writes generated figures into a temporary tree, and invokes the `browser.pandoc` worker (closing consoles immediately on cancellation). See [Quarto and notebooks](../user/quarto-and-notebooks.mdx).

### Test document compilation

Run `npm run test:browser:publication` for browser compilation, `node scripts/test/document-recipes.mjs ../chelys-recipes` to validate recipe catalogue bindings, or test a configured WebSocket typesetter directly:

```sh
node scripts/test/chelys-typesetter.mjs --config typesetter.json --format pdf --repeat main.tex section.tex
```

### Verify WebRTC compilation

With sibling checkouts of `chelys`, `texlyre`, and `chelys-recipes` plus Chromium, `latexmk`, `pdflatex`, and `pdftotext`, run local loopback WebRTC tests (adding `--account` for encrypted account rooms):

```sh
runtime=$(mktemp -d)
npm install --prefix "$runtime" --ignore-scripts werift@0.29.4 fake-indexeddb@6.2.9
npm run test:chelys:webrtc -- --chelys ../chelys --texlyre ../texlyre \
  --recipes ../chelys-recipes --runtime "$runtime"
```

Against a packaged host running an incremental TeX Live recipe, export its client config and test direct or relayed ICE routes across networks (`--route direct` or `--route relay`):

```sh
npm run test:chelys:webrtc -- --packaged /path/to/texlive.json --route direct
```

## Add or use a Chelys backend

Machine-side recipes are stored in the unified `chelys-recipes` repository under `recipes/<app>/`, invoked through `src/execution/tasks/native.ts`. Run `npm run export:computation` to publish the compiled dependency closure declared in `scripts/computation-exports.json`. Always probe service availability and protocol compatibility before offering a remote target, prompting the user to select an alternative if a saved binding fails validation.

## Manage retained runs and publish outputs safely

Track long-lived workers and runtimes through `FlowResources`, releasing them promptly on completion, cancellation, or unmount, and check WebGPU/device availability before starting training runs. Return declared artifacts through typed task and Flow contracts, commit checkpoints atomically within portable file budgets, and never overwrite raw inputs during publication. For every new backend, verify startup, progress updates, completion, cancellation, cleanup, and stale-scope rejection against [Testing](testing.md) and [Resource budgets](reference/resource-limits.md).

# Offline typesetting

Run `npm run build` in the TeXlyre directory to prepare the browser engines. From `.lyrelabs/generated/`, run `node tests/browser/execution/busytex.browser.mjs --require-runtime` to check PDF and SyncTeX output from pdfLaTeX, XeLaTeX and LuaLaTeX. The test also covers bibliography tools, indexing and package caching. For the production service worker test, run `npm run build` inside the full LyreLabs application’s generated workspace so that `dist/web` is present there. Run `node tests/fixtures/workspace/offline-publication.mjs` from that directory to check PDF and SyncTeX output after the server stops.

## Verify AsciiDoc and Djot

From `.lyrelabs/generated/`, run `node tests/browser/authoring/document-starters.browser.mjs` to open both starters from the gallery. The test checks the word count and edits an equation through MathLive in each language. For AsciiDoc, it selects Asciidoctor.js and compares the engine versions shown for native HTML and PDF. It also reopens the menu to check the compiler and format selections.

Run `node tests/browser/flows/documents.browser.mjs` in the same directory to exercise the two AsciiDoc providers and the Djot provider. The test checks project images, citations, HTML and PDF source positions, and Word, OpenDocument and EPUB exports. It also compares the Typst runtime version with the declared release and checks that a temporary PDF source preserves an existing `document.typ` file.

## Verify PDF previews

Run `npm run docs:benchmarks -- --browser --viewer-group=documents` in the TeXlyre directory to check the [PDF fixtures](reference/viewer-results/documents.mdx). The browser renders the first and last pages of each document and compares all page dimensions with independent measurements. To recalculate the reference tables from the populated cache, install PyMuPDF and run `python scripts/docs/viewers/verify_documents.py` from `.lyrelabs/generated/`.

## Compile documentation examples

Run `npm run build` before `npm run docs:build` in the TeXlyre directory. The documentation plugin uses the compiled modules and workers from that build. The interactive [LaTeX example](../user/latex.mdx) requires BusyTeX and local TeX Live assets. The [Typst example](../user/typst.mdx) requires the Typst WebAssembly compiler, runtime and bundled fonts. When an engine is absent, readers can still copy the source.

## Deploy BusyTeX for browser compilation

Building TeXlyre or any workbench that includes it verifies the ~522 MB BusyTeX release archive declared in `downloads.json` and stages the runtime under `app/vendor/simulation/texlyre-busytex/`, which must be served from the application origin with WebAssembly and Web Worker support (confirm `runner.js` serves JavaScript rather than an SPA HTML fallback). Browsers download only the selected TeX Live bundle on demand:

| Bundle | Approximate download | Typical workload |
| --- | ---: | --- |
| Basic | 93 MB | Compact articles using core LaTeX packages |
| Recommended | 201 MB | Evaluation reports, figures, and tables |
| Extra | 342 MB | Extended packages including `biblatex` and Biber |

The IDE, Evaluation, and Flows all share this BusyTeX provider across XeLaTeX, LuaLaTeX, and pdfLaTeX, returning PDF plus SyncTeX data, optional auxiliary files (**Keep generated files**), automatic BibTeX8/Biber passes, and MakeIndex runs.

The default web build includes all three data files. With `npm run build -- --on-demand`, the browser fetches the selected data file, the compiler binary and any required Biber files from the [BusyTeX host](https://texlyre.github.io/texlyre-busytex/). Pandoc and the Typst HTML engine use their own versioned sources. The workers and JavaScript loaders stay on the application host. Use **Offline access** to prepare the required groups before disconnecting.

The compiler's **Package download URL** selects a mirror for additional packages beyond the selected bundle. Use HTTPS or a same-origin path beginning with `/`. Leave the field empty for local packages. Air-gapped installations also check the application’s allowed domains before contacting a remote mirror.

For deployments with approved shell tools, set `shellHandlers` on the BusyTeX asset in TeXlyre’s `downloads.json` to a directory relative to the generated project. Only include trusted JavaScript modules. They run with worker privileges.

# LyreLabs documentation

**Version 1.0.0** · [Install LyreLabs](https://github.com/lyrelabs-app/lyrelabs#install-all-applications)

This Docusaurus repository stores and builds the user guides, developer references, interactive Plotly benchmark reports, and offline Markdown downloads for every LyreLabs application under `docs/<app>/`, configured through `docs.sources.json`. Each application directory owns its `docs.manifest.json`, chapters, and optional Docusaurus plugins while keeping shared chapter URLs and sidebar categories consistent across standalone and workbench builds.

Record a task in the workspace and publish its walkthrough alongside the written instructions.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="showcase/walkthrough-editor-dark.png">
  <img src="showcase/walkthrough-editor-light.png" alt="Walkthrough editor in LyreLabs">
</picture>

## Run locally

Keep the sibling repositories side by side and run these commands from this directory using Node.js 24 or newer.

```sh
npm ci
npm run build
npm run typecheck
npm run test:browser
npm run serve
```

Set `CHROMIUM` to an installed Chromium binary when automatic browser discovery fails. Use `npm start` for live editing, and re-run `npm run sync-docs` after adding or renaming chapters under `docs/<app>/`. Because `sync-docs` relies only on Node.js built-ins, it can run before `npm ci`.

## Build a single application

Inside an application checkout, run `npm run docs:install`, `npm run docs:build`, and `npm run docs:serve`. The application passes its resolved documentation sources and capture plans to this portal, whereas direct portal commands assemble every source listed in `docs.sources.json`.

Application-specific Docusaurus plugins are located under `docs/<app>/plugins/`. Manifests register plugins with `id`, `entry`, optional `options`, and an optional `codeBlocks` map pairing fenced language names with React components (see `docs/codelyre/docs.manifest.json` and `docs/texlyre/docs.manifest.json`). Sync checks for duplicate handlers before generating plugin imports. See the [documentation developer guide](docs/core/developer/documentation.md) for the manifest format, benchmark charts and media capture.

## Add a chapter

1. Create a Markdown or MDX chapter under `docs/<app>/user/` or `docs/<app>/developer/`.
2. Register its relative path (and any locally linked companion files) inside `sections` in `docs/<app>/docs.manifest.json`.
3. Optionally add a `navigation` entry keyed by filename with a `category` and numeric `order`. When omitted, the category defaults to the source title.
4. Run `npm run docs:build` to check for duplicate routes, missing files and broken links.

The build copies registered files into `.synced-docs/`, generates metadata in `src/generated/`, and writes the static site to `build/`. Always edit source chapters directly under `docs/<app>/`.

## Media and deployment

Standard builds embed available guide media and render notices where captures have not been generated yet. Before publishing a release with complete canonical screenshots and walkthroughs, run `npm run capture:all` in `../lyrelabs` and then `npm run build:release` here so media completeness checks run before output generation.

Configure `LYRELABS_DOCS_URL`, `LYRELABS_DOCS_BASE_URL`, and `LYRELABS_APP_URL` to set the site origin, base path, and application link. Override individual checkouts with `LYRELABS_CORE_ROOT`, `LYRELABS_EXAMPLES_ROOT`, or the matching environment variable for any source ID. Local builds read sibling directories directly, while the GitHub Pages workflow runs `npm run sync-docs -- --fetch` to clone pinned tags from `docs.sources.json` into `.sources/`. Publish tags and enable GitHub Pages before deploying from a clean CI checkout, and clear cached checkouts under `.sources/` if a tag moves.

## Package managers

Use `npm ci` to reproduce the release build. For pnpm or Yarn, use `pnpm install` or `yarn install` and run the build with the same manager. The local search index uses a small compatibility package to expose the DomHandler type guards expected by Cheerio Select alongside the current DomUtils traversal functions.

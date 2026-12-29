# Provision downloadable browser assets

Browser runtime assets are part of the build contract. Every provider must be declared, versioned, and checksum-verified before the application exposes it.

## Prepare a build

Run `npm run build:local` inside `lyrelabs/` for the full workbench or `npm run build` inside any standalone application. The CLI merges `downloads.json` from all active packs, and `npm run download` stages assets independently while reusing the user asset cache across builds. Pack selection determines which browser libraries, language tools, and runtime engines are staged (see [Deploy BusyTeX for browser compilation](../testing-publication.md#deploy-busytex-for-browser-compilation) for browser LaTeX).

Syntax grammars come from the pinned [TeXlyre grammar bundle](https://github.com/TeXlyre/texlyre-grammar-assets/releases/tag/v0.1.0), with `LYRELABS_OPTIONAL_GRAMMARS=1` (or `TEXLYRE_OPTIONAL_GRAMMARS=1`) enabling LilyPond from a second checksum-pinned archive while copying each grammar's licence into `app/vendor/grammars/`. Embedded Draw.io and TikZ editors come from the [Draw.io embed mirror](https://github.com/TeXlyre/drawio-embed-mirror) and [TikZ editor mirror](https://github.com/TeXlyre/tikz-editor-embed-mirror) declared under `diagram-editors` in `texlyre/downloads.json`, staged into `app/vendor/editors/` and cached on demand by the service worker. The host verifies iframe origin before handling messages and restricts embedded network requests to the application origin.

## Choose which assets to install

Use the same CLI commands in TeXlyre or the full workbench to inspect resolved assets and stage a single compiler group:

```sh
npm run generate
npm run download -- --group texlyre-busytex
npm run download -- --group texlyre-busytex --verify-only
```

Check `.lyrelabs/generated/downloads.json` for resolved asset IDs and groups (for example `--group typesetting` for all selected publishing assets or `--group grammars` for TextMate grammars). Standard builds fetch missing files and verify cached digests, `--verify-only` validates the local cache offline, and `--skip-download` restores previously staged files from `build-assets/vendor` while still preparing local setup assets such as symbol-pad fonts (leaving un-staged tools unavailable).

Core owns the shared download, extraction, and verification logic, while each domain pack declares the assets required by its tools (TeXlyre owns BusyTeX, Typst, Pandoc, and diagram editors, while CircLyre owns ngspice). Disabling a plugin or excluding a compiler or recipe strips its entries from the resolved manifest automatically.

## Adding a downloadable asset

Append the asset definition to `assets` inside the owning pack's `downloads.json`, reusing a stable ID across packs that share a dependency and pairing version and checksum together so conflicting pins fail before staging:

```json
{
    "id": "example-runtime",
    "source": "url",
    "version": "1.0.0",
    "url": "https://example.org/releases/v1.0.0/runtime.mjs",
    "target": "vendor/example-runtime.mjs",
    "sha256": "<64-hex-sha256>"
}
```

Use `npm-package` to copy files from installed dependencies, `copy-local` for checked-in files, and versioned `url` or `github-release` entries for remote downloads. Every `target` must be relative to the staging root.

### Archive releases

GitHub releases default to the tag `v{version}`. Core resolves the download URL, checks the SHA-256 digest, extracts `extractPath`, and stages it to `target`:

```json
{
    "id": "diagram-library",
    "source": "github-release",
    "repository": "example/diagram-library",
    "version": "1.0.0",
    "filename": "{id}-{version}.zip",
    "extract": "zip",
    "extractPath": "{id}-{version}/dist",
    "target": "vendor/diagram-library",
    "sha256": "<64-hex-sha256>"
}
```

A `variant` block substitutes filename, extraction path, and checksum when a listed environment variable equals `1`. Archives may also pull companion files from installed packages through `copy` entries (`package`, `from`, `to`) resolved relative to the extracted directory.

### Share a dependency

Register common libraries once under `sharedAssets` in `core/downloads.json` and reference their IDs from any pack's `shared` array (such as `"shared": ["plotly.js-strict-dist-min"]`). Multiple consumers stage a single shared copy, and unknown or conflicting IDs abort resolution.

### Select tools and stage special formats

Bind assets to an optional plugin with `plugin` or to a compiler with `compiler`, and list recipe-owned browser runtimes in the top-level `recipes` array (for example `"recipes": ["lyrelabs.development-python"]`, which reads its pinned release from `packages/recipes/lyrelabs.development-python/browser-assets.json` so recipe code and build downloads stay synchronized). Multi-archive assets store additional entries in `resources` with per-entry `{id}` and `{version}` expansion. When staging needs custom post-processing such as wiring BusyTeX settings, place a module at `scripts/build/adapters/<provider>.mjs` in the owning pack exporting `stage({ project, asset, destination, cacheDir, env, helpers })` using `helpers.fetchAsset` and `helpers.stageCachedDirectory`. Mark local test dependencies with `stageForTests` and offline post-copy app resources with `phase: "setup"`. See [Verify browser inference packages](inference-packages.md) for model-specific checks.

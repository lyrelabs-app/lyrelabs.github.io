# Provision downloadable browser assets

Browser runtime assets are part of the build contract. Every provider must be declared, versioned, and checksum-verified before the application exposes it.

## Prepare a build

Run `npm run build:local` inside `lyrelabs/` for the full workbench or `npm run build` inside any standalone application. The CLI merges `downloads.json` from all active packs, and `npm run download` stages assets independently while reusing the user asset cache across builds. Pack selection determines which browser libraries, language tools, and runtime engines are staged (see [Deploy BusyTeX for browser compilation](../testing-publication.md#deploy-busytex-for-browser-compilation) for browser LaTeX).

The [TeXlyre grammar bundle](https://github.com/TeXlyre/texlyre-grammar-assets/releases/tag/v0.1.0) supplies TextMate grammars and their individual licences. The standard archive excludes LilyPond. TeXlyre selects a second checksum-pinned archive for its official noncommercial GitHub deployments. Its `lyrelabs.packs.json` lists the eligible repositories under `downloadVariants`. Local builds, forks and the combined workspace use the standard archive by default.

The [LilyPond grammar](https://github.com/jeandeaual/vscode-lilypond-syntax) requires attribution and noncommercial use under [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/). For an eligible deployment set `LYRELABS_OPTIONAL_GRAMMARS=1` before building. Set it to `0` to exclude the optional files even in an official deployment. After changing variants, run `npm run download -- --group grammars` before reusing a staged cache with `--skip-download`.

The [Draw.io embed mirror](https://github.com/TeXlyre/drawio-embed-mirror) and [TikZ editor mirror](https://github.com/TeXlyre/tikz-editor-embed-mirror) supply the two embedded editors. TeXlyre declares the releases under `diagram-editors` in `downloads.json`. The host verifies the frame origin before handling messages.

## Choose which assets to install

Use the same CLI commands in TeXlyre or the full workbench to inspect resolved assets and stage a single compiler group:

```sh
npm run generate
npm run download -- --group texlyre-busytex
npm run download -- --group texlyre-busytex --verify-only
```

Check `.lyrelabs/generated/downloads.json` for resolved asset IDs and groups (for example `--group typesetting` for all selected publishing assets or `--group grammars` for TextMate grammars). Standard builds fetch missing files and verify cached digests, `--verify-only` validates the local cache offline, and `--skip-download` restores previously staged files from `build-assets/vendor` while still preparing local setup assets such as symbol-pad fonts (leaving un-staged tools unavailable).

Core owns the shared download, extraction, and verification logic, while each domain pack declares the assets required by its tools (TeXlyre owns BusyTeX, Typst, Pandoc, and diagram editors, while CircLyre owns ngspice). Disabling a plugin or excluding a compiler or recipe strips its entries from the resolved manifest automatically.

## Deliver optional files on demand

Use `npm run build -- --on-demand` for one app or `npm run build:full:apps -- --web-only --on-demand` for the suite. Only assets marked in an enabled pack’s `downloads.json` change. The build still stages and verifies the original release to calculate SHA-256 hashes. The smaller web output requires HTTPS or localhost and a browser with service workers. Extensions and default builds keep local copies.

For a direct HTTPS file with a matching `target`, set `"onDemand": true`. For an archive, declare the directory serving the extracted bytes and list the optional files relative to the target directory. This example uses a versioned model directory.

```json
{
    "target": "vendor/recognition",
    "onDemand": {
        "baseUrl": "https://cdn.example.org/recognition/{version}/",
        "files": ["weights.data", "vocabulary.json"],
        "ranges": true
    }
}
```

The host must allow cross-origin GET requests and serve the original bytes without redirects. Set `ranges` only when the host returns HTTP 206 for byte ranges. The worker verifies each 8 MiB part and reuses completed parts after an interruption. A different release at the same URL will fail verification if the bytes change. Keep startup code and executable scripts local.

Use **Offline access** to download the relevant group before disconnecting. Offline mode uses cached files. Air-gap mode also permits downloads from hosts listed in the application’s `airgap.allowedDomains`. For installations with no initial network access, use the default build.

### Package and recipe files

A pack can select a named mirror from the core download manifest with `"onDemand": { "mirror": "npm" }`. Mark each eligible `copy` entry with `"onDemand": true` or list the filenames to fetch from a copied directory. The mirror uses the package name, pinned version and original source path. A local filename change does not affect the remote URL.

A recipe declares `onDemand` in its own `browser-assets.json`. For an npm recipe, list paths relative to the package root in `files`. For a hosted directory, supply `baseUrl` or reuse the recipe’s directory URL. The application builds routes only for selected recipes and packs.

### Project archives

Set `LYRELABS_PROJECT_ASSETS_URL` to an HTTPS directory ending in `/` when running a web build with `--on-demand`. For example, to use a separate archive host for the combined workspace, run

```sh
LYRELABS_PROJECT_ASSETS_URL=https://media.example.org/projects/ npm run build:full -- --web-only --on-demand
```

Upload the contents of `dist/project-assets` to that directory before deploying `dist/web`. The suite build shares identical archives by SHA-256. The catalogue, previews and environment files stay with the app. Leave the variable unset to keep archives on the same site.

The archive host must allow cross-origin GET requests from the application and serve HTTP 206 responses to byte ranges. Keep older files available until clients have updated. A standalone Pages workflow reads the same repository variable. It publishes only the web directory, so make sure the archive host already serves the matching files.

### Distribution notices

The web and extension outputs include the application licence, additional credits in `licenses/` and an inventory of bundled npm dependencies in `THIRD-PARTY-NOTICES.txt`. A pack can supply missing upstream text in `licenses/npm/<package>/LICENSE`. Recipe-specific notices travel with the runtime through `localFiles`. Check these files when changing a dependency or enabling another grammar.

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

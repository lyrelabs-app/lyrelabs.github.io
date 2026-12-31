---
title: Build the documentation
---

# Build the documentation

All user and developer guides live centrally inside `lyrelabs.github.io/docs/<app>/`, where each application maintains its `docs/<app>/docs.manifest.json`. Running `npm run sync-docs` inside `lyrelabs.github.io/` assembles registered chapters into `.synced-docs/` and updates generated navigation metadata. Source chapters, capture plans, and versioned example archives stay under version control, whereas screenshots, walkthrough clips, posters, media catalogues, illustrated example archives, and compiled HTML builds are generated locally.

## Set the deployment origin and download hosts

Each application's `lyrelabs.app.ts` defines `siteUrl`. Use an origin such as `https://lyrelabs-app.github.io` without a trailing slash. The suite builds use `/<app>/` for the workspace and `/docs/<app>/` for its guides. Pass `--origin https://lyrelabs.app` to both suite build commands to override the profiles for one deployment.

Set `airgap.allowedDomains` to the HTTPS hosts that can supply downloads in air-gapped mode. For example, `['example.org', '*.example.org']` permits the root domain and its subdomains. A wildcard alone excludes the root. Use `[]` for cached files only. The combined application sets `airgap.inheritPacks` to merge the lists from the included applications. Turn this off to enforce a deployment-specific list.

The service worker permits GET and HEAD requests without cookies or redirects. The list does not grant access to remote services or enable collaboration. Use a network policy for physical isolation.

## Publish several apps on one origin

Run the suite commands in the `lyrelabs` checkout with the sibling app and pack repositories present. Install the workbench dependencies with `npm ci` and the documentation dependencies with `npm run docs:install`. List the available profiles before selecting a subset.

```sh
npm run build:full:apps -- --list-apps
npm run build:full:apps
npm run capture:all:apps -- --screenshot-concurrency 2 --download-inputs
npm run docs:build:apps
```

Run `npm run preview:apps` to check the assembled site locally. Run `npm run test:apps` with LyreLabs and TeXlyre built to verify project and editor interoperability.

Publish the contents of `dist/site/` at the origin root. Serve directories with their trailing slash and index document. Each app links to its own guide. For example, `/lyrelabs/` opens the combined workspace and `/docs/lyrelabs/` includes chapters from its packs. The independent TeXlyre workspace and guide use `/texlyre/` and `/docs/texlyre/`. Extension and packaging files stay outside the web root under `dist/apps/<id>/`.

Use `--app texlyre --app circlyre` to select two apps for any of the three commands. For another host, pass `--origin https://example.org`. Build each app before its guide so the guide uses the matching runnable examples and runtime. After recording new example walkthroughs, rebuild the apps to include them in the release. A standalone guide uses its own captures under `static/media/apps/<id>/`. The combined guide retains the regular screenshot and walkthrough directories.

When the suite is built together, runnable examples import the browser API from the corresponding application on the same origin. Standalone documentation builds still stage a local runtime. The downloadable Markdown guides include images and link to the published videos.

Use `--web-only` on the application build to omit extension packaging. Add `--without-media` to both builds to measure the size without captures. Run `npm run measure:site` from the workbench to see the size of each directory.

The suite links identical files across the site, extension packages and built guides when the filesystem supports hard links. It compares file sizes, permissions and SHA-256 digests. Each app retains its own directory, asset URLs and offline cache. To deploy the full site, preserve hard links during transfer, for example with `rsync -aH`. Copying a single app produces a complete standalone directory. Rebuild a release to change an asset. Editing a linked file in place changes every linked copy.

The apps share the signed-in account and project store on one origin. To join a project from another browser, use the same project link in the other app. For a saved file project, offer the files in **Share project** and accept the transfer on the other device. Use **Share for live editing** in the IDE file menu for simultaneous changes. Both apps need the relevant editor or plugin.

## Publish the site root

The standalone documentation build and the LyreLabs homepage both publish the files in `public/`. Keep the site icon, the IndexNow verification file and `.well-known/security.txt` there. Review the contact address and renew the expiry date before publishing. The Pages workflow includes hidden files. On a separate web server, allow requests to `.well-known/` and configure missing paths to return `404.html` with HTTP status 404.

Write dated posts in `blog/` and put `<!-- truncate -->` after the introduction. The homepage publishes the blog at `/blog/`. Individual app guides link to that shared archive. After deployment, run the following command in the documentation repository with the URLs of the pages you changed. The script checks the published [IndexNow key](https://www.indexnow.org/documentation) before it sends the URLs.

```sh
npm run indexnow -- https://lyrelabs.app/blog/shared-compilers/
```

## Build one app or the complete site

Keep `lyrelabs.github.io/` beside your application checkouts. After running `npm ci` in an application directory, build and inspect its documentation locally:

```sh
npm run docs:install
npm run docs:build
npm run docs:test:browser
npm run docs:serve
```

Each application passes its resolved core and domain documentation sources into the portal, while the full `lyrelabs` workbench includes every pack. Running build scripts directly inside `lyrelabs.github.io/` reads all sources listed in `docs.sources.json`. Offline Markdown downloads are built from the exact same chapters, so rebuild before serving a different app from the same portal checkout.

## Contribute a Docusaurus plugin

Place application-specific Docusaurus plugins under `lyrelabs.github.io/docs/<app>/plugins/` and register them in `docs/<app>/docs.manifest.json` using a unique lowercase `id`, a local `entry`, optional serializable `options`, and an optional `codeBlocks` map pairing fenced language identifiers with React components. Sync fails immediately on duplicate plugin IDs, language handlers, or chapter routes.

Core ships the unified `lyrelabs-runtime` plugin (`docs/core/plugins/lyrelabs-runtime/index.cjs`), which stages `src/embed/docs-api.js` and exposes `window.LyreLabs` inside the documentation portal. That single runtime facade provides browser compilers and typesetters (`window.LyreLabs.compilers`), all registered Explore viewers (`window.LyreLabs.viewers`), IDE file previews (`window.LyreLabs.ide`), and isolated JavaScript/TypeScript execution.

```json
{
    "plugins": [
        {
            "id": "lyrelabs-runtime",
            "entry": "plugins/lyrelabs-runtime/index.cjs",
            "codeBlocks": {
                "latex": "plugins/lyrelabs-runtime/Block",
                "typst": "plugins/lyrelabs-runtime/Block",
                "asciidoc": "plugins/lyrelabs-runtime/Block",
                "djot": "plugins/lyrelabs-runtime/Block",
                "csv": "plugins/lyrelabs-runtime/Block",
                "geojson": "plugins/lyrelabs-runtime/Block"
            }
        }
    ]
}
```

Keep standard Markdown code fences compatible with offline downloads and add fence metadata to opt into interactive behavior in the web portal:

- `latex compile engine=pdflatex,xelatex,lualatex bundle=extra` compiles with the selected engine and local packages. Add `endpoint=https://texlive2026.texlyre.org` only for examples that need additional files. Identify the download in the guide. The runtime applies the deployment’s package policy when the reader selects **Compile PDF**.
- `typst compile format=pdf,svg,html,html-paged` offers each output format. In `pdf=1.7+ua-1,2.0+a-4f`, commas separate choices and a plus sign combines compatible PDF standards in one choice.
- `asciidoc compile format=html,pdf`, `djot compile format=html,pdf`, and `markdown compile format=html` render documentation formats with Asciidoctor.js and Pandoc.
- Any fenced block with `title="references.bib"` or `file="styles/theme.typ"` registers into the active page's virtual filesystem so downstream compilers and viewers on the same page can include it automatically.
- `viewer` (or optional `viewer=<id>`) dynamically queries `window.LyreLabs.viewers` to resolve every compatible Explore or IDE viewport from the asset's filename and content with no per-viewer interface needed, and displays a live viewer switcher whenever multiple viewports apply (for example, `.csv` offers both **Paged CSV / TSV** and **Multichannel signals**). Use `<LyreLabsViewer src="/path/to/asset.pdb" />` for binary or static files.
- `ts run` or `js run` executes isolated TypeScript or JavaScript examples in a sandboxed worker.

## Prerequisites

Building the site and regenerating media requires Node.js 24 or later, a current Chromium-family browser with WebCodecs and customizable select support, FFmpeg for video verification and poster extraction, Python 3.6 or later for example archive packaging, and any browser runtime assets needed by the captured examples.

## 1. Prepare the workspace

Place the application, `core`, `examples`, and `lyrelabs.github.io` directories side by side (plus all nine domain packs for the full workbench), then initialize the portal and verify capture tooling:

```sh
cd lyrelabs.github.io
npm ci
cd ../lyrelabs
export LYRELABS_USE_LOCAL_PACKS=1
npm ci
npm run build:local
npm run capture:doctor
```

Set `LYRELABS_DOCS_SITE` to point at an alternate portal checkout, or `LYRELABS_CAPTURE_OUTPUT` to redirect `.lyrelabs/captures/`. Standalone documentation media stages under `static/media/apps/<app-id>/`, while the full site writes to `static/media/`. If `capture:doctor` reports a missing browser, run `npm run capture:browser:install` or export `CHROMIUM`, `FFMPEG`, and `PYTHON` explicitly. The capture runner launches a local server and controls disposable Chromium profiles.

## 2. Generate the guide media

Inspect registered scenarios and clips before recording:

```sh
npm run capture:all -- --list
npm run capture:examples -- --list
npm run capture:docs:screenshots -- --list
npm run capture:docs:walkthroughs -- --list
```

### Configure capture defaults

Edit `capture` in the application configuration, for example `lyrelabs/lyrelabs.app.ts`. Compile the application after editing the file. The LyreLabs configuration uses these settings.

```ts
capture: { languages: ['en', 'de'], screenshotConcurrency: 2, width: 1600, height: 900 },
```

**Appearance.** With no `capture.themes`, capture uses the two palettes in `defaultTheme.system` or the default palette and its paired theme. Set `themes` to a list of installed palette IDs to restrict the selection. With no `languages`, capture uses the default profile language. Automatic language selection uses English for repeatable captures. A participant invitation can specify its own appearance.

**Size.** Width and height specify the workspace viewport in CSS pixels. An explicit scenario or clip size takes precedence. The capture quality controls the resolution of the exported media.

**Parallel screenshots.** Each worker opens a separate browser profile. Actions within a scenario stay in order. The default worker count is one when `screenshotConcurrency` is absent. Interactive capture and video recording run one scenario at a time. A video can still use two browsers for a collaborative task. On a desktop, automatic capture opens visible browser windows and lets Chromium select the graphics device.

On `capture:all` and `capture:all:apps`, `--width` and `--height` override the configured viewport for plans that inherit it. Use `--screenshot-concurrency` to change the screenshot worker count for a run. The flags `--theme` and `--language` override the application defaults. Use `--theme both` for the configured palette pair.

```sh
npm run capture:docs:screenshots -- --only sign-in --screenshot-concurrency 2 --theme both --language en,de
npm run capture:docs:walkthroughs -- --only project-call --theme both --language en --download-inputs
```

The project call uses a recorded camera input. The first capture needs `--download-inputs` unless the verified source is already cached.

### Capture guide media

Capture both screenshots and walkthroughs with the native LyreLabs media publisher.

```sh
npm run capture:docs -- --theme both --language en
```

Target individual scenarios or resume incomplete runs with `--skip-existing`:

```sh
npm run capture:docs:screenshots -- --only photo-effects --theme light
npm run capture:docs:walkthroughs -- --only annotate-and-save --theme both
npm run capture:docs -- --skip-existing
```

`--skip-existing` checks the PNG for each screenshot. Framed screenshots and video clips also require a matching capture profile and file digest. Omit `--skip-existing` when viewport dimensions change. Use `--theme both` for the application's configured dark and light palettes. Add `--language en,de` for English and German in applications with both translations.

### Focus a screenshot on a component

Set `framing.target` on a screenshot action to the semantic target of the component the reader needs to inspect. Use `framing.targets` for a group of controls. For example, `"framing": {"target": {"control": "flow.inspector"}, "padding": 80, "maxZoom": 1.5}` keeps the inspector in view and limits magnification to 1.5×. Use `highlight: true` to outline the target.

The walkthrough runner saves the complete PNG and records the visible bounds for each theme and language in `.capture-profiles/screenshots/`. Keep those profiles with the media when moving a capture between builds. The guide and carousel apply the zoom during display. Open either preview to inspect the full workspace. Screenshots without matching measurements and images in downloaded guides show the full view.

### Retry an unsuccessful capture

After editing UI or renderer code, run `npm run compile` and restart any external app server before retrying. Failure logs report matching controls, renderer readiness, visibility, and drawable dimensions so you can diagnose layout or timing bugs before modifying a plan. Rerun the single failing scenario without `--skip-existing`, then resume the batch:

```sh
npm run capture:docs:screenshots -- --only project-export --theme both --language en,de
```

Keep intentionally deferred interactive or device-linked captures distinct from automated failures.

### Adjust the walkthrough pacing

Override default frame rate, cursor approach, pre-click reading pause, focus linger, or zoom duration only when a dense panel needs extra reading time:

```sh
npm run capture:docs:walkthroughs -- --only annotate-and-save \
  --fps 60 --lead-ms 2500 --linger-ms 1500
```

These flags (`--approach-ms`, `--zoom-ms`, `--lead-ms`, `--linger-ms`, `--no-pre-click`) work across both `capture:docs` and `capture:examples`. Static steps capture high-resolution stills while motion intervals capture compositor frames, compositing cursor motion, focus rings, and callouts onto a fixed clock before VP8 encoding. Control GPU mode and visibility through environment variables:

| Variable | Effect |
| --- | --- |
| `LYRELABS_CAPTURE_GPU=software` | Forces software rendering for CI (headless by default) |
| `LYRELABS_CAPTURE_GPU=hardware` | Requires hardware acceleration (opens a visible window by default) |
| `LYRELABS_CAPTURE_HEADED` | Set `0` for headless execution or `1` for a visible window |

If a GPU driver drops geometry during screencast capture, switch motion acquisition from `screencast` to `screenshot` and compare distinct delivered frame rates:

```sh
LYRELABS_CAPTURE_GPU=hardware LYRELABS_CAPTURE_MOTION_SOURCE=screenshot \
  node tests/browser/examples/robot-replay-walkthrough.browser.mjs
```

Always review rendered clips around each click: the pointer should reach the target and zoom should settle before the UI reacts, dynamic animations should wait for viewer readiness and seek past stationary intros before starting motion holds, and picker interactions should visibly reach the selected option. Chromium captures the standard browser compositor with no recording-only WebGL path, so run hardware regression suites on the actual capture host (a software CI run alone cannot verify a local GPU driver):

```sh
LYRELABS_CAPTURE_GPU=hardware npm run test:browser:capture
LYRELABS_CAPTURE_GPU=hardware npm run test:browser:capture:examples
```

To compare headed versus headless hardware behaviour without changing renderer flags, export `LYRELABS_CAPTURE_TEST_ARTIFACTS` and rerun with `LYRELABS_CAPTURE_HEADED=0`. To rebuild all automatic guide and example media across both themes and English/German in one pass from `lyrelabs/`:

```sh
export LYRELABS_CAPTURE_GPU=hardware
unset LYRELABS_CAPTURE_HEADED LYRELABS_CAPTURE_MOTION_SOURCE

npm run compile &&
npm run capture:doctor &&
npm run test:browser:capture &&
npm run test:browser:capture:examples &&
npm run capture:docs:screenshots -- --theme both --language en,de &&
npm run capture:examples -- --theme both --language en,de &&
npm run capture:reuse-example-media -- --theme both --language en,de --replace &&
npm run capture:docs:walkthroughs -- --theme both --language en,de --skip-existing &&
npm run capture:audit &&
npm run docs:install &&
npm run docs:typecheck &&
npm run docs:build &&
npm run docs:test:browser
```

Ensure at least 1600 × 900 of usable viewport space (a 1920 × 1080 display is recommended), keep the capture window uncovered, and leave the physical pointer outside the window while automation runs. Disposable profiles suppress first-run dialogs without touching your personal browser profile, and capture profiles record GPU mode, headed state, motion source, and viewport size so any change automatically invalidates stale `--skip-existing` caches.

### Captures requiring a source

Device-linked ROS scenarios require a local MCAP file and topic names, and screen-sharing editor captures require an interactive browser picker choice:

```sh
npm run capture:docs:screenshots -- --only recording \
  --recording /path/to/recording.mcap \
  --camera /camera/image \
  --costmap /costmap

npm run capture:docs:screenshots -- --only presentation --interactive --theme both
```

These scenarios remain listed as pending rather than blocking automatic release checks, and must never be faked with substitute files or blank viewers.

## 3. Generate example walkthroughs

Canonical example archives store original data and text-only walkthroughs. Record and package illustrated copies separately without mutating the canonical archives:

```sh
npm run capture:examples -- --list
npm run capture:examples -- --theme both --language en --skip-existing
npm run capture:examples -- --project photographic-inspection-starter
npm run capture:examples -- --package-only --project photographic-inspection-starter
```

Package-only runs fail on missing clips unless `--allow-partial` is passed explicitly, in which case steps lacking clips keep their written instructions. See [Project walkthroughs](project-walkthroughs.md) for guide schemas and capture plans.

## 4. Validate and build

Run `npm run capture:audit` to check media coverage. The `screenshots.pending` and `videos.pending` lists identify missing files for each configured language and theme. Each video needs a matching poster.

After capturing the missing files, build and test the static portal.

```sh
npm run capture:audit
cd ../lyrelabs.github.io
npm run typecheck
npm run build:release
npm run test:browser
```

`build:release` verifies that each automatic screenshot and walkthrough has at least one available version, including the video poster before emitting `lyrelabs.github.io/build/` and matching offline Markdown downloads. Run `npm start` in `lyrelabs.github.io/` for live editing, or `npm run docs:build` to preview pages with placeholder notices where captures have not been generated yet.

## Generated and versioned paths

| Path | Role |
| --- | --- |
| `lyrelabs.github.io/docs/<app>/user/`, `developer/` | Versioned documentation sources |
| `scripts/docs/user-guide-captures.json`, `user-guide-walkthroughs.json` | Versioned capture plans per owning app |
| `examples/apps/<app>/sources/walkthrough-<id>/<version>/` | Versioned walkthrough text and capture plans |
| `examples/apps/<app>/projects/<id>/<version>/` | Versioned project archives and original datasets (no generated video media) |
| `lyrelabs.github.io/static/media/` | Generated screenshots, videos, and posters |
| `lyrelabs.github.io/src/generated/` | Generated media and navigation manifests |
| `lyrelabs.github.io/.capture-profiles/` | Generated capture profile metadata and digests (unpublished) |
| `.lyrelabs/captures/walkthroughs/`, `.lyrelabs/captures/projects/` | Generated example clips and illustrated project archives |
| `app/examples/`, `lyrelabs.github.io/build/` | Staged examples and compiled site output |

Never commit generated directories. Delete the generated folder and rerun the matching generator whenever you need a clean rebuild.

## Review a change

Check that each instruction uses the label shown in the interface. Use `<UIPath />` for controls and separate menu levels with ` > `. Inspect screenshots and clips at the width of the guide in both light and dark themes, then run `npm run capture:audit`. See [Project commands and visual feedback](chat-commands.md) for the commands used during capture.

### Complete media capture

Run `npm run capture:all` from `lyrelabs/` to compile, verify browser/FFmpeg tooling, build illustrated examples, and capture automatic documentation screenshots and walkthroughs in both themes for English and German (automatically reusing verified example recordings when scenario parameters match). Narrow or resume runs with flags:

```sh
npm run capture:all -- --project physical-shock-waves
npm run capture:all -- --skip-existing --no-compile
```

For the first capture of [recorded camera, microphone or file inputs](project-walkthroughs.md#replay-recorded-inputs), add `--download-inputs`. The vehicle recording takes 1.32 GB of cache space. Later captures reuse the verified files.

Pass `--stage examples`, `--stage screenshots`, or `--stage walkthroughs` to isolate one phase, or supply `--recording`, `--camera`, `--costmap`, and `--interactive` to include manual source captures. Run `npm run capture:clean` to remove all generated media, illustrated archives, and portal build outputs while preserving source chapters, capture plans, and canonical example archives.

## Publish local captures

Run the suite commands in the LyreLabs checkout. Capture first so the application build can include the illustrated project archives. Each standalone application has its own screenshot and recording paths. The README command reads the image names in each README and copies the two palettes into that repository's `showcase/` directory.

```sh
export LYRELABS_CAPTURE_HEADED=1 LYRELABS_CAPTURE_GPU=hardware
npm run capture:all:apps -- --theme both --screenshot-concurrency 8 --download-inputs
npm run capture:readme:apps -- --from-media ../lyrelabs.github.io/static/media
npm run build:full:apps
npm run docs:build:apps
```

Use `npm run capture:readme:apps -- --app texlyre` for a fresh capture of just the TeXlyre illustrations. Omit `--app texlyre` to update all repositories. The README uses the reader's colour scheme to select a figure.

### GitHub Releases

Use [the LyreLabs release](https://github.com/lyrelabs-app/lyrelabs/releases/tag/v1.0.0-media.1) to distribute the recordings without committing generated files. Each app has its own numbered ZIP archives. The guides include screenshots, posters, recordings and framing metadata. The projects include playable walkthroughs and the checksums used by the app build.

Install Python 3 and sign in with the GitHub CLI. After installing the apps, select the media release and restore it before building. The combined guides include English, German, Arabic and Simplified Chinese recordings. To restore only TeXlyre, use `npm run restore:media -- --app texlyre`. Each download is checked against the GitHub asset digest. If a local file differs, the command stops and leaves that file intact.

```sh
export LYRELABS_MEDIA_TAG=v1.0.0-media.1
npm run restore:media
npm run build:full:apps
npm run docs:build:apps
```

The default tag is the app version prefixed with `v`. To update media without changing the app version, set `LYRELABS_MEDIA_TAG` to a separate release tag for capture publication, restoration and the documentation build. Set the same repository variable in GitHub Actions for site deployments. Clear it when you return to versioned releases.

To publish a new set, create a draft release for the application version in `lyrelabs-app/lyrelabs`. Run `npm run publish:release -- --dry-run` to check the file list and sizes. Run `npm run publish:release` to upload the archives and verify their digests. You can resume an interrupted upload with the same command. Review the draft and publish it when all apps are present.

For a correction to an existing release, list the changed captures after `--patch`. Run the command from the LyreLabs repository with the media tag used by the site.

```sh
export LYRELABS_MEDIA_TAG=v1.0.0-media.1
npm run publish:release -- --patch \
    ../lyrelabs.github.io/static/media/apps/simlyre/screenshots/variants/ocean-dark/en/simulation-running.png
```

Add `--dry-run` before `--patch` to check the selection first. Include any changed capture profiles. For project walkthroughs, select the project zip or its publication record. The command includes both. Each affected app gets a numbered patch for its guides or projects. Restore reads the newest version of each file first and reports a conflict if a local copy differs. A patch cannot remove files. Use a new base release for deletions.

### Site and media URLs

The download page links to the release for the documentation version. Restored media uses the same paths as a local capture. By default, the browser loads the guide images and videos from the site. GitHub release downloads are attachments and cannot reliably serve the embedded players or cross-origin project requests.

To serve guide media separately, set `LYRELABS_DOCS_MEDIA_ORIGIN=https://media.example.org` for `npm run docs:build:apps`. The host must serve the same paths under `/docs/<app>/media/`. Rebuild the guides when the origin changes. The project catalogue and its archives stay together under the application URL.

The complete suite exceeds the [GitHub Pages site limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). For a smaller deployment, `npm run publish:pages -- --dry-run` checks file and site sizes. Running it without `--dry-run` replaces the `gh-pages` branch.

### SSH and rsync

Install rsync on both hosts and configure your SSH key or agent. Choose a new directory for each release. Check the transfer and repeat without `--dry-run` before switching the web root.

```sh
npm run publish:site -- --dry-run --destination ssh://user@host:2222/srv/www/release/
npm run publish:media -- --dry-run --destination user@host:/srv/www/release/
```

### Object storage

Configure the AWS CLI for the release bucket. Use a separate prefix for each release and review the planned uploads. For a different S3 provider, add `--endpoint` with the provider's HTTPS origin. Keep credentials in the local AWS profile.

```sh
npm run publish:site -- --dry-run --destination s3://my-site/releases/1.0.0/
npm run publish:media -- --dry-run --destination s3://my-site/releases/1.0.0/
```

Use the first command for the entire site. The second updates just `docs/<app>/media/` and `<app>/examples/projects/` in an existing staging area. The project directories include the index and its matching archives. Use the full build when pages, file names, translations or media references change. Remove `--dry-run` to transfer the files. Neither command deletes remote files.

Serve the release prefix as the origin root. Check directory index routing, video seeking and the MIME types for WebM and WebAssembly. Open an illustrated example from each application before switching the public origin to the new prefix. Keep the previous prefix available for rollback. Avoid long-lived caches on HTML, project indexes and media paths that may change between releases.

## Open an example on a specific page

In the project’s `example.json`, set `startPage` to the destination page ID. An optional `pageOptions` object supplies the initial view. The page reads it once with `takePageOptions(projectId, pageId)` from the plugin SDK and validates its own fields. Only a bundled catalogue entry with a local project archive can request automatic compilation.

For example, the arXiv manuscript keeps its images and class files beside the main source. The IDE opens that file and uses its directory as the build root.

```json
{
    "startPage": "ide",
    "pageOptions": {
        "project": "arxiv-template-20",
        "path": "arxiv-style-master/template.tex",
        "compile": {
            "compiler": "busytex",
            "format": "pdf",
            "options": { "engine": "pdftex", "flatten": true }
        }
    }
}
```

Use `project` for the file project ID inside the archive and `path` for the file to display. Set `main` to compile a different file while editing a chapter. Omit `compile` to open the file without running a build. The compiler supplies the available formats, option names and defaults.

In `lyrelabs.app.ts`, set `userdataProfiles.default.settings['project-import-proxies']` to a comma-separated list of HTTPS proxy URLs. A proxy receives the encoded archive address in its `url` query parameter. A combined application can set `inheritProjectProxies` to collect defaults from its packs. An explicit setting takes precedence, including an empty string.

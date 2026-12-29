# Registry, providers and packaging

## Registry and distribution

The unified `chelys-recipes` repository stores all TeXlyre and LyreLabs recipes (language servers, document typesetters, agents, Garage storage, computation endpoints, and workflow service groups) grouped by owning application under `recipes/<app>/<category>/<id>/<version>/`. Run `npm run validate` to check every manifest, bridge copy, and icon entry across all nine application folders (`core`, `texlyre`, `codelyre`, `data`, `mlyre`, `explyre`, `circlyre`, `scilyre`, and `simlyre`).

Endpoint manifests and the generated API catalogue record each recipe's owning `app`, functional `category` (such as Computer Vision or Media Processing), and runtime `type` (`lsp`, `typesetter`, `acp`, `storage`, `endpoint`, or `service`). Shared metadata in `scripts/recipe-metadata.json` populates regenerated endpoint manifests, `registry.json` defines the default GitHub Pages base URL and container image prefix, and GitHub Actions updates the deployed Pages URL and GHCR namespace on release.

```sh
npm ci
npm run validate
npm run build:api
npm run build
npm test
npm run build:pages-example
```

Running `npm run build:api` writes both the unified `api/recipes.json` and per-application catalogues under `api/apps/<app>/recipes.json`. For local registry previews, configure `RECIPE_BASE_URL=http://localhost:3000` via `npm run configure:registry`, then run `npm run build:pages-example` and `npm run pages-example` so the Pages browser serves local manifests with search and URL copy controls.

For GitHub deployment, enable GitHub Pages via Actions and allow GHCR package publishing. Image builds run on standard `linux/amd64` runners without requiring a GPU, whereas GPU recipes require compatible NVIDIA drivers and container runtime on the host at execution time. Always verify public image pulls and live Docker installs before relying on a newly published registry. The canonical registry URL is `https://texlyre.github.io/chelys-recipes/api/recipes.json`.

| Recipe | App folder | Default port | Operations |
| --- | --- | ---: | --- |
| `arxiv` | `texlyre` | 9070 | `collect.arxiv` |
| `pdf-transform` | `texlyre` | 9074 | `transform.pdf` |
| `wikimedia` | `data` | 9071 | `collect.wikimedia` |
| `media-templates` | `data` | 9072 | `template.text`, `template.pdf`, `template.image`, `template.tones`, `template.speech`, `template.video`, `template.variants` |
| `image-transform` | `data` | 9073 | `transform.image` |
| `ffmpeg` | `data` | 9075 | `transform.clip`, `transform.compose` |
| `flux` | `mlyre` | 9076 | `generate.flux` |
| `wan` | `mlyre` | 9077 | `generate.wan` |
| `flux-fill` | `mlyre` | 9078 | `transform.inpaint` |
| `kokoro` | `mlyre` | 9079 | `generate.speech` |
| `siglip` | `mlyre` | 9080 | `analyze.embedding` |
| `ollama-qa` | `mlyre` | 9081 | `generate.qa` |
| `gaze-execution` | `explyre` | 9082 | `gaze-execution/1`: attention inference, OCR, PDF, reading, layout, conversion, device evaluation |
| `chat` | `core` | 9083 | `chat-completion/1`: interactive chat |
| `container-api` | `core` | 9084 | `container.invoke` |
| `container-stream` | `core` | 9085 | Configured WebSocket relay |
| `lyrelabs-rosbag` | `simlyre` | 8767 | ROS 1/2 bag inspection, decoding, and recorded streams |
| `lyrelabs-ros2` | `simlyre` | 8768 | Live ROS 2 acquisition and synthetic sensors |
| `lyrelabs-godot` | `simlyre` | 8769 | Headless Godot simulation |
| `lyrelabs-mujoco` | `simlyre` | 8770 | MuJoCo physics simulation |
| `lyrelabs-rl` | `simlyre` | 8771 | Gymnasium and PettingZoo simulation sessions |
| `lyrelabs-native-simulation` | `simlyre` | 8773 | Shared native simulation and policy learning |
| `lyrelabs-rapier` | `simlyre` | 8774 | Shared Rapier WASM physics |
| `lyrelabs-scientific` | `scilyre` | 8772 | Shared FITS, FASTA, BED, graph, PDB, and regular-grid field computation |

## Shared source and packaging

Canonical shared bridges are stored under `bridges/` (`acp/`, `storage/`, `typesetter/`, and `service/1/`), while tool adapters are stored under `providers/`. Running `npm run sync:bridges` copies canonical bridge files and explicit provider maps into each versioned recipe directory so every recipe remains independently installable. Always edit canonical sources and re-sync instead of editing copied files inside recipe folders. Passing `--providers providers.json` restricts execution to listed local providers only (never accepting arbitrary Python or shell commands from dataset configs).

## Protocol

Each request opens one WebSocket session on `/ws`. Sending `{"protocol":"media-execution/1","operation":"providers"}` returns `type: providers` with supported operation IDs. Execution requests send `operation: execute` and `spec: {provider, options, row}` alongside optional input size and SHA-256 descriptors. The service acknowledges each 64 KiB chunk with `inputReady`, verifies hashes, executes the provider, and streams `binaryStart`, binary frames, and `binaryEnd` containing a 4-byte big-endian manifest length, JSON manifest, and ordered media bytes verified by the client. Protocol bounds cap requests at 4 inputs, 16 MiB per input, 32 MiB combined input, and 128 MiB total output, returning `type: error` on failure.

Deploy endpoints only on trusted hosts. LyreLabs decrypts inputs before transmission, services bind to loopback by default, and Docker recipes expose ports only on loopback with no persistent worker datasets, remote shell, or direct Garage writes.

## Verification

Install the shared CPU and test packages (`fastapi`, `uvicorn`, `pytest`, `httpx`, `Pillow`, `PyMuPDF`, `torch`, `numpy`, `soundfile`, plus FFmpeg and eSpeak NG) and run:

```sh
npm run sync:bridges
python -m pytest tests -q
```

Automated tests cover provider registration, procedural renderers, transforms, licence filtering, binary framing, mocked neural adapters, and multi-service WebSocket round trips. Live remote downloads, Docker builds, live WebRTC pairing, and real GPU model inference require verification on target hosts. No model weights are distributed in this repository.

## Attention and chat services

`recipes/explyre/endpoint/gaze-execution/1.0.0` exposes attention models and evaluation engines solely over `/ws` via the Chelys bridge while keeping its authenticated HTTP engine private on container loopback. Device-side evaluation imports the same computation modules exported from LyreLabs. For local development inside `recipes/explyre/endpoint/gaze-execution/1.0.0`, install `requirements.txt` (including CPU ONNX Runtime), run `python gaze_service.py`, and point a `gaze-execution/1` descriptor at `ws://127.0.0.1:9082/ws`. Attention unit tests are located in `recipes/explyre/endpoint/gaze-execution/1.0.0/tests`.

`recipes/core/endpoint/chat/1.0.0` proxies an operator-configured OpenAI-compatible endpoint via `CHAT_API_URL` and optional secret `CHAT_API_TOKEN` so credentials never reach the browser. Launch it locally with `python service.py --protocol chat-completion/1 --providers providers.json --port 9083` and bind a `chat-completion/1` descriptor to `ws://127.0.0.1:9083/ws`.

### Container adapters

`recipes/core/endpoint/container-api/1.0.0` exposes `container.invoke` over `media-execution/1` backed by operator-owned `operations` JSON (supporting `raw`, `json`, and `none` request bodies, optional `queryKeys` allowlists, and bearer tokens sent without following redirects). `recipes/core/endpoint/container-stream/1.0.0` relays WebSocket text and binary frames over `container-stream/1` to a configured `upstream` with optional `origins` checks while Chelys handles WebRTC. For attention evaluation, configure `evaluationConfig` and `evaluationOutput` inside `/data` alongside optional `providersConfig` and `conversionConfig`.

### Managed scientific, robotics, and simulation endpoints

The eight `lyrelabs-*` containers under `recipes/simlyre/endpoint/` and `recipes/scilyre/endpoint/` are independent Docker-only Chelys services exposing `container-stream/1` plus provider capabilities over loopback-only listeners managed by Chelys. Install only the endpoints your workflow needs:

- **ROS bags (`lyrelabs-rosbag`)**: reads ROS 1 `.bag`, ROS 2 `.mcap` and `.db3`, and split recordings with `metadata.yaml` without installing ROS or simulation engines.
- **Live ROS 2 (`lyrelabs-ros2`)**: runs Jazzy on Linux with host networking, `rosDomainId`, and approved topic allowlists while keeping its control listener on loopback.
- **Physics and RL (`lyrelabs-godot`, `lyrelabs-mujoco`, `lyrelabs-rapier`, `lyrelabs-rl`, `lyrelabs-native-simulation`)**: bind through standard simulation service slots with operator-controlled scenes and bundled arena/reaching assets.
- **Scientific computation (`lyrelabs-scientific`)**: executes the same compiled TypeScript scientific core as LyreLabs for external Flow blocks.

Every endpoint accepts `wsPort` and an optional operator-owned `configJson` override (never put secrets or host paths in project settings). Shared stream providers are stored under `providers/streams/` and acceptance tests under `acceptance/streams/`. After modifying shared TypeScript computation in LyreLabs, run `npm run export:computation -- /path/to/chelys-recipes` followed by `npm run sync:bridges` here without hand-editing compiled files.

### Workflow-specific service recipes

Service recipes under `recipes/<app>/service/` are provisioning templates where every member remains independently configurable and Chelys manages local group lifecycle:

| Service ID | Owning app | Purpose |
| --- | --- | --- |
| `scientific-document-media-preparation` | `texlyre` | Document collection, PDF preparation, and media templates |
| `visual-attention-ocr-semantic-similarity` | `explyre` | Attention inference, OCR, and semantic similarity |
| `llm-question-generation-speech-synthesis` | `mlyre` | Ollama QA and Kokoro speech synthesis |
| `flux-image-wan-video-generation` | `mlyre` | FLUX image generation/editing and Wan video generation |
| `lyrelabs-ros-service` | `simlyre` | ROS 2 acquisition and ROSbag replay |
| `lyrelabs-simulation-service` | `simlyre` | Godot, MuJoCo, Rapier, RL, and native simulation |

### Browser and Chelys simulation parity

The Rapier and native simulation endpoints reuse the exported TypeScript provider adapters and session recorders from LyreLabs, while Godot shares its trusted arena scene with the browser build without bundling upstream WASM inside `chelys-recipes`. Always run `npm run export:computation` in LyreLabs and `npm run sync:bridges` in `chelys-recipes` after updating shared adapters.

## Numerical modelling endpoints

All four numerical modelling endpoints are stored under `recipes/circlyre/endpoint/`:

| Recipe | Default port | Providers |
| --- | ---: | --- |
| `lyrelabs-octave` | 8783 | `octave.capabilities`, `octave.execute`, `octave.control`, `octave.compute` |
| `lyrelabs-xcos` | 8784 | `xcos.inspect`, `xcos.simulate` |
| `lyrelabs-fmi` | 8785 | `fmi2.inspect`, `fmi2.cosim` |
| `lyrelabs-matlab-simulink` | 8786 | `matlab.capabilities`, `matlab.execute`, `simulink.simulate`, `simulink.extract` |

## Checking against Chelys and LyreLabs

With sibling directories `lyrelabs`, `chelys-recipes`, and `chelys-prerelease` (or explicit `LYRELABS_ROOT` and `CHELYS_ROOT` environment variables), build LyreLabs first and run the full compatibility checks from `chelys-recipes`:

```sh
npm ci
npm --prefix recipes/circlyre/endpoint/lyrelabs-physical/1.0.0 ci
npm --prefix recipes/codelyre/endpoint/lyrelabs-development/1.0.0 ci
(cd ../lyrelabs && npm run export:computation)
npm run validate
npm test
npm run test:compatibility
node ../lyrelabs/tests/acceptance/chelys-source.acceptance.mjs ../chelys-prerelease .
(cd ../lyrelabs && node tests/acceptance/native-task-transport.acceptance.mjs)
```

`export:computation` refreshes the physical solver bundle, numerical recipe bytes, development adapters, simulation adapters, and attention modules together. The compatibility check validates `api/recipes.json` through Chelys's registry loader, executes a WebSocket upload, and compares full traces against the client implementation. Older recipe versions remain reachable via each entry's `versions` list, and streaming chat 1.2.0 bridge files are pinned by SHA-256 in `scripts/bridge-pins.json` so accidental overwrites fail validation until explicitly reviewed.

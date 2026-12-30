# Install and connect Chelys services

First [set up the Chelys host](chelys.mdx). Choose a versioned endpoint or service recipe under `recipes/<app>/` in `chelys-recipes`. Each application groups its own service recipes by domain (such as `texlyre`, `codelyre`, `data`, and `mlyre`) so operators can deploy only the backends a workspace requires.

## Install and connect

Import the versioned recipe directory (for example `recipes/data/endpoint/media-templates/1.0.0` or `recipes/codelyre/endpoint/lyrelabs-development/1.0.0`), install it in Docker mode, and start the service. Chelys derives each endpoint identifier from the machine UUID and recipe ID. GPU-backed recipes require compatible NVIDIA drivers and the NVIDIA Container Toolkit, passing GPU selection as a normal Docker argument. Use a recipe's `connect` mode whenever a compatible endpoint is already running on your network. The persistent model volume caches model weights while user datasets stay on the workspace side. To run and verify a service directly in a local Python environment:

```sh
cd recipes/data/endpoint/media-templates/1.0.0
python -m pip install -r requirements.txt
python service.py --port 9072 --providers providers.json
```

Video and speech template providers depend on FFmpeg and eSpeak NG, so use the bundled Dockerfile when you want the complete runtime stack. Diffusion services require a CUDA-compatible PyTorch environment matching the wheel index declared in their Dockerfiles. For Ollama QA, start an Ollama server with a compatible model pulled, export `OLLAMA_URL` and `OLLAMA_MODEL` on the adapter host, and ensure the container can reach the host gateway or private network interface. Backend addresses are always controlled by the operator.

Register a direct WebSocket endpoint in LyreLabs under **Settings -> External tools -> Computational service recipes** using a descriptor like this:

```json
{"id":"templates-test","name":"Media templates","enabled":true,"protocol":"media-execution/1","transportConfig":{"type":"websocket","url":"ws://127.0.0.1:9072/ws"}}
```

Other endpoints share the same JSON shape with their own `id`, `name`, and port. Select the service inside Collection and run the configured rows. When several providers share a quota, the planner prioritizes available operations, logs rejected candidate rows before trying later alternatives, and aborts the run on transport or integrity errors.

## Provider inputs

| Provider | App folder | Inputs and operational constraints |
| --- | --- | --- |
| arXiv | `texlyre` | Accepts unversioned `row.arxivId` or `options.query` with zero-based `row.index`. Checks licence via OAI metadata (default allowlist CC BY 4.0 and CC0) and saves the versioned PDF. Pin collected assets for experiments since upstream listings change. |
| Wikimedia | `data` | Accepts `row.title` (`File:...`) or `options.query` with `row.index`, filtered by `options.licenses` and `options.mimeTypes` (JPEG and PNG by default, plus explicitly permitted Ogg, MP3, WebM, and MP4). Retains attribution and SHA-256 while requiring human review for third-party rights. |
| Templates | `data` | Generates deterministic text, ASCII PDFs, vector/text images, audio tones, eSpeak speech, video clips, and paired variants matching LyreLabs examples. |
| Transformations | `data` | Reads existing assets via `row.inputHashes` and preserves originals. Supports normalized `transform.image` (`crop`, `width`, `height`), one-based `transform.pdf` (`pages`), `transform.clip` (`format`, `start`, `end`), and `transform.compose` (MP4 plus WAV with `duration` and non-negative `audioOffset`, truncated to visual length). |
| FLUX and Wan | `mlyre` | Configured via `MEDIA_MODEL_PROFILES` (JSON mapping to `model`, `revision`, and optional `offload`, with legacy `MEDIA_GPU_PROFILES` accepted). Defaults to FLUX.1-schnell and Wan2.1-T2V-1.3B-Diffusers, reading `prompt` and `seed` per row and resolving checkpoints to commit IDs. Review licences and pin revisions. |
| FLUX Fill | `mlyre` | Requires explicit operator configuration of `MEDIA_FILL_MODEL` and `MEDIA_FILL_REVISION` (review noncommercial terms before choosing 1-Fill-dev). Accepts original image plus white-edit mask in `inputHashes`, enforces dimensions divisible by 16, and copies unmasked pixels verbatim. Live inference remains unverified. |
| Kokoro | `mlyre` | Accepts `options.template` or `row.text`, English `voice` (such as `af_heart`), and `speed`, returning 24 kHz WAV alongside model ID and parameters. |
| Ollama QA | `mlyre` | Accepts `row.text` or one image with `options.prompt` and a multimodal model. Preserves source assets and attaches draft question, answer, rationale, and model name as new fields. Always verify output manually. |
| SigLIP | `mlyre` | Runs `analyze.embedding` on one PNG/JPEG/WebP image or short UTF-8 string with `row.mime`, defaulting to Apache-2.0 SigLIP base under operator-pinned `SIMILARITY_MODEL` and `SIMILARITY_REVISION`. Used in Validation as an interactive check, with cross-modal thresholds calibrated per dataset. |

## Development tasks

Install `recipes/codelyre/endpoint/lyrelabs-development/1.0.0` for `development-task/12` and keep the persistent job and environment volumes intact across container rebuilds. Both task execution (`trustedTasks`) and package provisioning (`provisionEnvironments`) start disabled by default and must be enabled explicitly by operators only for trusted users and projects.

## Report compilers

To compile local reports directly inside the browser, open a `.qmd` file in the LyreLabs IDE or select **Compile** in Evaluation, choosing **Quarto (Python and R)** to execute Pyodide and webR cells or **Pandoc (static)** for static Markdown and notebook exports. Both browser modes run locally inside the workspace.

When you need the full Quarto CLI or a native TeX Live installation, install a typesetter recipe from `chelys-recipes/recipes/texlyre/typesetter/`, pair your account under **Settings -> Connectivity -> Chelys connection** (or import a direct client configuration under **Settings -> External tools -> Typesetters**), and verify the selected host before dispatching project files.

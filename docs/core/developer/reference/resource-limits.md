# Resource budgets and portable limits

Core checks file sizes before importing a project, saving a snapshot or passing data to an engine. The same checks apply to browser storage, device folders and remote projects. Device memory determines cache sizes separately.

## Set limits for a build

Set only the overrides a host needs in its `lyrelabs.app.ts`. For example, this host accepts projects up to 1 GiB and 5,000 entries.

```ts
limits: {
    projectBytes: 1024 ** 3,
    projectEntries: 5000,
},
```

The CLI checks these values when it composes the app. Each value must be a positive integer within the default ceiling. The archive budget must cover the project budget and a companion must fit within the source budget. Rebuild the host to apply changes. Packs and account settings cannot change them.

| Build option | Default | Applies to |
| --- | ---: | --- |
| `projectBytes`, `projectEntries` | 2 GiB, 10,000 | Unique file content and the number of files and directories |
| `archiveBytes` | 2 GiB | Buffered archive output and decompression |
| `modelBytes`, `evaluationBytes` | 2 GiB each | Model downloads and evaluation batches |
| `historyBytes`, `recordingBytes` | 2 GiB each | Retained history and packet archives |
| `mediaBytes`, `sourceBytes` | 128 MiB each | Media previews and editable session sources |
| `companionBytes` | 20 MiB | Auxiliary files |
| `editorBytes`, `gitBytes` | 2 MiB, 256 MiB | Text editing and Git transfers |

A project can hold a binary file too large to open as editable text. A lower local budget can also prevent a collaborator from opening a project created elsewhere. Protocol frames, decoder safety checks and service limits still apply.

## Current allocation contracts

Each project tree can contain up to 2 GiB of unique content, including a single file of that size. Identical objects count once per tree. When you compile a large input, the client splits it into chunks of up to 1 MiB. The bridge acknowledges each chunk and verifies the SHA-256 digest of the assembled file.

Walkthrough clips retain a separate 128 MiB media budget per file. The publisher validates referenced media directly, prunes unused editor-owned attachments before committing snapshots, and leaves manually managed files, other guides, and prior revisions intact. Walkthrough manifests stay bounded to 24 guides, 24 steps per guide, and 4 MiB per JSON manifest so focus and callout timelines fit within the limit.

Under **Settings -> Execution -> Media processing**, Automatic, Compact, Balanced, and High control capture and export quality (Automatic selects Compact on low-memory devices and Balanced otherwise) without changing persistence limits. Known-duration exports compute bitrate headroom while still checking encoded output size, and interactive captures approaching the portable cap finalize with a notice so captured footage is preserved, though an oversized late encoder chunk can still trigger an explicit error.

Lazy table layouts, native local record indexes, remote index caches, decoded bitmaps, and expanded MCAP pages share a common device-memory hint policy: hosts reporting 2 GiB or less halve default cache budgets, hosts reporting 8 GiB or more double them, and intermediate or unknown hosts keep defaults. These are per-cache bounds (not free-RAM probes), explicit lazy-layout options override them, and on-disk page geometry never changes. Single-frame video extraction uses decoder extent and pixel guards (independent of total video bytes), image editing enforces decoded pixel bounds (independent of compressed file size), and standalone point-cloud views share a 20 MiB and 250,000-vertex preflight.

## Resource-sensitive paths to verify

The table below summarizes representative limits across subsystems while the owning implementation remains authoritative. Reuse existing preference controls and avoid exposing internal guard numbers.

| Subsystem | Policy | Rationale and follow-up direction |
| --- | --- | --- |
| Project files, IDE trees, session archives | Fixed portable bounds | 2 GiB of unique content per file tree, 288 MiB unique session content, and 20 MiB auxiliary files (excluding recordings) stay identical across storage backends. Link large originals directly to avoid embedding duplicate copies. |
| Project archive export (`compat/project-archive.ts`) | Fixed 32 MiB optimization threshold | Avoids re-packing large local files solely for remote archive hash checks while still exporting remote revisions, targeting revision-identity comparisons next. |
| Native datasets and record materialization | Fixed materialization cap with lazy range reads | Linked source size stays decoupled from copied record budgets. Extend range-backed consumers and leave RAM caps fixed. |
| JSON/CSV codecs and lazy layouts | Fixed single-part and schema caps with adaptive caches | 64 MiB whole-file JSON/CSV parsing stays separate from dataset size because large tables stream through lazy layouts with stable page geometry. |
| Remote storage, index, and wire exchange | Fixed/negotiated wire chunk limits with local eviction | Local settings must not break endpoint compatibility, and remote index nodes remain capped at 4 MiB. |
| Acquisition journal and packet queues | Fixed chunk and pending-write backpressure | 16 MiB chunk and 32 MiB pending queue limits throttle producer backlog without capping total recording duration. |
| Journal playback and JSONL export | Fixed materialization bounds pending streaming | 128 MiB combined playback and 64 MiB JSONL output protect memory until incremental streaming export replaces full-track buffering. |
| MCAP range codec and ROS 1 conversion | Fixed allocation/index guards with adaptive page cache | 64 MiB allocation, 20 MiB full-member read, and 500,000 retained-message bounds do not cap bag file size. Range readers serve large costmaps, while large ROS 1 bags run on Chelys. |
| Presentation event metadata | Fixed schema bounds | 30-minute span, 80 ms event sampling, and 100 edited events keep manifests compact independently of video quality settings. |
| Audio decode, image tensors, media clips | Fixed decoded pixel and PCM bounds | Offline Web Audio decodes complete buffers under 256 MiB encoded and decoded guards preflighted by duration and sample rate. Arbitrary-length audio requires streaming demuxing. |
| NIfTI, FITS, point clouds, scientific arrays | Fixed exact computation limits | NIfTI enforces 64 MiB input, decompressed, and decoded bounds (16,777,216 float32 voxels). Support larger data through tiling or explicit preview downsampling without altering exact maths. |
| Evaluation batches and reports | Fixed batch/report bounds | 2 GiB materialized batches and 100 MiB reports guard browser memory. Scale large evaluations via incremental batch persistence without dropping samples. |
| Chat providers, attachments, threads | Fixed document and provider bounds | 16 MiB aggregate attachments and 2 MiB thread documents prevent runaway prompts. Reference project ranges directly to avoid inlining huge files. |
| IDE search, editor, notebooks, runtimes | Bounded materialized buffers | Full-text search and notebook JSON materialize in memory, while large binaries belong in specialized viewers. |
| Models and WASM assets | Fixed verified runtime constraints | Browser, WebGPU, engine, and package constraints vary per runtime and must not be bypassed with an unchecked toggle. |
| Simulation engines and environment definitions | Fixed engine/archive compilation bounds | Limits apply to compiled scene assets independently of logical simulation time or dataset size. |
| Annotations, histories, notifications | Fixed metadata complexity caps | Compact metadata preserves fast validation and UI responsiveness, splitting very large annotation sets across records. |
| Storage warnings, page sizes, refresh intervals | Existing registered settings | Browser quota estimates remain advisory while storage provider limits stay authoritative. |
| Decode/provider timeouts and retries | Scoped cancellation and provider deadlines | Individual deadlines guard stalled calls without imposing one global timeout across long valid runs. |

Long-term scaling for heavy formats relies on incremental streaming readers, chunked writers, and exact-result tests on large fixtures. Adaptive cache policies improve responsiveness without lifting browser quotas, Web Audio decode caps, or materialized scientific array bounds.

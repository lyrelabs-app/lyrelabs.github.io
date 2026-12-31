# Data and storage contracts

The storage architecture separates project identity, immutable content identity, lazy byte-range access, and review presentation state. Follow these contracts whenever adding a viewer, dataset adapter, archive format, or session type so raw byte ownership stays with the source while annotations and reviews remain independent durable resources.

## Data engine

Collection storage (`src/data/schema/`) pairs IndexedDB metadata indexes with lazy paginated readers (`src/data/schema/lazy.ts`) and modular native format adapters (`src/datasets/native-formats.ts`). Explore fetches bounded slices on demand so multi-gigabyte tables, volumes, and recordings open without exhausting browser memory.

## Schema-driven packages

Portable datasets use `"format": "lyrelabs-data/1"` structured into three parts: `manifest.json` (schema version, `config`, batched `records/*.jsonl`, and paths), `config.json` (metadata, field definitions, and review completion policies), and content-addressed blobs under `assets/<sha256>` checked against expected byte lengths and SHA-256 digests. Domain profiles under `src/datasets/` bind native datasets to default viewers and coordinate metadata.

### Dataset profiles

Register every `data-schema` inside a recipe and classify it under its field, task, or research collection so `projectDatasetSchemaOptions(tasks)` exposes it uniformly across library views, native readers, and export controls. Public releases in `src/datasets/public-sources.ts` reference the same schema IDs with pinned URLs, byte counts, record counts, and SHA-256 checksums. Single flat tables declare column names in output order:

```json
{
    "format": "lyrelabs-table-profile/1",
    "path": "iris.csv",
    "columns": {
        "sepal_length": "number",
        "sepal_width": "number",
        "petal_length": "number",
        "petal_width": "number",
        "species": "text"
    }
}
```

`decodeSchemaResource` expands profiles into `lyrelabs-table-dataset/1` mappings and selects the CSV, TSV, JSON, or JSON Lines codec from the filename. Columns accept `text`, `number`, `boolean`, and (in JSON) `scalar`, appending `?` for nullable fields so empty delimited cells or JSON nulls decode to `null` and round-trip identically through streamed or in-memory writers. Positional profiles assign `row-1`, `row-2`, and so on, disabling appends on direct CSV/TSV edits. Export as a full `lyrelabs-data/1` package whenever you need to preserve annotations, extra fields, or modified record IDs, or author a full table mapping for stable IDs, nested fields, and asset columns.

### Native collections

| Adapter | File matching | Edit and export behaviour |
| --- | --- | --- |
| Table mapping | Opens the declared table file | Edits CSV/TSV cells with type validation and revision checks (positional profiles disallow appends) |
| `table-set` | Matches explicit `filenames` or final BIDS entities like `events.tsv`, resolving relative media references (such as ESC-50) | Leaves source tables and linked media untouched while saving review fields in project overlays |
| `paths` | Matches relative paths and extensions inside a directory tree | Preserves source paths and asset identities across reviews |
| `image.yolo` | Pairs `images/<split>/<name>` with `labels/<split>/<name>.txt` (empty file for negative samples) | Exports reviewed label files per image after validating integer class IDs and normalized coordinates |

### Verify release round trips

Stage unmodified public release files under their original names in one folder and run both checks after building:

```sh
node --test tests/integration/datasets/dataset-profiles.test.mjs
node scripts/test/dataset-profiles.mjs /path/to/release-files
```

The verifier validates source digests and sizes, compares native pages against imported records, streams the full table to a temporary file, reloads the export, and verifies ordered record counts and typed digests regardless of CSV quoting or JSON whitespace.

## Project files and revisions

Revisioned file projects (`src/projects/project-files.ts`) store content-addressed blobs under `file-projects/objects/<sha256>` and immutable snapshots in `file-projects/index.json`. Exported project archives bundle `lyrelabs.json` alongside `projects/<uuid>/lyrelabs/`.

### Bind a collaborative document

Workspaces open a single Yjs document via `openProjectDocument` while IndexedDB persistence and room transport stay live. The `lyrelabs.documents.v1` map binds one `Y.Text` per linked file keyed by file project ID and validated relative path, normalizing offsets to LF while restoring original line endings when saving local drafts. Plugins observe membership and content via `useWorkspaceDocuments()`, re-checking text identity after async prompts, tracking local undo origins inside CodeMirror, submitting version-checked patches from structured editors, and mapping live collaborator pointers through `pointer` and `observePointers`. `src/compat/document-presence.ts` keys presence by Yjs text identity so cursor movement never triggers file-tree re-renders.

IDE review threads are stored separately from document text under `packages/plugins/ide/src/review/`: shared threads anchor via Yjs relative positions while local threads persist in project-scoped IndexedDB so comments and tracking marks stay out of compiler and formatter inputs. Structured edits call `commitText(value, changes, blocks)` with UTF-16 LF offsets (and optional `ReviewBlocks` / `loadReviewBlocks` resolvers for reordered records such as BibTeX entries). `projectReviews` serializes the optional `.lyrelabs-reviews.json` companion with relative paths, source hashes, offsets, discussions, and decisions (never raw Yjs state) outside `ProjectFileSnapshot`, tracks separate device-sync hashes, and warns before Git pushes if any ancestor commit contains review metadata.

Large Yjs updates use Chelys transport framing in `src/compat/project-peer.ts` to drain frames in order across WebRTC data channels. Shared documents exclude device permissions, account secrets and storage keys. The client sends saved Flow collections separately as validated JSON snapshots. Verify concurrent editing, CRLF preservation, offline recovery, and isolation with `node packages/plugins/ide/tests/browser/live-editing.browser.mjs`.

### Transfer saved revisions

`src/components/collab/SavedFiles.tsx` and `src/projects/peer-files/` coordinate saved revision sharing across pages, refreshing inventory one second after head changes (ignoring recovery checkpoints):

| Module | Responsibility |
| --- | --- |
| `session.ts` | Publishes active transfer route and revision summaries via Yjs awareness and withdraws offers on stop |
| `channels.ts` | Serves read-only storage reads over a dedicated project data channel with Chelys framing and backpressure |
| `paths.ts` | Excludes private paths and live-linked files from offers while preserving them locally on replacement |
| `catalogue.ts` | Indexes immutable blobs, validates paths and hashes, copies missing objects, and uses an encrypted namespace on remote storage |

Receivers re-verify offers and sender heads before committing each project independently via `projectFileStore.commitClean` while prior local revisions remain in history.

### Share project services

`src/projects/shared-services.ts` projects local recipes into sanitized public transport descriptors without leaking private init flags, account rooms, deployment variables, or credentials, binding user approval to owner identity and descriptor digest. `useSharedServices` advertises offers through awareness while `src/projects/collaboration/service-directory.ts` supplies approved descriptors to standard task, chat, storage, compiler, and LSP clients, tearing down channels whenever the workspace closes or sharing stops. Test IndexedDB, WebRTC peering, encrypted WebSocket storage, and approvals with `npm run test:browser:project-files`, or isolate framing using `LYRELABS_PEER_ICE=0 node tests/browser/platform/project-peer-files.browser.mjs`.

## Linked review identity

Device-linked assets receive a snapshot identifier `linked:<digest>` computed from dataset, record, asset index, byte length, and source revision without hashing the underlying file bytes. Viewer annotation transactions accept `linked:<digest>` only for that linked asset, while materialized execution continues to require full content digests. Renderers bind channel-specific annotations via `sourceChannel` (for instance ROS camera labels filter by topic, frame, and log timestamp), and raster renderers opt into `visual-surface.ts` (`data-visual-surface` and `visual-sized-content`) so fit and zoom controls scale media and overlays together without altering coordinates. Contextual annotation actions render inside the shared in-flow viewer row and collapse when empty.

MCAP's message index exposes a scoped `withPayload` range reader that validates message identity and leases decompression windows across slices so occupancy-grid and large-payload consumers stream bounded ranges with cancellation between slices while contiguous decoders retain allocation guards.

### Portable linked viewer sessions

Version 8 viewer sessions support a `linkedOriginal` locator in place of embedded media (disallowing source composition, executable experiments, embedded media, and unrelated annotation targets while preserving annotation IDs, channels, timestamps, and presentation). Each locator stores dataset/record/asset IDs, revision, MIME type, size, and a bounded SHA-256 fingerprint sampled over at most five 64 KiB windows (not a whole-file checksum). Reopening validates the file through mounted datasets or device links without serializing file handles, rebinds annotations to the live snapshot, and opens a fresh Explore tab leaving the external file untouched. Session groups and archives store only the session envelope, annotations, and locator metadata without copying external bytes.

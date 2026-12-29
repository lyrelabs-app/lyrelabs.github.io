# CAD modelling

An editable CAD design is stored as a standard environment Flow so the feature list in [Environments](../../user/environment-design.mdx) and the graph blocks in Flows share identical parameters and connections. Explore previews standalone CAD files directly without creating a design.

## Chat actions

Inspect feature parameters with `cad_features`, discover saved models with `list_cad_designs`, and read revisions with `read_cad_design`. Both `validate_cad_design` and `save_cad_design` accept a name for new models or an `id` and `revision` for edits, plus an optional `attachment` ID for imported files (for STEP assemblies, set `attachment` to the root document and `parts` to referenced attachment IDs). The importer resolves local references, rejects ambiguous names, stages geometry in memory before applying feature edits, returns measurements and a preview during validation, pins source revisions on save, and opens the editor via `open_cad_design`.

## Feature history

The `lyrelabs.mesh-viewport` recipe registers the `cad-design` scope, `cad.history` data type, and CAD nodes, with parameter schemas, defaults, choices, and ranges defined in `cadFields` inside `cad-schema.ts` (millimetres for lengths, degrees for angles). Each feature appends a record to its transient input history, wired numeric inputs override saved fields at execution time, and suppressed features pass upstream geometry through unchanged. Saved documents retain only the nodes, settings, and pinned asset references needed to rebuild the solid.

| Nodes | Geometry behaviour |
| --- | --- |
| `cad.box`, `cad.cylinder`, `cad.sphere` | Box anchors at its minimum corner, cylinder extends along +Z from base centre, and sphere centres at the origin |
| `cad.cone`, `cad.torus` | Positive second radius builds a cone frustum or defines the torus tube radius |
| `cad.extrude`, `cad.loft` | Closed XY polygons as space-separated `x,y` pairs (auto-closing last to first), supporting twist on extrude and dual Z-separated profiles on loft |
| `cad.revolve` | Radius-Z profile swept around the Z axis through the configured angle |
| `cad.import` | Resolves pinned blobs through `input.file-project` and `input.project-file`, preserving revisions across copies |
| `cad.fillet`, `cad.chamfer`, `cad.shell` | Filters all or directional edges, with shell removing a planar face on the chosen side and offsetting walls inward |
| `cad.transform`, `cad.mirror` | Applies origin scale, X-Y-Z rotation, then translation, or reflects across the plane normal |
| `cad.mate` | Solves consecutive solid mates jointly using 1-based body and topology indices |
| `cad.pattern`, `cad.circular` | Count includes the seed body, omitting duplicate endpoints on full revolutions |

Boolean `operation` values combine features via `add`, `cut`, `intersect`, or `new` (keeping separate bodies whose volumes sum independently, so overlapping instances count twice). `cad.build` evaluates the full feature history inside Open CASCADE and returns the model asset alongside exact BREP area (mm²), volume (mm³), bounding box, and solid, face, and edge counts (open shells report zero enclosed volume).

## Solve sketches and assemblies

`cad.extrude`, `cad.revolve`, and `cad.loft` store profile polygons in `points` and semicolon- or newline-delimited constraints in `constraints` (plus `points2` and `constraints2` for lofts), such as `fix 1 0 0; horizontal 1 2; distance 1 2 40` or `angle 1 2 2 3 90`. The solver partitions sketches by connected vertices (up to 384 scalar equations over 96 vertices per group), computes local degrees of freedom from Jacobian rank, flags redundant equations separately, and converges from the supplied seed coordinates.

Assembly mates bind `body`, `reference`, `joint`, `frame`, `target`, `alignment`, `offset` (mm), and `angle` (degrees) using frames evaluated at the start of the mate group (`face:3` references the third face before mating, so re-verify indices after topological cuts). `properties.assemblies` reports fixed bodies, solved transforms, residuals, rank, and remaining degrees of freedom per group.

## Submit a command batch

Both the command line and Chat actions call `executeCadCommands`, so `validate_cad_design` and `save_cad_design` accept `commands` as an alternative to explicit `features` and `remove` arrays:

```json
{
  "name": "Mounting plate",
  "commands": "BOX 80 40 8; CYLINDER radius=5 height=#1.height+2 x=40 y=20 z=-1 operation=cut"
}
```

The command parser resolves units, batch variables, and `#index` references locally without host filesystem or script access. `SET` evaluates once during parsing (use Flow port connections for dynamic inputs), and interactive `UNDO`/`REDO` commands are disallowed inside batches.

## Create a model from code

Build CADLyre with `npm run build` to stage the WebAssembly kernel, then run this script from `.lyrelabs/generated/` via `node --input-type=module`:

```js
import { createNodeRegistry } from './app/src/flows/catalogue.js';
import {
    cadRow, runDesign,
} from './app/src/recipes/packages/lyrelabs.mesh-viewport/cad-document.js';

const design = {
    id: 'plate',
    name: 'Drilled plate',
    format: 'step',
    tolerance: 0.1,
    rows: [
        cadRow('box', { width: 30, depth: 20, height: 5 }, 'blank'),
        cadRow('cylinder', {
            operation: 'cut', radius: 3, height: 7, x: 15, y: 10, z: -1,
        }, 'bore'),
    ],
};
const { properties } = await runDesign(
    design, createNodeRegistry(), new AbortController().signal, async () => undefined,
);
console.log(properties.volume);
```

This prints `(30 × 20 − π × 3²) × 5` mm³ because the bore extends 1 mm past both faces. Pass a project snapshot reader as the fourth argument to `runDesign` for designs containing imported parts. `cadDocument` emits a standard Flow and `readDesign` traces named ports backward from `cad.build`, so keep branched graphs or connected parameter inputs in Flows where editing the linear CAD view cannot discard extra wiring.

## Geometry and execution

Open CASCADE workers load lazily, terminate immediately on cancellation, reuse idle workers across edits, and serialize concurrent jobs to protect the virtual filesystem. The IGES worker reconstructs CSG primitives, sweeps, boolean trees, subfigures, and assemblies in millimetres, renders unbounded reference planes as zero-area outlines, and saves both originals and sewn native BREP copies (leaving open surfaces open and rejecting wire-only inputs as solids). Multi-file STEP imports trace `DOCUMENT_FILE` links across supplied files, STL editing sews closed manifold meshes and merges coplanar faces before computing properties, and STEP, IGES, and BREP exports preserve analytic geometry while binary STL exports triangulated surfaces.

### DXF surfaces

The DXF reader resolves block transforms and units before collecting profiles and faces. Closed XY profiles map to editable extrusions, while 3D face sets without closed profiles sew through the STL pipeline into a native BREP stored beside the source DXF (retaining free boundaries on open sheets and refusing incomplete face sets). Unsmoothed polygon grids, polyface meshes, and `MESH` base cages load directly, while subdivided meshes display their control cage with a **Partial preview** warning so malformed splines or faces do not hide valid sibling geometry.

## Verify a change

Run unit, workbench, and DXF editing checks from `.lyrelabs/generated/`:

```sh
node --test tests/unit/viewers/cad-kernel.test.mjs
python3 scripts/examples/projects/generate-cad-workbenches.py
node tests/browser/examples/cad-workbenches.browser.mjs
node tests/browser/viewers/cad-dxf-edit.browser.mjs
```

The workbench check verifies analytical volumes on packaged designs, suppresses a cut, and exports STEP, while the DXF test cuts a tetrahedron, validates BREP round-trip volume, and checks open-sheet area. See [Build the documentation](../documentation.md) for regenerating example walkthroughs.

## Check imported geometry

Populate the verified fixture cache through [Viewer compatibility](./viewer-compatibility.mdx) (where [geometry results](./viewer-results/geometry.mdx) compare browser surfaces against native Open CASCADE and `ezdxf`), then run the acceptance suites:

```sh
node tests/acceptance/cad-roundtrip.acceptance.mjs
node tests/acceptance/cad-assembly.acceptance.mjs
node tests/acceptance/cad-iges.acceptance.mjs
node tests/acceptance/cad-document.acceptance.mjs
```

These checks compare face counts, surface areas, and volumes against native references, confirm BREP export/reimport and three-axis translations preserve topology and bounds, validate repeated assembly instances and zero-area IGES reference planes, and confirm public survey files render complete geometry rather than metadata panels or partial previews.

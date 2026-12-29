# Check CAD imports

## Verify CAD geometry

Because `cadquery-ocp` pins a different VTK release than the general viewer verifier, install it in an isolated Python environment after populating the browser benchmark cache:

```sh
python -m pip install cadquery-ocp==7.8.1.1.post1 ezdxf==1.4.5
python scripts/docs/viewers/cad_reference.py
```

The verifier counts trimmed BREP faces, integrates exact surface areas, and computes STEP bounding boxes from a dedicated native tessellation so loose construction curves never inflate bounds. For DXF drawings, `ezdxf` expands block instances and flattens model-space paths to verify entity counts, path lengths, and bounding boxes against browser mesh-viewer measurements. See [geometry results](reference/viewer-results/geometry.mdx) for source files, plots, and tolerances.

# Simulation and scientific viewer contracts

Use the shared provider interfaces for dynamic simulations and the viewport contracts for scientific data. The simulation provider advances the physics state at each step. Viewers display the resulting observations and send user input back to the provider as typed actions.

## Simulation providers

All simulation providers (`lyrelabs.simulation-mujoco`, `lyrelabs.simulation-rapier`, `lyrelabs.simulation-godot`, `lyrelabs.simulation-native`, `lyrelabs.simulation-gymnasium`, `lyrelabs.simulation-pettingzoo`, and `lyrelabs.simulation-remote`) implement one session interface supporting `reset`, `step`, declared observation and action spaces, WebGL scene projection, and optional binary checkpoint codecs. Browser engines declare runtime assets in `browser-assets.json` staged under `app/vendor/simulation/<id>/`, while native scene renderers bundle through `ui-assets.json` during `scripts/build/bundle-ui.mjs`.

## Scientific viewers and viewport inputs

Coordinate-aware viewers (FITS WCS astronomy, genomic sequences, geographic maps, molecules, 3D meshes, spectrograms, and regular fields) bind directly to project sources and preserve calibrated coordinates across pan, zoom, refresh recovery, and annotation overlays. Project-bound ONNX models read calibrated image regions and tensors directly from active viewports or dataset records.

## Experiment design

`lyrelabs.experiment` and `lyrelabs.environment-composition` define trial loops, stimulus schedules, timing routines, and response logging that compile into standard Flow graphs.

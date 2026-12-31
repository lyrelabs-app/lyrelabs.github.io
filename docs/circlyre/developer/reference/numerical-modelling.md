# Numerical model interoperability

Numerical model import, physical-network simulation, and script execution all run on shared Flow runtime contracts. Start from the owning importer or execution profile below and verify both browser execution and connected Chelys backends.

## Architecture

Single-rate, multirate, and continuous-time models run inside the standard Flow executor using versioned execution profiles that store solver selection, step size, sample rates, tolerances, and horizon limits. Each importer is packaged as an independent recipe:

| Recipe package | Scope |
| --- | --- |
| `lyrelabs.import-circuit` | Translates SPICE, LTspice, CircuitJS, and KiCad nets into the physical execution profile |
| `lyrelabs.import-simulink` | Parses Simulink `.mdl` and `.slx` block diagrams |
| `lyrelabs.import-modelica` | Translates `.mo` models into physical networks, state-space blocks, or nonlinear DAE systems |
| `lyrelabs.import-xcos` | Parses Scilab `.xcos` and `.zcos` diagrams |
| `lyrelabs.import-fmi` | Loads FMI co-simulation and model-exchange descriptors |
| `lyrelabs.import-octave` | Imports control workspaces and `.omodel` files (`lyrelabs.development-octave` executes scripts on `xoctave-wasm`) |
| `lyrelabs.numerical-model` | Supplies integrators, delays, transfer functions, state-space blocks, signal generators, scopes, and callable numerical subflows |

See [CAD modelling](./cad-modelling.md) for parametric solids and [Import compatibility](./import-compatibility.mdx) for benchmark suites and numerical error plots.

## Modelica translation

The Modelica importer resolves local classes, short class definitions, records, inheritance, instance modifiers, `within` scopes, and qualified, grouped, or wildcard imports (requiring qualification on ambiguous wildcard hits). `encapsulated` classes reach enclosing package definitions by qualified name, `outer` binds to the nearest enclosing `inner` scalar of matching type, and `inner outer` supplies an updated value to children while preserving the enclosing value locally. `replaceable` classes, components, and functions (such as `replaceable function policy = Rules.Shift`) support instance `redeclare`, `redeclare model extends`, `redeclare replaceable`, `constrainedby` defaults, `final` locks, and package aliases while validating public interfaces and argument/return types.

Structural `Integer` parameters size dependent arrays (such as `Real terms[n+1]`), reject dependency cycles, check `min`/`max` bounds after inheritance overrides, expand arrays into scalar declarations within the 150-declaration limit, preserve empty shapes, support `:` inference, `end`, whole-array `connect`, matrix-vector equations (`der(x) = A*x + b*u`), elementwise `a.*b`, `sum(...)`, negative/descending iterators, Boolean indices (`false`, `true`), and ordered enumeration indices. Advisory OpenModelica tearing annotations are logged without overriding the native elimination order, and OpenModelica CLI flags remain inactive. Setting `StartTime == StopTime` evaluates initial conditions once, unbound top-level `Real` inputs default to zero, constant-only models trace bound scalars, and `assert(condition, "message")` checks constants at translation time and changing conditions at mode transitions (halting with the model message and timestamp on failure).

The `numerical.modelica` block accepts a `.mo`/`.zip` file, scalar `Size`, and named `Parameters` bus, specializing parameters once per run and executing the generated graph on the experiment clock. Enumerations preserve declaration order (`Integer(state)` is 1-based, `Stage(i)` checks bounds), replaceable enumerations resolve per instance, and package lookup tables support fixed cross-package shapes such as `size(Axis.grid, 1) + Axis.extra`. Pure [Modelica functions](https://specification.modelica.org/maint/3.6/functions.html) support named defaults, tuple outputs `(x, y) = f(u)` and `(, y) = f(u)`, simultaneous algorithm updates, array arguments/broadcasting, slices (`A[:, j]`, `x[end:-1:1]`), runtime-sized local arrays resized via bounded integers or whole-array assignment, mode-switched slice equations preserving total scalar count, matrix helpers (`cat`, `promote`, `transpose`, `symmetric`, `diagonal`, `identity`, `outerProduct`, `cross`, `skew`), inheritance via `extends`, compile-time recursion on fixed integers, and scalar `Modelica.Math` / `external "C"` math mappings (`fabs`, `pow`, `hypot`, `fmin`, `fmax`) without loading native binaries.

Fixed affine models accept up to 64 scalar Real variables (16 states in state-space blocks, larger systems in one numerical solver), while nonlinear and event-driven models accept up to 24. Parameter conditions select equations and `connect` statements before expandable connector members resolve, while continuous conditions require matching equation counts per branch. `algorithm` and `initial algorithm` sections substitute assignments sequentially across import-time loop bounds. Scalar physical connectors equate potentials and conserve flows, [expandable connectors](https://specification.modelica.org/maint/3.6/connectors-and-connections.html) propagate declared bus members without allocating unused ones, and [stream connectors](https://specification.modelica.org/maint/3.6/stream-connectors.html) evaluate mass-weighted `inStream` / `actualStream` with continuous blending to arithmetic mean below `1e-8` total inflow.

Nested `der(...)` calls introduce shared intermediate states needing initial conditions:

```text
model Oscillator
  output Real x(start=1, fixed=true);
initial equation
  der(x) = 0;
equation
  der(der(x)) + 4*x = 0;
  annotation(experiment(StopTime=1, Interval=0.01, Tolerance=1e-8));
end Oscillator;
```

`Tolerance` selects adaptive RK45 for state-space models and adaptive backward Euler for physical networks while reporting on `Interval` (adjusted to hit `StopTime`). Mechanical flanges group rigid connections into joints (`Mass` locates flanges from centre and length `L`, `Inertia` uses angular velocity `w`, relative mechanical sensors read `flange_b - flange_a`, relative thermal sensors read `port_a - port_b`). Unsupported external calls require a full external Modelica compiler.

| Model class | Implementation path |
| --- | --- |
| Electrical and thermal networks | `physical-nets.ts` creates shared junctions matching the Xcos importer |
| Affine equations | `descriptor.ts` reduces the derivative pencil and solves consistent initial constraints |
| Nonlinear constraints | `nonlinear.ts` uncovers hidden constraints, differentiates them, and projects states after each step |
| Implicit derivative laws | `implicit.ts` integrates regular implicit stages with TR-BDF2 |
| Conditional equations | `switched.ts` selects the reduced active system on every mode transition |

### Constraint reduction

For nonlinear DAEs, the reducer matches equations to unknowns, differentiates hidden constraints into auxiliary derivatives within the 32-coordinate budget, verifies rank, and projects initial states onto the manifold (using specified initial derivatives or incoming mode rates to disambiguate branches). It avoids dividing by vanishing states when eliminating reaction multipliers or combining state-dependent mass-matrix rows, mixes analytic and numerical Jacobians for projection and TR-BDF2 stages, applies explicit `fixed=true` initializations ahead of fallback start guesses, and handles singular starts (`time*der(x) + x = sin(time)`) using up to 64 temporary differentiated coordinates.

The reducer extracts safe polynomial roots (`(x*y)^3 = 8*z^3 -> x*y = 2*z`, while even powers keep both signed roots), cancels isolated time-factor zeros when terms reconstruct exactly, checks discriminants for exact polynomial squares at smooth branch crossings (`q^2 = (time - 0.5)^2`), identifies tangential outgoing branches from incoming rates and second derivatives, and inverts odd powers of rates when the driving term is independent of that rate. See [DAE examples](./import-results/equations.mdx#differential-algebraic-equations) for reference comparisons.

### Events and changes of index

The solver performs index reduction separately for each discrete mode (in `latch.mo`, free motion is index 1 while latching turns the position lock into an index 3 system exposing the reaction force). At mode crossings, states transfer by name, constraints re-project, and failed transitions roll back to the previous step. `when` clauses support `reinit`, held discrete Real/Integer/Boolean assignments, `initial()`, `edge(b)`, `change(x)`, `pre(x)`, vector conditions, `elsewhen` priority, and independent `sample(start, interval)` clocks. Simultaneous coupled Real equations solve via damped Newton, Boolean/bounded-Integer feedback exhaustively checks up to 4,096 assignments (stopping on ambiguity or inconsistency), and models support up to 12 independent switching relations.

## Physical networks

The circuit editor and Flow canvas share `FlowDocument`, storing optional schematic positions and quarter-turn rotations independently of block layout while keeping results live across visual moves. Circuit ZIPs resolve relative includes through the shared archive reader (using `circuit.json` when needed). SPICE `.op` replaces capacitors with voltage sensors and inductors with current sensors to seed transients without `UIC`, and `onProfileTrace` streams downsampled min/max envelopes to the timeline.

| Domain | Supported components and sign conventions |
| --- | --- |
| Electrical | Ground, junction, independent/controlled voltage and current sources, R/L/C, diodes, finite-resistance switches, and voltage/current sensors (positive current `p -> n`) |
| Electronics | Diodes (series/parallel resistance, recombination, high injection), Ebers-Moll/Gummel-Poon BJTs (3- and 4-terminal substrate models), Level 1–3 MOSFETs (with bulk junctions and capacitances), finite-gain op-amps, and controlled sources |
| Thermal | Junctions, fixed temperatures, heat capacity, conduction, convection, heat sources, and sensors (positive heat flow `a -> b`, absolute kelvin) |
| Mechanics | Translational sliding joints, rotational shafts, masses/inertias, springs, dampers, fixed supports, and signed force/torque conventions |
| Liquid | Constant-pressure/temperature reservoirs, mixing junctions, thermal storage volumes, reference tanks for closed loops, and series mass-flow sensors |
| Gas | Compressible chambers, pressure boundaries, restrictions, and sensors (positive flow `p -> n`, type-distinct from liquid) |
| Coupling | Electro-thermal resistors injecting dissipated power into thermal junctions with sampled temperature feedback |
| Control | Scalar sources, logic, comparators, switches, lookup tables, gains, math blocks, saturation, relays, discrete PIDs (period must be an integer multiple of output interval), and scopes |

### SPICE device models

Circuit and nominal temperatures default to 27 °C and scale once per analysis from `.temp`, `.options temp`, `.options tnom`, model `TNOM`, and per-device `TEMP`/`DTEMP`. Diodes model `ISR`, `NR`, and `IKF`. BJTs model `IKF`, `IKR`, `ISE`, `ISC`, `NE`, `NC`, `VAF`, `VAR`, bias-dependent `TF` (`XTF`, `VTF`, `ITF`), optional `.options gmin` shunts, and 4-terminal substrate junctions (`SUBS`, `ISS`, `NS`, `CJS`, `VJS`, `MJS`, `XCJC`). Level 2 MOSFETs apply `UCRIT`, `UEXP`, `NEFF`, continuous forward body-bias limits, and Meyer charge, while Level 3 MOSFETs compute mobility degradation (`THETA`), drain feedback (`ETA`), velocity saturation (`VMAX`), and weak inversion (`NFS`) across DC, AC, and transient analyses.

### SPICE simulation

Netlists with BSIM models (Levels 4, 5, 8/49, 14/54) or dynamic `.control` logic run inside `numerical.spice` backed by the same ngspice 46 WebAssembly worker across browser and Chelys (fresh in-memory FS per run, validated commands even in untaken branches, 30 s timeout, 256 MiB heap limit, immediate termination on cancel). `.step` and `.temp` directives expand up to 16 Flows (first step varying fastest), `.func` expressions expand inside `.meas`, and analyses cover `.op`, `.dc`, `.ac`, `.tran`, `.tf`, `.sens`, `.noise`, `.pz`, scattering, distortion, and `.four` / `fourier` / `fft` / `spec` / `linearize` / `setplot`. LTspice schematics flatten hierarchy and symbol pin order before lowering to decks while keeping source symbols archived.

The `series` output (`signals.series`) stays within 10,000 samples, 127 channels, and 200,000 total values (preserving solver times on transients, complex magnitude/phase in degrees, signed poles/zeros, and noise densities), `log` contains text output, and `archive` (`binary.blob`) packages up to 31 files totaling 12 MiB from `write`, `wrdata`, and redirected `print`/`echo` via validated numeric slots mapped back to relative paths. See [SPICE netlists](./import-results/circuits.mdx#spice-netlists) and [circuit designs](./import-results/circuits.mdx#circuit-designs).

### Integration

| Mode | Implementation | Operational bounds |
| --- | --- | --- |
| Fixed backward Euler | Modified nodal analysis, pivoted linear solve, consistent storage starts | One step per output interval with step-size-dependent numerical damping |
| Adaptive backward Euler | Compares full step against two half-steps under scaled abs/rel storage tolerances | Splits intervals at scheduled step actuators and refines memoryless relay crossings while output and PID clocks remain fixed |
| Nonlinear equilibrium | Damped Newton with residual checks for diodes, Darcy pipes, and valves | Up to 32 unknowns via finite differences, 64 dense linear, or 256 electrical unknowns via analytic sparse Jacobian |

Concurrent independent runs execute via `executeNumericalBatch` (`src/domains/numerical-model/batch.ts`, capped at 16 runs and 1.2 million node samples), while remote physical service runs execute serially.

### Water and steam

`water-if97` provides saturation tables and `water-if97-full` evaluates [IAPWS-IF97](https://iapws.org/technical-guidance/release/IF97-Rev) regions 1, 2, and 4 from 1 kPa to 10 MPa. Two-fluid pipes transport signed phase fluxes between junctions, while sealed wet-steam shock tubes use HLL fluxes with Courant-limited steps and reflecting ends across equilibrium (`conversion = 0`), shared-velocity non-equilibrium, and full two-fluid relaxation modes.

`phase-shock.ts` advances partial density, momentum, and total energy per unit volume, enforcing unit total volume fraction, accounting for drag and mass-transfer mixing heating inside the pressure solve, clamping superheated liquid and supercooled steam within 25 K of saturation, and handing full flow to dry steam after complete evaporation. Always test mesh and relaxation sensitivity when slip is large.

### Variable-area nozzle

`physical.steam-nozzle` integrates piecewise-linear area profiles with balanced static wall pressure forces, Darcy or smooth-wall friction, fixed upstream reservoir inlet, and configurable `outletMode` (`velocity`, subsonic `pressure` capped at sonic outflow, or `extrapolate`). Supplying `evaporationPrandtl` couples spherical droplet conduction heating (`Nu = 2`, scaling Stokes time by liquid fraction^(2/3), adding `1.5 Pr τ x / max(1 − x, q)` in superheated vapour), and specifying `dropletCount` uses [IAPWS dilute steam viscosity](https://iapws.org/public/documents/FPpx6/visc.pdf#page=5), Cunningham slip, Schiller-Naumann drag, and the [Gyarmathy correction](https://doi.org/10.1177/0957650918758779) `1 + 3.18 Kn`.

Wall-tap pressure models add an optional diagnostic channel leaving bulk conservation unchanged: `inlet` applies the [Waltrup-Billig correlation](https://backend.production.deepblue-documents.lib.umich.edu/server/api/core/bitstreams/82ffc403-7c5a-4620-b4f1-e8a401e07108/content#page=69) (`50r + 170r² = z (M² − 1) Reθ^(1/5) / √(Hθ)`), `sidewalls` locates the shock foot by compression centroid and adapts [Gillespie and Sandham](https://www.cambridge.org/core/journals/flow/article/numerical-study-of-the-effect-of-sidewalls-on-shock-train-behaviour/65EA928A3BB4127D1125CF5AE5CB3A77) blockage `B`, `momentum` bounds pressure recovery by inlet momentum deficit `F = ρU²[A(δ*) − A(δ* + θ)]`, and `dryout` computes a wet-wall dew-point upper bound when dry flow persists for at least one transverse acoustic crossing (`Σ Δx c / (u H) >= 1`). See [Wet steam benchmarks](./benchmarks.mdx#momentum-deficit-and-pressure-recovery).

### Remote execution

The physical endpoint advertises `physical.simulate.v1`, and `requiredPhysicalProviders` in `physical-service.ts` verifies granular graph capabilities before dispatch:

| Feature | Required capability ID |
| --- | --- |
| Diode series/parallel resistance or Early voltage | `physical.electronics.spice.v1` |
| Diode recombination and high injection | `physical.electronics.injection.v1` |
| Gummel-Poon BJT charge, leakage, transit time | `physical.electronics.bipolar.v1` |
| Substrate and split depletion capacitance | `physical.electronics.depletion.v1` |
| BSIM or control-script ngspice deck | `physical.electronics.ngspice.v1` |
| SPICE control-script output files | `physical.electronics.ngspice-files.v1` |
| Level 2 / Level 3 MOSFET | `physical.electronics.mos2.v1`, `physical.electronics.mos3.v1` |
| AC, DC, and nested sweeps | `physical.electronics.analysis.v1`, `physical.electronics.dc.v1` |
| Transistor charge, bulk MOSFET, sequential logic | `physical.electronics.transistor.v1`, `physical.electronics.substrate.v1`, `physical.electronics.sequential.v1` |
| Variable-area nozzle and wet/sidewall/momentum/dryout/pressure models | `physical.shock.nozzle.v1`, `wet-nozzle.v1`, `nozzle-transport.v1`, `wall-recovery.v1`, `wall-dryout.v1`, `pressure-outlet.v1` |
| Isothermal gas, Noble-Abel co-volume, regulator | `physical.gas.isothermal.v1`, `physical.gas.noble-abel.v1`, `physical.regulator.v1` |
| Solid-liquid, mixed, transport, table, two-fluid, properties, continuity, two-temperature, compressible cell, IF97, pressure-slip | `physical.phase.{solid-liquid,mixed,transport,table,momentum,properties,continuity,two-temperature,compressible-cell,water-if97,pressure-slip}.v1`, `physical.water.if97-ph.v1` |
| Shock tube HLL, two-fluid, finite relaxation | `physical.shock.{hll,two-fluid,relaxation}.v1` |

## Control workspaces and feedback

The MAT reader imports dense and sparse real SISO state-space matrices up to 128 states (inferring a step from eigenvalues when `dt` is omitted), while `.omodel` imports declarative control blocks directly. Closed-loop Simulink feedback through integrators or strictly proper continuous blocks evaluates at integration stages without artificial unit delays, whereas instantaneous algebraic loops require a solvable algebraic relation.

## Xcos mapping

The Xcos importer reads XML diagrams and zipped `content.xml` archives with bounded binary dictionaries, resolving polarity by terminal ordering and rejecting ambiguous boundaries, arbitrary executable expressions, and unknown binary payloads.

| Xcos blocks | LyreLabs mapping |
| --- | --- |
| Resistor, Capacitor, Inductor, Ground, ConstantVoltage, ConstantCurrent | SI electrical blocks (missing initial storage defaults to zero with an import note) |
| Switch, CVS, CCS, VoltageSensor, CurrentSensor | Finite-resistance switch, controlled sources, and voltage/current probes |
| HeatCapacitor, ThermalConductor, FixedTemperature, FixedHeatFlow, TemperatureSensor, HeatFlowSensor | Literal-parameter thermal blocks |
| `IMPSPLIT_f`, implicit links, `SuperBlockDiagram` | Shared typed junctions matching implicit and scalar boundaries up to 8 nested levels |
| `SourceP`, `PuitsP`, `PerteDP`, `Flowmeter` | Pressure boundaries, constant-density Darcy pipe, and mass-flow sensor (rejects enthalpy boundaries) |
| `VanneReglante` | Opening `[0, 1]` valve using Scilab 6.1.1 density `998 kg/m³` (accepting default `0` or `998` only) and regularization below `1 kg/s` |
| Mechanical blocks (`Inertia`, `Mass`, `Spring`, `Damper`, sensors) | Literal aliases for native mechanical blocks (verify port order in `physical-import.ts`) |
| `SPLIT_f`, `STEP_FUNCTION`, `RAMP`, `CONST_*`, `GAIN*` | Scalar fan-out (rejecting unconnected/ambiguous drivers) and standard numerical blocks |

## Provisioning and tests

Octave WASM staging verifies against `codelyre/packages/recipes/lyrelabs.development-octave/browser-assets.json` (overridable with `LYRELABS_OCTAVE_WASM_DIR`, `LYRELABS_OCTAVE_WASM_TAG`, or `LYRELABS_REQUIRE_OCTAVE_WASM=0`). Unit, contract, and browser tests reside in `tests/unit/numerical/*.test.mjs`, `tests/contracts/flows/numerical-appearance.test.mjs`, and `tests/browser/execution/octave-toolchain.browser.mjs`.

### Reference calculations

Compile core and run the independent SciPy + `iapws==1.5.5` cross-checks from `.lyrelabs/generated/`:

```sh
npm run compile
cd .lyrelabs/generated
python scripts/numerical/check-water.py
python scripts/numerical/check-physical.py
node scripts/numerical/check-wet-shock.mjs
```

These checks validate IF97 properties against Python `iapws`, compare constant-area shock jumps and inviscid equilibrium nozzle flows across three meshes against SciPy/IAPWS, compare Modelica pendulums against SciPy DOP853, verify linear acoustic convergence and homogeneous cell relaxation against SciPy Radau, and compare ideal-gas Sod shock tubes in `tests/unit/numerical/physical.test.mjs`.

### Circuit sweeps

Run `python scripts/numerical/check-spice.py` (with `--mos2-sweep` to compare 1,024 seeded Level 2 NMOS/PMOS cards across 29 drain and 5 gate voltages against `libngspice`), exercising BJT bias, MOSFET bulk/forward-bias sweeps, complementary feedback amplifiers, BSIM AC/DC sweeps, and measurement-driven control scripts.

### Wet steam pressure measurements

`tests/fixtures/numerical/wet-steam-nozzle.json` compares nozzle pressure ratios and 13 downstream wall-pressure taps against [Puzyrewski, Gardzilewicz, and Bagińska](https://rcin.org.pl/Content/189626/WA727_108558_P.262-Puzyrewski-Shock.pdf#page=15), separating raw measurements from reconstructed throat states, laminar/turbulent boundary-layer displacement sensitivities, straight-duct area isolations, and piston reflection tests. See [Physical solver benchmarks](./benchmarks.mdx) for interactive Plotly plots, pressure ratios, mesh convergence, and relaxation curves.

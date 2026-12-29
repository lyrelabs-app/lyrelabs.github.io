# Timing and interaction defaults

Consult these invariants whenever modifying media playback, simulation timing, or interactive controls. Because defaults shape user-visible behaviour, preserve these contracts and verify affected state transitions on every change.

## Still sources and media editing

Ordinary images, static 3D models, text files, and unrecorded documents are **untimed**. Their internal time span is zero, meaning they display no time ruler or playable interval while keeping annotation geometry, labels, tracks, selection, crop, effects, and layer controls fully available without synthesizing a fake video clip.

A single timestamp at zero is explicitly timed (it does not expand into a 10-second clip), and a timed interval extends the review axis only to its last authored endpoint (deleting the final timed annotation returns the source to untimed mode, and a lone point at zero does not trigger playback). **Inspect -> Timing** assigns explicit points or ranges on unmapped still sources, whereas recorded or mapped media retains its native time span, and ordinary still annotations or unstamped predictions never inherit the playhead implicitly.

In an unmapped still source's Appearance editor, entering a clip duration creates a real source time mapping, while leaving it blank defers to annotation timing. Animations require a positive duration from either timed annotations or an explicit clip and preview in normalized phase without inventing seconds. The viewer profile's optional default static review duration (blank or zero for automatic) sets review display only (not persisted clip length) and defers whenever real media timing or an explicit mapping exists. Composition exports derive duration from real media, mappings, and authored annotation intervals (requiring explicit duration for still-only video exports, whereas static visuals belong in screenshot capture), and inserting still overlays uses the active selection or remaining target coverage with rate conversion.

## Default behaviour by operation

Byte, storage, cache, and wire limits are documented in [Resource budgets and portable limits](resource-limits.md). The entries below record timing and interaction policies owned by their respective source implementations.

| Owner and value | Policy decision and rationale |
| --- | --- |
| Static review fallback (10 s) | Removed because file format does not imply stimulus length. Untimed, recorded, user-chosen, and authored durations remain distinct. |
| Still overlay insertion (5 s) | Removed in favour of active selection or remaining target coverage, requiring positive coverage at empty selections or track ends. |
| Static profile range (1–3600 s) | Removed arbitrary one-hour and integer ceilings. Blank means automatic, fractional seconds are valid, and milliseconds stay within safe numeric precision. |
| Ordered annotation index (10,000) | Decoupled from storage limits. Coordinates accept safe integers (reserving one integer for inclusive-end stepping) while item counts and producer caps stay separate. |
| Sequence preview (500 ms/step) | Retained as a two-observations-per-second presentation default separate from source timestamps, overridable by renderers and playback speed controls. |
| Review publication (100 ms) | Single shared monotonic UI cadence that prevents drift. Point visibility shares this tolerance without persisting it as duration, while intervals stay exact and half-open. |
| Ordered timer scheduling | Caps timer wake-ups to one presentation interval to avoid browser timer overflow on slow cadences, computing elapsed steps from monotonic time. |
| Offline audio decode (15 min) | Replaced fixed duration cap with preflight against the decoded PCM budget, checking channel counts and bytes after decoding while keeping the 256 MiB single-buffer Web Audio guard. |
| Audio/video end alignment (100 ms) | Kept separate from UI cadence as a coextensive-container tolerance for minor codec boundary differences without padding missing media. |
| Flow trailing windows (1 s default, 100 ms min, 10 s max) | Shared provider contract permitting integer windows from 1 ms, preserving the 1 s default and 10 s live portable cap (about 200 packets at 50 ms, under the 256-packet backlog ceiling). |
| Audio sample rate (16 kHz default) | Explicit model/Flow input parameter (never an assumed native rate), with native mode and model-specific overrides kept explicit. |
| Fixation pacing (100–3000 ms, 250 ms fallback) | Retained observer scheduling policy distinct from measured fixation duration. Models requiring exact emitted timing must declare their own contract and avoid logging clamped delays as measurements. |
| Timeline ticks, zoom, and step | Display-only density keeping DOM size bounded and keyboard increments usable, with time zoom disabled on untimed axes. |
| Viewer transforms and crop precision | Normalized coordinates and identity defaults leave raw data untouched and never synthesize annotation positions or durations from gesture increments. |
| Walkthrough media and overlay timing | Step pauses and callout durations remain editorial choices without stretching clips to pad tutorials, and capture caps stay separate from source metadata. |
| Numerical defaults (samples, step, tolerance, initial state) | Fixed scientific parameters that never auto-scale with device RAM because altering them changes numerical results. |
| Search, pagination, prefetch, retry, timeout | Scheduling parameters only. Keep data sources independently pageable so batch size never becomes a record limit, surfacing timeouts with retry controls. |
| Portable validation and untrusted-input guards | Retained where codec, wire protocol, or complexity bounds require deterministic compatibility without user overrides. |

## Checks when changing defaults

Run `node scripts/audit/behaviour-constants.mjs` (optionally passing target source directories) to generate a tab-separated inventory of numeric declarations, named properties, parameter defaults, and nullish fallbacks from TypeScript and JavaScript sources. Use it as a review aid because inline arithmetic literals, JSON fixtures, and shell scripts are excluded. Evaluate every constant by its domain meaning, checking validation, serialization, unit conversions, UI bounds, performance, and producer/consumer agreement together, and add boundary regression tests inside the owning suite.

# Test Builder experiments

## Verify adaptive trials

After running `npm run compile`, validate adaptive staircases against upstream Python libraries by running `python scripts/numerical/check-quest.py` (with PsychoPy and NumPy installed) and `python scripts/numerical/check-quest-plus.py` (with `questplus` and `xarray` installed). Both scripts replay scored trial streams and verify every selected stimulus intensity and posterior parameter estimate against the reference implementations.

## Check PsychoPy recordings and displays

Run `npm run test:browser -- --match psychopy` after compiling to exercise microphone recording windows, transcript feedback, and dual-window observer displays inside Chromium.

### Verify local speech recognition

Run `node scripts/test/psychopy-speech.mjs` on its own so browser memory stays free for model startup. The first invocation downloads roughly 78 MiB into `.cache/speech/`, verifies SHA-256 checksums, streams the [Whisper JFK reference clip](https://github.com/openai/whisper/blob/86098128c0b4f24f0e2aa2994de830614b474227/tests/jfk.flac) into a local browser media stream without touching the physical microphone, records a WAV trial, transcribes it locally with Whisper Base, checks recognized words and timing bounds, and confirms silent input produces an empty transcript.

### Measure display timing

To calibrate physical screen latency, run a Builder protocol containing a visual validator that toggles black-to-white-to-black while recording an external photodiode synchronized to the protocol clock. Export the sensor trace as CSV with columns `run_ms,level` (strictly increasing millisecond timestamps and `[0, 1]` light levels sampled finer than your tolerance) and compare transitions against browser frame timestamps (for example at a 20 ms budget):

```sh
node scripts/test/psychopy-sensor.mjs protocol-trace.json sensor.csv 20
```

Positive lag indicates sensor transitions arriving after the browser frame timestamp. Missing transitions, extra pulses, acquisition gaps, or lags outside tolerance fail the check.

### Verify a Builder replay

Register public experiment archives in `public-sample.json` with pinned URLs, SHA-256 digests, session parameters, and simulated participant inputs under `replay`, asserting independent trial outcomes such as stimulus identities, marker onsets, or cumulative scores. The runner verifies Flow graphs, compares archived source bytes, replays identical inputs in both Node.js and Chromium, logs initial diagnostics on partial section or schedule imports separately, and checks hardware rehearsal timestamps against the Flow clock (measure hardware latency externally).

To verify PsychoPy condition tables in `psychopy-public.json` independently, install `openpyxl==3.1.5` and pass `--conditions`:

```sh
python -m pip install openpyxl==3.1.5
python scripts/docs/compatibility/verify_references.py --conditions
```

The verifier parses delimited text with Python's `csv` module and spreadsheets with `openpyxl`. It retains raw numeric formatting (including trailing zeros) and compares column and row digests in source order including blank cells.

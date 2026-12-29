# Verify browser inference packages

The build includes the Transformers.js runtime. Models download on demand. The browser checks each file against the size and digest in the selected package before starting the inference worker. To add a browser analysis model, edit `scripts/generate/transformers-analysis.json`. Speech model packages and their Flow settings belong to the speech recipe.

Run the following commands from the LyreLabs workbench to regenerate the browser analysis metadata and test the model contracts. The generated directory contains the assembled application. Make source changes in the pack that provides the model.

```sh
npm run generate
cd .lyrelabs/generated
python3 scripts/generate/generate-transformers-analysis.py
npm run compile:core
node --test tests/unit/models/browser-analysis-contracts.test.mjs
```

For full browser verification, stage upstream model files under `<cache>/<repository>/<revision>/<path>` and run the acceptance check with target starter IDs:

```sh
node tests/acceptance/browser-models.acceptance.mjs ./model-cache trocr-small-printed table-transformer-detection opus-en-fr
node tests/acceptance/browser-models.acceptance.mjs ./model-cache supertonic-tts-wasm
```

Each run launches a clean browser profile, serves model weights from the local cache directory, verifies every SHA-256 digest, executes the sample Flow, and validates output port types. Evaluate recognition accuracy separately against representative labelled datasets.

## Check live speech recognition

In the Transformers.js speech recognition block, choose Whisper Tiny or Whisper Base for multilingual speech, or Moonshine Tiny for English. The speech examples process nine seconds of audio every seven seconds. The two seconds of overlap give the recogniser context at word boundaries. The first result requires a full window of speech or silence, plus inference time.

The transcript combines matching words across overlapping windows. With window-level timing, it can also correct a partial word at the boundary when at least three surrounding words match. Only model-provided timestamps produce word or segment annotations.

## Check inference performance

Check the inference backend separately from the graphics renderer. An accelerated 3D view can run alongside a model using WebAssembly. With automatic selection, the ONNX worker tries WebGPU first and uses WebAssembly when GPU inference is unavailable.

To test threaded WebAssembly locally, set `LYRELABS_CROSS_ORIGIN_ISOLATED=1` when starting the development server and verify that `crossOriginIsolated` is true in the browser. Isolated workers use up to four threads, reserving CPU capacity for the interface and other models. Other contexts use one thread. Check embedded content and sign-in flows before enabling isolation on a shared deployment.

## Speech synthesis

The [Kokoro model package](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/1939ad2a8e416c0acfeecc08a694d14ef25f2231) supplies a quantized ONNX graph, tokenizer and voice files. The speech worker selects British or American English pronunciation from the voice and generates a 24 kHz mono WAV. Sentence times come from sample counts.

The [Supertonic model package](https://huggingface.co/onnx-community/Supertonic-TTS-ONNX/tree/cff123c84b0655d9d647641f1b532c3cbb8f7faa) includes the tokenizer, three ONNX graphs, their external weights and ten voice files. Check the model card and OpenRAIL licence before use. The worker loads the waveform model directly from the verified package. The browser test checks that the WAV contains audible samples and that the last segment ends at the measured recording duration.

# Check audio and video

## Check video playback and seeking

With `ffmpeg` and `ffprobe` on `PATH` and the viewer benchmark cache populated, run `node tests/acceptance/local-video.acceptance.mjs`. The suite selects moving clips from the cache, seeks to two timestamps, compares decoded browser frames against native FFmpeg outputs, and verifies audio levels, muted playback, cancellation, and decoder reuse. A companion single-routine Builder test imports HEVC and Theora clips (including fragmented movies and clips with unequal audio/video track durations) and checks the playback end event against `ffprobe` duration within 50 ms.

Run `node tests/acceptance/local-audio.acceptance.mjs` against the same cache to verify 16-bit and 24-bit Apple Lossless, IMA ADPCM, and FLAC recordings lacking a header sample count. The test compares channel count, duration, and every decoded sample against native FFmpeg within an absolute tolerance of `2⁻²³` for the floating-point WAV playback copy and `2⁻¹⁵` for the browser audio path.

Both paths load the single-threaded FFmpeg WebAssembly worker lazily, reading source `Blob` data via `WORKERFS` under a 128 MiB converted-preview cap and a 16,777,216-pixel decoded-frame ceiling. Concurrent requests for the same `Blob` share one conversion job, and closing the final requesting viewer cancels unfinished transcoding.

# Real example evidence — strat-2026-12-22-1a77070a

Status: 待定 (pending). The home page section stays pending until all five evidence items below exist in the repository.

## Baseline verified from the repository snapshot

- `models/Xenova/whisper-tiny.en/config.json` is present and describes `openai/whisper-tiny.en` (`model_type: whisper`, 4 decoder layers, 4 encoder layers).
- `assets/speech-to-text/app.js` contains the local Whisper path: `MODEL_HOSTS` starts with `LOCAL`; for `Xenova/whisper-tiny.en` it sets `transformers.env.localModelPath = '/models/'`, and `installModelFetchPatch()` reassembles the split `decoder_model_merged_quantized.onnx` file.
- The home page tool accepts MP3, MP4, WAV and M4A (plus WebM and MOV) and exposes TXT, SRT and VTT exports.
- This verifies the runnable baseline, not an observed sample result.

## Missing evidence

- Authorized sample audio file: no file with a license or consent note is present in the repository snapshot.
- Exact input: no file name, format, duration or byte size has been recorded.
- Settings: no model id, mode (browser or cloud) and chunk settings have been recorded for a sample run.
- Observed result: no transcript output with timestamps and speaker labels has been observed and stored.
- Independent check: no second person or independent pass has compared the transcript against the audio.

No audio, transcript, timing or speaker label has been invented for the home page section or this note.
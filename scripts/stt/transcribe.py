"""small.en inference using downloaded local weights. JSON on stdout only."""
import argparse
import json
import os
from pathlib import Path
import sys
import time

parser = argparse.ArgumentParser()
parser.add_argument("audio", type=Path)
parser.add_argument("--home", type=Path, required=True)
args = parser.parse_args()
home = args.home.resolve()
os.environ["HF_HOME"] = str(home / "model-cache")
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["HF_HUB_DISABLE_XET"] = "1"
os.environ["DO_NOT_TRACK"] = "1"

from faster_whisper import WhisperModel
import av

with av.open(str(args.audio)) as container:
    stream = next(s for s in container.streams if s.type == "audio")
    duration = float(stream.duration * stream.time_base) if stream.duration else float(container.duration or 0) / av.time_base
if not 0 < duration <= 185:
    raise ValueError("Recording must be between 0 and 185 seconds")

started = time.perf_counter()
model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4, num_workers=1, download_root=str(home / "models"), local_files_only=True)
loaded = time.perf_counter()
segments, info = model.transcribe(str(args.audio), language="en", task="transcribe", beam_size=5, word_timestamps=True, condition_on_previous_text=False, vad_filter=True, vad_parameters={"min_silence_duration_ms": 500})
parts = [{"start": s.start, "end": s.end, "text": s.text.strip(), "avgLogprob": s.avg_logprob, "words": [{"word": w.word.strip(), "start": w.start, "end": w.end, "probability": w.probability} for w in s.words or []]} for s in segments]
text = " ".join(s["text"] for s in parts).strip()
if len(text) > 12000:
    raise ValueError("Transcript is too long")
sys.stdout.reconfigure(encoding="utf-8")
print(json.dumps({"model": "small.en", "engine": "faster-whisper", "text": text, "duration": info.duration, "speechDuration": info.duration_after_vad, "loadSeconds": round(loaded - started, 3), "transcriptionSeconds": round(time.perf_counter() - loaded, 3), "segments": parts}, ensure_ascii=False))

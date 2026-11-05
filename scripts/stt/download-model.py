"""Run once after installing requirements to download small.en weights."""
import os
from pathlib import Path
from faster_whisper import WhisperModel
home = Path(os.environ.get("IELTS_STT_HOME", str(Path(os.environ.get("LOCALAPPDATA", str(Path.home() / ".local" / "share"))) / "IELTSStudio" / "stt")))
os.environ["HF_HOME"] = str(home / "model-cache")
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4, download_root=str(home / "models"))
print("small.en is ready. Restart IELTS Studio.")

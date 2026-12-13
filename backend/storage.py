import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.getenv("DNF_DATA_DIR") or ROOT).resolve()
TEMPLATES = DATA / "templates"
GENERATED = DATA / "generated"
CACHE = DATA / "cache"
UPLOADS = DATA / "uploads" if os.getenv("DNF_DATA_DIR") else ROOT / "backend" / "uploads"
for folder in (TEMPLATES, GENERATED, CACHE, UPLOADS):
    folder.mkdir(parents=True, exist_ok=True)

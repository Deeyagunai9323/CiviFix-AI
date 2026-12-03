import json
import sys
from pathlib import Path

from ai_pipeline import process_complaint

sys.stdout.reconfigure(encoding="utf-8")

filename = input(
    "Enter audio filename: "
).strip().strip('"').strip("'")

if not Path(filename).is_file():
    print("Audio file not found")
    raise SystemExit(1)

result = process_complaint(
    description="",
    image_path=None,
    audio_path=filename,
    lat=18.6298,
    lon=73.7997,
    reported_area="Pimpri Chinchwad",
    location_impact=7,
    existing_tickets=[],
    previous_images=[]
)

print("\nCIVIFIX AI - VOICE COMPLAINT TEST\n")

print(json.dumps(
    result,
    indent=4,
    ensure_ascii=False
))
import json
import sys
from pathlib import Path

from ai_pipeline import process_complaint

sys.stdout.reconfigure(encoding="utf-8")

BASE_DIR = Path(__file__).resolve().parent


# Simulated existing complaint in database

existing_tickets = [
    {
        "ticket_id": "CIVI-001",
        "category": "Pothole",
        "description": "There is a large pothole on the road.",
        "lat": 18.6298,
        "lon": 73.7997,
        "status": "open",
        "report_count": 29,
        "image_path": str(BASE_DIR / "pothole.jpg")
    }
]


# New complaint submitted by another citizen

result = process_complaint(
    description="There is a large pothole on the road.",
    image_path="pothole.jpg",
    audio_path=None,
    lat=18.6299,
    lon=73.7998,
    reported_area="Pimpri Chinchwad",
    location_impact=7,
    existing_tickets=existing_tickets,
    previous_images=["pothole.jpg"]
)


print("\nCIVIFIX AI - DUPLICATE COMPLAINT TEST\n")

print(json.dumps(
    result,
    indent=4,
    ensure_ascii=False
))
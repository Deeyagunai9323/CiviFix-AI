import json
import sys

from ai_pipeline import process_complaint

sys.stdout.reconfigure(encoding="utf-8")


result = process_complaint(
    description="There is a pothole on the road.",
    image_path="confirmed.jpg",
    audio_path=None,
    lat=18.6298,
    lon=73.7997,
    reported_area="Pimpri Chinchwad",
    location_impact=7,
    existing_tickets=[],
    previous_images=[]
)


print("\n" + "=" * 50)

print("CIVIFIX AI - COMPLETE PIPELINE RESULT")

print("=" * 50 + "\n")


print(json.dumps(
    result,
    indent=4,
    ensure_ascii=False
))
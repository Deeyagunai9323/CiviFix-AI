import json
from ai_pipeline import process_complaint

result = process_complaint(
    description="There is a problem on the road.",
    image_path=None,
    audio_path=None,
    lat=None,
    lon=None,
    reported_area="",
    location_impact=None
)

print(json.dumps(
    result,
    indent=4,
    ensure_ascii=False
))
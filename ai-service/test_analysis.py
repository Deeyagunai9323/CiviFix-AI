import json
from image_analysis import analyze_issue
from severity import calculate_priority

result = analyze_issue(
    "Large pothole on the main road in Wakad",
    "pothole.jpg"
)

for issue in result["issues"]:

    priority = calculate_priority(
        issue["damage_level"],
        issue["safety_risk"],
        8,
        1
    )

    issue["priority_analysis"] = priority

print(json.dumps(result, indent=4, ensure_ascii=False))
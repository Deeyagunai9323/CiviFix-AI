import json
from clustering import find_matching_ticket

existing_tickets = [

    {
        "ticket_id": "CVF001",
        "category": "Pothole",
        "description":
            "There is a large pothole on the main road.",
        "lat": 18.5975,
        "lon": 73.7637,
        "image_path": "pothole.jpg",
        "status": "Open",
        "report_count": 5
    },

    {
        "ticket_id": "CVF002",
        "category": "Garbage",
        "description":
            "Garbage accumulated near the bus stop.",
        "lat": 18.5976,
        "lon": 73.7638,
        "status": "Open",
        "report_count": 3
    }
]

new_report = {

    "category": "Pothole",

    "description":
        "There is a large pothole on the main road.",

    "lat": 18.5976,
    "lon": 73.7638,

    "image_path": "pothole_copy.jpg"
}

result = find_matching_ticket(
    new_report,
    existing_tickets
)

print("\nTicket Clustering Result:")

print(json.dumps(
    result,
    indent=4,
    ensure_ascii=False
))
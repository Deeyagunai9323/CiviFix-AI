import json
from clustering import find_matching_ticket

master_tickets = [
    {
        "ticket_id": "CVF001",
        "category": "Pothole",
        "description":
            "There is a large pothole on the main road.",
        "lat": 18.5975,
        "lon": 73.7637,
        "status": "Open",
        "report_count": 1
    }
]

linked_reports = 1

# Simulate 29 additional complaints
for i in range(29):

    new_report = {
        "category": "Pothole",
        "description":
            "There is a large pothole on the main road.",
        "lat": 18.5975 + (i * 0.000001),
        "lon": 73.7637
    }

    result = find_matching_ticket(
        new_report,
        master_tickets
    )

    if result["possible_duplicate"]:

        # Simulate confirmation for test purposes
        master_tickets[0]["report_count"] += 1
        linked_reports += 1

print("\nBulk Clustering Test Result:")

print(json.dumps({
    "total_citizen_reports": 30,
    "linked_reports": linked_reports,
    "master_tickets": len(master_tickets),
    "master_ticket_id": "CVF001",
    "report_count":
        master_tickets[0]["report_count"]
}, indent=4))
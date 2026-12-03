import json

from clustering import find_matching_ticket


existing_tickets = []

individual_reports = []

for i in range(1, 31):

    new_report = {
        "category": "Pothole",
        "description": "There is a large pothole on the road.",
        "lat": 18.6298 + (i % 5) * 0.00001,
        "lon": 73.7997 + (i % 5) * 0.00001,
        "image_path": None
    }

    result = find_matching_ticket(
        new_report,
        existing_tickets
    )

    if result["possible_duplicate"]:

        ticket_id = result["matching_ticket_id"]

        for ticket in existing_tickets:

            if ticket["ticket_id"] == ticket_id:

                # Simulate manual approval

                ticket["report_count"] += 1

                break

        action = "Linked to existing ticket"

    else:

        ticket_id = f"CIVI-{len(existing_tickets) + 1:03d}"

        existing_tickets.append({
            "ticket_id": ticket_id,
            "category": new_report["category"],
            "description": new_report["description"],
            "lat": new_report["lat"],
            "lon": new_report["lon"],
            "status": "open",
            "report_count": 1,
            "image_path": None
        })

        action = "New master ticket created"

    individual_reports.append({
        "complaint_id": f"REPORT-{i:03d}",
        "master_ticket_id": ticket_id
    })

    print(f"Complaint {i}: {action} - {ticket_id}")


summary = {
    "total_complaints": len(individual_reports),
    "total_master_tickets": len(existing_tickets),
    "master_tickets": existing_tickets,
    "individual_reports_retained": len(individual_reports)
}

print("\nCIVIFIX AI - BULK CLUSTERING RESULT\n")

print(json.dumps(summary, indent=4))

assert len(existing_tickets) == 1
assert existing_tickets[0]["report_count"] == 30
assert len(individual_reports) == 30

print("\nBULK CLUSTERING TEST PASSED")

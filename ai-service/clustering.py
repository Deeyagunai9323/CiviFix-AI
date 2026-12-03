import json
from pathlib import Path
from location_validation import distance_metres
from duplicate_detection import text_similarity

DISTANCE_THRESHOLD = 50
TEXT_THRESHOLD = 0.85
IMAGE_THRESHOLD = 0.85


def find_matching_ticket(new_report, existing_tickets):

    matches = []

    for ticket in existing_tickets:

        # Ignore inactive tickets
        if ticket["status"].lower() not in (
            "open", "pending", "assigned", "in progress"
        ):
            continue

        # Check category
        if (
            ticket["category"].strip().lower()
            != new_report["category"].strip().lower()
        ):
            continue

        # Calculate geographical distance
        distance = distance_metres(
            new_report["lat"],
            new_report["lon"],
            ticket["lat"],
            ticket["lon"]
        )

        if distance > DISTANCE_THRESHOLD:
            continue

        # Calculate text similarity
        text_score = text_similarity(
            new_report["description"],
            ticket["description"]
        )

        if text_score < TEXT_THRESHOLD:
            continue

        # Optional image comparison
        image_score = None

        new_image = new_report.get("image_path")
        old_image = ticket.get("image_path")

        if new_image and old_image:
            if (
                Path(new_image).is_file()
                and Path(old_image).is_file()
            ):
                from image_similarity import image_similarity

                image_score = image_similarity(
                    new_image,
                    old_image
                )

        matches.append({
            "ticket_id": ticket["ticket_id"],
            "distance_metres": distance,
            "text_similarity": text_score,
            "image_similarity": image_score,
            "visual_support": (
                image_score is not None
                and image_score >= IMAGE_THRESHOLD
            ),
            "existing_report_count":
                ticket.get("report_count", 1)
        })

    # Select the best matching candidate
    if matches:

        best_match = max(
            matches,
            key=lambda x: (
                x["text_similarity"],
                x["visual_support"],
                -x["distance_metres"]
            )
        )

        return {
            "possible_duplicate": True,
            "action": "REVIEW_AND_LINK",
            "matching_ticket_id":
                best_match["ticket_id"],
            "match_details": best_match,
            "candidate_matches": matches,
            "needs_confirmation": True
        }

    return {
        "possible_duplicate": False,
        "action": "SUGGEST_NEW_TICKET",
        "matching_ticket_id": None,
        "needs_confirmation": True
    }
import re
from pathlib import Path

from voice_to_text import voice_to_text
from image_analysis import analyze_issue
from authenticity import verify_complaint
from location_validation import (
    validate_location,
    valid_coordinates,
    normalize_location
)
from severity import calculate_priority


BASE_DIR = Path(__file__).resolve().parent


# Extract only contact details explicitly present in the complaint.
def extract_contact(text):
    text = re.sub(r"[०-९]", lambda m: str(ord(m.group()) - ord("०")), text)
    emails = re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    phones = []
    for match in re.finditer(r"(?<![\w+])(?:\+91[ -]?)?[6-9](?:[ -]?\d){9}(?!\w)", text):
        digits = re.sub(r"\D", "", match.group())
        if len(digits) == 12 and digits.startswith("91"):
            digits = digits[2:]
        phones.append("+91" + digits)
    return {
        "phone_candidates": list(dict.fromkeys(phones)),
        "email_candidates": list(dict.fromkeys(emails)),
        "verified": False
    }


QUESTIONS = {
    "en": {
        "complaint_description_or_image": "Please describe the civic issue or provide a photo.",
        "gps_coordinates": "Please share the location of the issue on the map.",
        "reported_area": "Which area or nearby landmark is the issue located in?",
        "location_confirmation": "Please confirm the issue location on the map.",
        "contact": "Please provide a contact phone number or email if required for this complaint."
    },
    "hi": {
        "complaint_description_or_image": "कृपया समस्या का विवरण या फोटो दें।",
        "gps_coordinates": "कृपया मानचित्र पर समस्या का स्थान साझा करें।",
        "reported_area": "समस्या किस इलाके या पहचान स्थल के पास है?",
        "location_confirmation": "कृपया मानचित्र पर समस्या के स्थान की पुष्टि करें।",
        "contact": "यदि आप चाहें तो संपर्क नंबर या ईमेल दें।"
    },
    "mr": {
        "complaint_description_or_image": "कृपया समस्येचे वर्णन किंवा फोटो द्या.",
        "gps_coordinates": "कृपया नकाशावर समस्येचे ठिकाण शेअर करा.",
        "reported_area": "समस्या कोणत्या परिसरात किंवा खुणेजवळ आहे?",
        "location_confirmation": "कृपया नकाशावर समस्येच्या ठिकाणाची पुष्टी करा.",
        "contact": "इच्छा असल्यास संपर्क क्रमांक किंवा ईमेल द्या."
    }
}


def process_complaint(
    description="",
    image_path=None,
    audio_path=None,
    lat=None,
    lon=None,
    reported_area="",
    location_impact=None,
    existing_tickets=None,
    previous_images=None,
    require_contact=False,
    preferred_language=None
):

    existing_tickets = existing_tickets or []
    previous_images = previous_images or []

    description = description or ""
    reported_area = reported_area or ""

    errors = {}
    review_reasons = []
    missing_fields = []

    result = {
        "description": description,
        "voice_transcription": None,
        "detected_language": None,
        "issue_analysis": None,
        "yolo_detection": None,
        "authenticity": None,
        "location_validation": None,
        "processed_issues": [],
        "extracted_location": None,
        "extracted_location_match": None,
        "contact_information": None,
        "follow_up_questions": [],
        "missing_fields": missing_fields,
        "review_reasons": review_reasons,
        "needs_manual_review": False,
        "physical_incident_verified": False,
        "errors": errors
    }

    # 1. Prepare file paths

    if image_path:
        image_path = str(BASE_DIR / image_path)

    if audio_path:
        audio_path = str(BASE_DIR / audio_path)

    previous_images = [
        str(BASE_DIR / path)
        for path in previous_images
    ]

    # 2. Voice-to-text using Sarvam AI

    if audio_path:

        try:
            voice_result = voice_to_text(audio_path)

            transcript = voice_result.get("transcript", "")

            result["voice_transcription"] = transcript

            result["detected_language"] = voice_result.get(
                "language_code"
            )

            if transcript:
                description = (
                    description + "\n" + transcript
                ).strip()

            else:
                review_reasons.append(
                    "Voice transcription is empty"
                )

        except Exception as e:
            errors["voice_to_text"] = type(e).__name__
            print("Voice-to-text error:", type(e).__name__)

    result["description"] = description

    # 3. Check available complaint information

    if not description.strip() and not image_path:
        missing_fields.append(
            "complaint_description_or_image"
        )

    if lat is None or lon is None:
        missing_fields.append("gps_coordinates")

    if location_impact is None:
        missing_fields.append("location_impact")

    # 4. Gemini civic issue analysis

    if description.strip() or image_path:

        try:
            analysis = analyze_issue(
                description,
                image_path
            )

            result["issue_analysis"] = analysis

            if analysis.get("needs_manual_review", True):
                review_reasons.append(
                    "Gemini recommends manual review"
                )

        except Exception as e:
            errors["gemini_analysis"] = type(e).__name__
            print("Gemini error:", type(e).__name__)

    # 5. YOLO pothole detection

    if image_path:

        try:
            from issue_detection import detect_issue

            result["yolo_detection"] = detect_issue(
                image_path
            )

        except Exception as e:
            errors["yolo_detection"] = type(e).__name__
            print("YOLO error:", type(e).__name__)

    # 6. Complaint authenticity verification

    if image_path:

        if result["issue_analysis"] is None:

            result["authenticity"] = {
                "verification_status": "Review required",
                "reason": "Gemini analysis unavailable",
                "needs_manual_review": True,
                "physical_incident_verified": False
            }

            review_reasons.append(
                "Authenticity verification incomplete"
            )

        else:

            try:

                authenticity = verify_complaint(
                    description,
                    image_path,
                    previous_images,
                    analysis=result["issue_analysis"]
                )

                result["authenticity"] = authenticity

                if authenticity.get("needs_manual_review"):

                    review_reasons.extend(
                        authenticity.get("reasons", [])
                    )

            except Exception as e:

                errors["authenticity"] = type(e).__name__

                print(
                    "Authenticity error:",
                    type(e).__name__
                )

    else:

        result["authenticity"] = {
            "verification_status": "Not performed",
            "reason": "No photograph provided"
        }
    # 7. GPS location validation

    analysis = result["issue_analysis"] or {}
    extracted_location = analysis.get("reported_location")
    if not isinstance(extracted_location, str):
        extracted_location = None
    extracted_location = (extracted_location or "").strip() or None
    result["extracted_location"] = extracted_location
    effective_area = reported_area.strip() or extracted_location or ""
    if not effective_area:
        missing_fields.append("reported_area")

    result["contact_information"] = extract_contact(description)
    contact = result["contact_information"]
    if require_contact and not (contact["phone_candidates"] or contact["email_candidates"]):
        missing_fields.append("contact")

    coordinates_valid = False

    if lat is not None and lon is not None:

        try:
            coordinates_valid = valid_coordinates(
                lat, lon
            )

            result["location_validation"] = (
                validate_location(
                    lat,
                    lon,
                    effective_area
                )
            )

            if not coordinates_valid:
                review_reasons.append(
                    "Invalid GPS coordinates"
                )

            if result["location_validation"].get(
                "needs_manual_review", False
            ):
                review_reasons.append(
                    "Location requires manual review"
                )

        except Exception as e:
            errors["location_validation"] = (
                type(e).__name__
            )

            print("Location error:", type(e).__name__)

    # 8. Compare the extracted location with the mapped address

    mapped = normalize_location((result["location_validation"] or {}).get("mapped_address") or "")
    extracted = normalize_location(extracted_location or "")
    if extracted and mapped:
        result["extracted_location_match"] = f" {extracted} " in f" {mapped} "
        if not result["extracted_location_match"]:
            review_reasons.append("Extracted complaint location requires GPS verification")
    if extracted and not mapped:
        review_reasons.append("Extracted complaint location could not be checked against GPS")

    # Extract detected civic issues

    analysis = result["issue_analysis"] or {}

    issues = analysis.get("issues", []) or []

    if result["issue_analysis"] is None:

        review_reasons.append(
            "Gemini issue analysis unavailable"
        )

    elif not issues:

        review_reasons.append(
            "No civic issue identified"
        )

    # 9. Process each detected issue separately

    for index, issue in enumerate(issues):

        category = issue.get("category") or "Other"

        if category == "No visible civic issue":

            review_reasons.append(
                "No visible civic issue detected"
            )

            continue

        issue_result = {
            "category": category,
            "description": issue.get("description"),
            "department": issue.get("department"),
            "damage_level": issue.get("damage_level"),
            "safety_risk": issue.get("safety_risk"),
            "duplicate_detection": None,
            "priority_analysis": None
        }

        report_count = 1

        # 10. Duplicate detection and clustering

        if (coordinates_valid
                and result["extracted_location_match"] is not False
                and (result["location_validation"] or {}).get("area_match") is not False):

            try:
                from clustering import find_matching_ticket

                new_report = {
                    "category": category,
                    "description": (
                        (description.strip() if len(issues) == 1 else issue.get("description"))
                        or issue.get("description") or description.strip()
                    ),
                    "lat": lat,
                    "lon": lon,
                    "image_path": image_path
                }
                duplicate_result = find_matching_ticket(
                    new_report,
                    existing_tickets
                )

                issue_result["duplicate_detection"] = (
                    duplicate_result
                )

                if duplicate_result.get(
                    "possible_duplicate"
                ):

                    match = duplicate_result.get(
                        "match_details", {}
                    )

                    report_count = (
                        match.get(
                            "existing_report_count", 1
                        ) + 1
                    )

                    review_reasons.append(
                        "Possible duplicate requires confirmation"
                    )

            except Exception as e:
                errors[f"clustering_{index}"] = (
                    type(e).__name__
                )

                print("Clustering error:", type(e).__name__)

        else:

            issue_result["duplicate_detection"] = {
                "action": "REVIEW_REQUIRED",
                "reason": "GPS coordinates or reported location require confirmation"
            }

        # 11. Severity and priority calculation

        try:
            priority = calculate_priority(
                issue.get("damage_level"),
                issue.get("safety_risk"),
                location_impact,
                report_count
            )

            priority["report_count_is_provisional"] = (
                report_count > 1
            )

            issue_result["priority_analysis"] = priority

            if priority.get("priority_score") is None:

                review_reasons.append(
                    "Insufficient information for priority scoring"
                )

        except Exception as e:

            errors[f"severity_{index}"] = (
                type(e).__name__
            )

            print("Severity error:", type(e).__name__)

        result["processed_issues"].append(issue_result)

    # 12. Compare Gemini and YOLO results

    yolo = result["yolo_detection"]

    gemini_pothole = any(
        (issue.get("category") or "").lower()
        == "pothole"
        for issue in issues
    )

    if (
        yolo is not None
        and result["issue_analysis"] is not None
    ):

        yolo_pothole = yolo.get(
            "issue_detected", False
        )

        if gemini_pothole != yolo_pothole:

            review_reasons.append(
                "Gemini and YOLO detection results differ"
            )

    # Preserve YOLO evidence when Gemini is unavailable

    elif yolo and yolo.get("issue_detected"):

        review_reasons.append(
            "YOLO detected a possible pothole; "
            "Gemini analysis unavailable"
        )

    # 13. Generate follow-up questions (no chatbot or extra AI call)

    language = (preferred_language or result["detected_language"] or "en").split("-")[0].lower()
    questions = QUESTIONS.get(language, QUESTIONS["en"])
    question_fields = list(missing_fields)
    if (result["extracted_location_match"] is False
            or (result["location_validation"] or {}).get("needs_manual_review")):
        question_fields.append("location_confirmation")
    result["follow_up_questions"] = [
        {"field": field, "question": questions[field]}
        for field in dict.fromkeys(question_fields) if field in questions
    ]
    # Location impact is an internal assessment, not a citizen question.

    # 14. Final manual review decision

    if errors:

        review_reasons.append(
            "One or more AI modules could not complete processing"
        )

    result["review_reasons"] = list(
        dict.fromkeys(review_reasons)
    )

    result["needs_manual_review"] = bool(
        result["review_reasons"]
        or missing_fields
        or errors
    )

    return result
import json
import imagehash

from PIL import Image
from pathlib import Path
from image_analysis import analyze_issue


# 1. Generate image hash

def generate_image_hash(image_path):

    with Image.open(image_path) as image:
        return str(imagehash.phash(image))


# 2. Compare two images

def compare_images(image1, image2):

    hash1 = imagehash.hex_to_hash(
        generate_image_hash(image1)
    )

    hash2 = imagehash.hex_to_hash(
        generate_image_hash(image2)
    )

    difference = int(hash1 - hash2)

    return {
        "hash_difference": difference,
        "possible_reused_image": difference <= 5
    }


# 3. Verify complaint authenticity

def verify_complaint(
    description,
    image_path,
    previous_images=None,
    analysis=None
):

    # Reuse existing Gemini analysis if available

    if analysis is None:

        analysis = analyze_issue(
            description,
            image_path
        )

    evidence_status = analysis.get(
        "evidence_status",
        "insufficient"
    )

    reasons = []
    reused_images = []

    current_hash = generate_image_hash(image_path)

    # 4. Check image and description consistency

    if evidence_status == "mismatch":

        reasons.append(
            "Image does not match complaint"
        )

    elif evidence_status != "consistent":

        reasons.append(
            "Image evidence is insufficient or uncertain"
        )

    issues = analysis.get("issues") or []

    if not issues:

        reasons.append(
            "No civic issue detected"
        )

    if any(
        issue.get("category") == "No visible civic issue"
        for issue in issues
    ):

        reasons.append(
            "No visible civic issue"
        )

    # 5. Check previously submitted images

    for old_image in previous_images or []:

        if not Path(old_image).is_file():

            reasons.append(
                "Previous image unavailable for comparison"
            )

            continue

        comparison = compare_images(
            image_path,
            old_image
        )

        if comparison["possible_reused_image"]:

            reused_images.append({
                "image": Path(old_image).name,
                "hash_difference":
                    comparison["hash_difference"]
            })

    # 6. Check possible reused evidence

    if reused_images:

        reasons.append(
            "Similar photograph already exists"
        )

    if analysis.get("needs_manual_review", True):

        reasons.append(
            "AI recommends manual review"
        )

    # 7. Determine verification status

    status = (
        "Review required"
        if reasons
        else "Evidence consistent"
    )

    # 8. Return structured result

    return {
        "verification_status": status,
        "evidence_status": evidence_status,
        "image_hash": current_hash,
        "possible_reused_image": bool(reused_images),
        "matching_images": reused_images,
        "reasons": reasons,
        "needs_manual_review": bool(reasons),
        "physical_incident_verified": False
    }


# 9. Individual module testing

if __name__ == "__main__":

    description = input(
        "Enter complaint description: "
    ).strip()

    image_path = input(
        "Enter image filename: "
    ).strip().strip('"').strip("'")

    old_image = input(
        "Enter previous image filename (optional): "
    ).strip().strip('"').strip("'")

    base_dir = Path(__file__).resolve().parent

    image_path = base_dir / image_path

    if not image_path.is_file():

        print("Image not found:", image_path)

        raise SystemExit(1)

    previous_images = (
        [base_dir / old_image]
        if old_image else []
    )

    result = verify_complaint(
        description,
        image_path,
        previous_images
    )

    print("\nAuthenticity Verification Result:")

    print(json.dumps(
        result,
        indent=4,
        ensure_ascii=False
    ))
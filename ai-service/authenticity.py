import json
import imagehash
from PIL import Image
from pathlib import Path
from image_analysis import analyze_issue


def generate_image_hash(image_path):

    with Image.open(image_path) as image:
        return str(imagehash.phash(image))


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


def verify_complaint(description, image_path,
                     previous_images=None):

    analysis = analyze_issue(
        description, image_path
    )

    evidence_status = analysis.get(
        "evidence_status", "insufficient"
    )

    reasons = []
    reused_images = []

    current_hash = generate_image_hash(image_path)

    if evidence_status == "mismatch":
        reasons.append(
            "Image does not match complaint"
        )

    elif evidence_status != "consistent":
        reasons.append(
            "Image evidence is insufficient or uncertain"
        )

    if not analysis.get("issues"):
        reasons.append("No civic issue detected")

    if any(
        issue.get("category") == "No visible civic issue"
        for issue in analysis.get("issues", [])
    ):
        reasons.append("No visible civic issue")

    for old_image in previous_images or []:

        comparison = compare_images(
            image_path, old_image
        )

        if comparison["possible_reused_image"]:

            reused_images.append({
                "image": Path(old_image).name,
                "hash_difference":
                    comparison["hash_difference"]
            })

    if reused_images:
        reasons.append(
            "Similar photograph already exists"
        )

    if analysis.get("needs_manual_review", True):
        reasons.append("AI recommends manual review")

    status = (
        "Review required"
        if reasons
        else "Evidence consistent"
    )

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
        exit()

    previous_images = (
        [base_dir / old_image] if old_image else []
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
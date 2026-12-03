import json
import torch
from pathlib import Path
from PIL import Image
from transformers import (
    CLIPVisionModelWithProjection,
    CLIPImageProcessor
)

MODEL_NAME = "openai/clip-vit-base-patch32"

print("Loading CLIP model...")

model = CLIPVisionModelWithProjection.from_pretrained(
    MODEL_NAME
)

processor = CLIPImageProcessor.from_pretrained(
    MODEL_NAME
)

model.eval()


def get_image_embedding(image_path):

    if not Path(image_path).is_file():
        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    with Image.open(image_path) as image:

        inputs = processor(
            images=image.convert("RGB"),
            return_tensors="pt"
        )

    with torch.no_grad():
        outputs = model(**inputs)
        embedding = outputs.image_embeds

    return embedding


def image_similarity(image1, image2):

    embedding1 = get_image_embedding(image1)
    embedding2 = get_image_embedding(image2)

    score = torch.nn.functional.cosine_similarity(
        embedding1, embedding2
    ).item()

    return round(float(score), 4)


def compare_images(image1, image2):

    score = image_similarity(image1, image2)

    if score >= 0.85:
        status = "Highly similar images"

    elif score >= 0.65:
        status = "Possibly similar images"

    else:
        status = "Different images"

    return {
        "image_1": Path(image1).name,
        "image_2": Path(image2).name,
        "similarity_score": score,
        "similarity_status": status,
        "high_visual_similarity": score >= 0.85
    }


if __name__ == "__main__":

    base_dir = Path(__file__).resolve().parent

    image1 = input(
        "Enter first image filename: "
    ).strip().strip('"').strip("'")

    image2 = input(
        "Enter second image filename: "
    ).strip().strip('"').strip("'")

    result = compare_images(
        base_dir / image1,
        base_dir / image2
    )

    print("\nImage Similarity Result:")

    print(json.dumps(
        result,
        indent=4,
        ensure_ascii=False
    ))
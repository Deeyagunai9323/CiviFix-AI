import json
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "best.pt"

if not MODEL_PATH.is_file():
    raise FileNotFoundError("Trained model not found")

model = YOLO(str(MODEL_PATH))


def detect_issue(image_path):

    if not Path(image_path).is_file():
        raise FileNotFoundError("Image not found")

    results = model.predict(
        source=str(image_path),
        conf=0.25,
        device="cpu",
        verbose=False
    )

    detections = []

    for result in results:

        for box in result.boxes:

            detections.append({
                "category": model.names[
                    int(box.cls.item())
                ],
                "confidence": round(
                    float(box.conf.item()), 4
                ),
                "bounding_box":
                    box.xyxy[0].tolist()
            })

    return {
        "issue_detected": bool(detections),
        "total_detections": len(detections),
        "detections": detections
    }


if __name__ == "__main__":

    filename = input(
        "Enter image filename: "
    ).strip().strip('"').strip("'")

    result = detect_issue(
        BASE_DIR / filename
    )

    print("\nYOLO Detection Result:")

    print(json.dumps(result, indent=4))
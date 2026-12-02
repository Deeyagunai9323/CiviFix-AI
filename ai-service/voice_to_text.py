import os
import sys
import requests
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))

API_KEY = os.getenv("SARVAM_API_KEY")


def voice_to_text(audio_path):

    if not API_KEY:
        raise ValueError("API key is missing")

    if not os.path.exists(audio_path):
        raise FileNotFoundError("Audio file not found")

    url = "https://api.sarvam.ai/speech-to-text"

    headers = {
        "api-subscription-key": API_KEY
    }

    # Identify audio file type
    audio_types = {
        ".m4a": "audio/mp4",
        ".wav": "audio/wav",
        ".mp3": "audio/mpeg",
        ".webm": "audio/webm",
        ".ogg": "audio/ogg",
        ".aac": "audio/aac",
        ".flac": "audio/flac"
    }

    extension = Path(audio_path).suffix.lower()
    mime_type = audio_types.get(extension)

    if not mime_type:
        raise ValueError("Unsupported audio format")

    data = {
        "model": "saaras:v4",
        "mode": "transcribe",
        "language_code": "unknown"
    }

    with open(audio_path, "rb") as audio:

        files = {
            "file": (
                Path(audio_path).name,
                audio,
                mime_type
            )
        }

        response = requests.post(
            url,
            headers=headers,
            files=files,
            data=data,
            timeout=60
        )

    if response.status_code != 200:
        raise RuntimeError(
            f"API Error: {response.status_code}\n"
            f"{response.text}"
        )

    return response.json()


if __name__ == "__main__":

    sys.stdout.reconfigure(encoding="utf-8")

    filename = input("Enter audio filename: ").strip('" ')

    result = voice_to_text(filename)

    print("\nConverted Text:")
    print(result["transcript"])

    print("\nDetected Language:")
    print(result.get("language_code"))
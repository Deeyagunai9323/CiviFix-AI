import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from PIL import Image

load_dotenv(Path(__file__).with_name(".env"))

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

model = os.getenv("GEMINI_MODEL")

image_path = input("Enter full image path: ").strip('"')

try:
    with Image.open(image_path) as image:
        response = client.models.generate_content(
            model=model,
            contents=[
                image,
                "Identify the civic issue in this image."
            ]
        )

        print("SUCCESS:", response.text)

except Exception as e:
    print("ERROR TYPE:", type(e).__name__)
    print("ERROR DETAILS:", str(e))
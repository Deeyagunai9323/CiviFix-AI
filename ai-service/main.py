from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI

load_dotenv(Path(__file__).with_name(".env"))

from internal_media import router as media_router
from voice_extraction import router as extraction_router
from image_endpoint import router as image_router
from location_endpoint import router as location_router
from authenticity_endpoint import router as authenticity_router
from priority_endpoint import router as priority_router
from clustering_endpoint import router as clustering_router

app = FastAPI(
    title="CiviFix AI Service",
    version="1.0.0"
)

app.include_router(media_router)
app.include_router(extraction_router)
app.include_router(image_router)
app.include_router(location_router)
app.include_router(authenticity_router)
app.include_router(priority_router)
app.include_router(clustering_router)


@app.get("/health")
def health():
    return {
        "success": True,
        "service": "CiviFix AI",
        "status": "running"
    }
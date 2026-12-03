from fastapi import FastAPI

app = FastAPI(
    title="CiviFix AI Service",
    version="1.0.0"
)


@app.get("/health")
def health():
    return {
        "success": True,
        "service": "CiviFix AI",
        "status": "running"
    }
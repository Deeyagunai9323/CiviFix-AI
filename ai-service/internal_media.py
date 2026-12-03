import os
import secrets
import hashlib
from fastapi import APIRouter, HTTPException, Request

router = APIRouter()
MAX_BYTES = 10 * 1024 * 1024

@router.post('/v1/media/check')
async def check_media(request: Request):
    key = os.getenv('AI_INTERNAL_KEY', '')
    provided = request.headers.get('x-internal-key', '')
    if len(key) < 32:
        raise HTTPException(503, 'Internal service not configured')
    if not secrets.compare_digest(key.encode(), provided.encode()):
        raise HTTPException(401, 'Unauthorized internal request')
    mime = request.headers.get('content-type', '')
    if mime not in ('image/jpeg','image/png','image/webp','audio/wav','audio/webm','audio/ogg'):
        raise HTTPException(415, 'Unsupported media type')
    size = 0
    digest = hashlib.sha256()
    async for chunk in request.stream():
        size += len(chunk)
        if size > MAX_BYTES:
            raise HTTPException(413, 'Media too large')
        digest.update(chunk)
    if not size:
        raise HTTPException(400, 'Empty media')
    return {'success': True, 'data': {'mimeType': mime, 'size': size, 'sha256': digest.hexdigest()}}


@router.post('/v1/transcribe')
async def transcribe_audio(request: Request):
    from tempfile import TemporaryDirectory
    from pathlib import Path
    from starlette.concurrency import run_in_threadpool
    from contracts import normalize_language
    key = os.getenv('AI_INTERNAL_KEY', '')
    if len(key) < 32:
        raise HTTPException(503, 'Internal service not configured')
    if not secrets.compare_digest(key.encode(), request.headers.get('x-internal-key', '').encode()):
        raise HTTPException(401, 'Unauthorized internal request')
    extensions = {'audio/wav': '.wav', 'audio/webm': '.webm', 'audio/ogg': '.ogg'}
    suffix = extensions.get(request.headers.get('content-type', ''))
    if not suffix:
        raise HTTPException(415, 'Voice audio required')
    if not os.getenv('SARVAM_API_KEY'):
        raise HTTPException(503, 'Transcription service not configured')
    with TemporaryDirectory() as directory:
        file = Path(directory) / ('audio' + suffix)
        size = 0
        with file.open('wb') as output:
            async for chunk in request.stream():
                size += len(chunk)
                if size > MAX_BYTES:
                    raise HTTPException(413, 'Media too large')
                output.write(chunk)
        if not size:
            raise HTTPException(422, 'Empty audio')
        try:
            from voice_to_text import voice_to_text
            result = await run_in_threadpool(voice_to_text, str(file))
        except Exception as exc:
            # Existing provider wrapper raises RuntimeError containing HTTP status and body.
            # Never return the provider body or credentials to clients.
            if isinstance(exc, RuntimeError) and str(exc).startswith('API Error: 400'):
                raise HTTPException(422, 'Provider rejected audio') from None
            raise HTTPException(503, 'Transcription service unavailable') from None
        text = result.get('transcript') if isinstance(result, dict) else None
        if not isinstance(text, str) or not text.strip() or len(text) > 16000:
            raise HTTPException(422, 'No usable transcript')
        return {'success': True, 'data': {'transcript': text.strip(), 'language': normalize_language(result.get('language_code'))}}

import os
import secrets
import json
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from contracts import normalize_category

router = APIRouter()


def shape_extraction(result, transcript, language):
    if not isinstance(result, dict) or not isinstance(result.get('issues'), list):
        raise ValueError('Invalid AI result')
    if len(result['issues']) > 20:
        raise ValueError('Too many issues')
    categories = []
    for issue in result['issues']:
        if not isinstance(issue, dict):
            raise ValueError('Invalid issue')
        category = normalize_category(issue.get('category'))
        if category and category not in categories:
            categories.append(category)
    address = result.get('reported_location')
    address = address.strip() if isinstance(address, str) else None
    if not address or len(address) > 250:
        address = None
    # Preserve the user's own words instead of inventing a description.
    description = transcript if len(transcript) <= 1500 else None
    category = categories[0] if len(categories) == 1 and len(result['issues']) == 1 else None
    missing = [name for name, value in [('category', category), ('description', description), ('address', address)] if not value]
    return dict(category=category, categoryOptions=categories, description=description,
                address=address, language=language, missingFields=missing,
                needsCitizenConfirmation=True, method='Gemini text extraction')


@router.post('/v1/extract')
async def extract(request: Request):
    key = os.getenv('AI_INTERNAL_KEY', '')
    if len(key) < 32:
        raise HTTPException(503, 'Internal service not configured')
    if not secrets.compare_digest(key.encode(), request.headers.get('x-internal-key', '').encode()):
        raise HTTPException(401, 'Unauthorized internal request')
    if request.headers.get('content-type', '').split(';')[0].strip() != 'application/json':
        raise HTTPException(415, 'JSON required')
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > 65536:
            raise HTTPException(413, 'Request too large')
    try:
        data = json.loads(body)
    except (ValueError, UnicodeError):
        raise HTTPException(400, 'Invalid JSON') from None
    if not isinstance(data, dict):
        raise HTTPException(400, 'Invalid input')
    transcript, language = data.get('transcript'), data.get('language')
    if not isinstance(transcript, str) or not transcript.strip() or len(transcript) > 10000 or language not in ('en', 'hi', 'mr'):
        raise HTTPException(400, 'Valid transcript and language required')
    if not os.getenv('GEMINI_API_KEY') or not os.getenv('GEMINI_MODEL'):
        raise HTTPException(503, 'Extraction service not configured')
    try:
        from image_analysis import analyze_issue
        result = await run_in_threadpool(analyze_issue, transcript.strip())
        return {'success': True, 'data': shape_extraction(result, transcript.strip(), language)}
    except Exception:
        raise HTTPException(503, 'Extraction service unavailable') from None

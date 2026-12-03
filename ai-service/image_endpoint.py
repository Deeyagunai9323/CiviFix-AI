import os
import secrets
from pathlib import Path
from tempfile import TemporaryDirectory
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from PIL import Image
from contracts import normalize_category, normalize_severity

router = APIRouter()
MAX_BYTES = 10 * 1024 * 1024
FORMATS = {'image/jpeg': ('JPEG', '.jpg'), 'image/png': ('PNG', '.png'), 'image/webp': ('WEBP', '.webp')}


def score(value):
    return value if type(value) in (int, float) and 0 <= value <= 10 else None


def text(value, limit):
    return value.strip()[:limit] if isinstance(value, str) and value.strip() else None


def shape_image(result):
    if not isinstance(result, dict) or not isinstance(result.get('issues'), list) or len(result['issues']) > 20:
        raise ValueError('Invalid result')
    issues = []
    review = result.get('needs_manual_review') is not False
    for item in result['issues']:
        if not isinstance(item, dict):
            raise ValueError('Invalid issue')
        category = normalize_category(item.get('category'))
        if not category:
            review = True
            continue
        issue = dict(category=category, description=text(item.get('description'), 1500), damageLevel=score(item.get('damage_level')), safetyRisk=score(item.get('safety_risk')), severity=normalize_severity(item.get('severity')), explanation=text(item.get('explanation'), 1000))
        if any(issue[k] is None for k in ('description','damageLevel','safetyRisk','severity')):
            review = True
        issues.append(issue)
    evidence = result.get('evidence_status')
    if evidence not in ('consistent','mismatch','insufficient','not_provided'):
        evidence = 'insufficient'
    options = list(dict.fromkeys(i['category'] for i in issues))
    return dict(issues=issues, categoryOptions=options, category=options[0] if len(issues)==1 and len(result['issues'])==1 else None, evidenceStatus=evidence, needsManualReview=review or not issues or evidence != 'consistent', needsCitizenConfirmation=True, method='Gemini image analysis')


def validate_image(file, expected):
    with Image.open(file) as img:
        if img.format != expected or img.width * img.height > 20_000_000 or getattr(img, 'n_frames', 1) != 1:
            raise ValueError('Invalid image')
        img.verify()
    with Image.open(file) as img:
        img.load()


@router.post('/v1/analyze-image')
async def analyze_image(request: Request):
    key = os.getenv('AI_INTERNAL_KEY', '')
    if len(key) < 32:
        raise HTTPException(503, 'Internal service not configured')
    if not secrets.compare_digest(key.encode(), request.headers.get('x-internal-key', '').encode()):
        raise HTTPException(401, 'Unauthorized internal request')
    fmt = FORMATS.get(request.headers.get('content-type', ''))
    if not fmt:
        raise HTTPException(415, 'Complaint image required')
    with TemporaryDirectory() as directory:
        file = Path(directory) / ('image' + fmt[1])
        size = 0
        with file.open('wb') as output:
            async for chunk in request.stream():
                size += len(chunk)
                if size > MAX_BYTES:
                    raise HTTPException(413, 'Media too large')
                output.write(chunk)
        try:
            await run_in_threadpool(validate_image, file, fmt[0])
        except Exception:
            raise HTTPException(422, 'Invalid or unsupported image content') from None
        if not os.getenv('GEMINI_API_KEY') or not os.getenv('GEMINI_MODEL'):
            raise HTTPException(503, 'Image analysis service not configured')
        try:
            from image_analysis import analyze_issue
            result = await run_in_threadpool(analyze_issue, '', str(file))
            return {'success': True, 'data': shape_image(result)}
        except Exception:
            raise HTTPException(503, 'Image analysis service unavailable') from None

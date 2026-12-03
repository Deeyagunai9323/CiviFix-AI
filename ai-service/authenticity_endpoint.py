"""Internal evidence assessment adapter; never proves a physical incident."""
import base64
import os
import secrets
from pathlib import Path
from tempfile import TemporaryDirectory
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from image_endpoint import FORMATS, MAX_BYTES, validate_image

router = APIRouter()


def shape_result(result):
    if not isinstance(result, dict) or result.get('physical_incident_verified') is not False:
        raise ValueError('Invalid authenticity response')
    evidence = result.get('evidence_status')
    if evidence not in ('consistent', 'mismatch', 'insufficient', 'not_provided'):
        raise ValueError('Invalid evidence status')
    reasons = result.get('reasons')
    review = result.get('needs_manual_review')
    if not isinstance(reasons, list) or len(reasons) > 20 or not all(isinstance(x, str) and len(x) <= 500 for x in reasons) or type(review) is not bool:
        raise ValueError('Invalid assessment')
    review = review or bool(reasons) or evidence != 'consistent'
    return dict(evidenceStatus=evidence, reasons=reasons, needsManualReview=review,
                physicalIncidentVerified=False, needsCitizenConfirmation=True)


@router.post('/v1/verify-evidence')
async def verify_evidence(request: Request):
    key = os.getenv('AI_INTERNAL_KEY', '')
    if len(key) < 32:
        raise HTTPException(503, 'Internal service not configured')
    if not secrets.compare_digest(key.encode(), request.headers.get('x-internal-key', '').encode()):
        raise HTTPException(401, 'Unauthorized internal request')
    fmt = FORMATS.get(request.headers.get('content-type', ''))
    if not fmt:
        raise HTTPException(415, 'Complaint image required')
    try:
        encoded = request.headers.get('x-complaint-description', '')
        if len(encoded) > 12000:
            raise ValueError('Description too long')
        description = base64.b64decode(encoded, validate=True).decode('utf-8').strip()
        if not description or len(description) > 1500:
            raise ValueError('Invalid description')
    except (ValueError, UnicodeError):
        raise HTTPException(400, 'Valid description required') from None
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
        try:
            from authenticity import verify_complaint
            result = await run_in_threadpool(verify_complaint, description, str(file), [])
            return {'success': True, 'data': shape_result(result)}
        except Exception:
            raise HTTPException(503, 'Evidence assessment service unavailable') from None

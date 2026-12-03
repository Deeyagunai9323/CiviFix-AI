"""Advisory priority simulation; never an authoritative complaint assessment."""
import os
import secrets
from fastapi import APIRouter, HTTPException, Request
from severity import calculate_priority

router = APIRouter()


def assess_priority(data):
    if not isinstance(data, dict):
        raise HTTPException(400, 'Invalid priority inputs')
    values = [data.get(k) for k in ('damageLevel', 'safetyRisk', 'locationImpact')]
    count = data.get('reportCount')
    if any(v is not None and (type(v) not in (int, float) or not 0 <= v <= 10) for v in values) or type(count) is not int or not 0 <= count <= 1000000:
        raise HTTPException(400, 'Invalid priority inputs')
    result = calculate_priority(*values, count)
    return dict(damageLevel=values[0], safetyRisk=values[1], locationImpact=values[2],
                reportCount=count, priorityScore=result['priority_score'], priority=result.get('priority'),
                needsManualReview=any(v is None for v in values), previewOnly=True,
                method='Python severity formula')


@router.post('/v1/calculate-priority')
async def priority(request: Request):
    key = os.getenv('AI_INTERNAL_KEY', '')
    if len(key) < 32:
        raise HTTPException(503, 'Internal service not configured')
    if not secrets.compare_digest(key.encode(), request.headers.get('x-internal-key', '').encode()):
        raise HTTPException(401, 'Unauthorized')
    try:
        data = await request.json()
    except ValueError:
        raise HTTPException(400, 'Invalid JSON')
    return {'success': True, 'data': assess_priority(data)}

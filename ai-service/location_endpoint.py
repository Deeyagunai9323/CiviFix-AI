"""CiviFix-specific public-road demo location checks; not incident verification."""
import json
import os
import secrets
import threading
import time
from collections import OrderedDict
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from location_validation import validate_location

router = APIRouter()
_lock = threading.Lock()
_cache = OrderedDict()
_last_request = 0.0


def valid_number(value, limit):
    return type(value) in (int, float) and -limit <= value <= limit


def parse_input(data):
    if not isinstance(data, dict):
        raise HTTPException(400, 'Invalid location input')
    coords = data.get('coords')
    area = data.get('reportedArea', '')
    if not isinstance(area, str) or len(area) > 250:
        raise HTTPException(400, 'Invalid reported area')
    if coords is not None and (not isinstance(coords, dict) or not valid_number(coords.get('lat'), 90) or not valid_number(coords.get('lng'), 180)):
        raise HTTPException(400, 'Invalid coordinates')
    return coords, area.strip()


def mapped_address(coords):
    # One process/worker only. Cache successful addresses for 24 hours.
    global _last_request
    key = (coords['lat'], coords['lng'])
    if not _lock.acquire(blocking=False):
        raise HTTPException(429, 'Location service busy; retry later')
    try:
        cached = _cache.get(key)
        if cached and time.monotonic() - cached[0] < 86400:
            _cache.move_to_end(key)
            return cached[1]
        time.sleep(max(0, 1.1 - (time.monotonic() - _last_request)))
        _last_request = time.monotonic()
        result = validate_location(key[0], key[1], '')
        if result.get('location_status') == 'Location service unavailable':
            raise HTTPException(503, 'Location service unavailable')
        address = result.get('mapped_address')
        if isinstance(address, str) and address.strip():
            address = address.strip()[:1000]
            _cache[key] = (time.monotonic(), address)
            _cache.move_to_end(key)
            while len(_cache) > 512:
                _cache.popitem(last=False)
            return address
        return None
    finally:
        _lock.release()


def assessment(coords, area):
    address = None
    match = None
    if coords is None:
        status = 'missing_coordinates'
    elif os.getenv('CIVIFIX_PUBLIC_GEOCODER_DEMO') != '1':
        status = 'geocoder_disabled'
    else:
        address = mapped_address(coords)
        if not address:
            status = 'not_found'
        elif not area:
            status = 'unconfirmed'
        else:
            match = area.casefold() in address.casefold()
            status = 'matched' if match else 'mismatch'
    return dict(coords=coords, reportedArea=area, mappedAddress=address, areaMatch=match,
                locationStatus=status, needsManualReview=status != 'matched',
                physicalIncidentVerified=False, needsCitizenConfirmation=True,
                attribution='© OpenStreetMap contributors' if address else None)


@router.post('/v1/validate-location')
async def location(request: Request):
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
        if len(body) > 4096:
            raise HTTPException(413, 'Request too large')
    try:
        data = json.loads(body)
    except (ValueError, UnicodeError):
        raise HTTPException(400, 'Invalid JSON') from None
    coords, area = parse_input(data)
    try:
        result = await run_in_threadpool(assessment, coords, area)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(503, 'Location service unavailable') from None
    return {'success': True, 'data': result}

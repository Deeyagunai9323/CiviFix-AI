"""Internal, advisory clustering using the existing text and distance algorithm."""
import os
import secrets
import math
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from threading import Lock

router = APIRouter()
lock = Lock()
ACTIVE = {'Submitted':'open','Assigned':'assigned','In progress':'in progress','Awaiting approval':'pending','Returned':'pending'}

def valid_report(x):
    return (isinstance(x,dict) and isinstance(x.get('category'),str) and 0<len(x['category'])<=100
            and isinstance(x.get('description'),str) and 0<len(x['description'].strip())<=1500
            and all(type(x.get(k)) in (int,float) and math.isfinite(x[k]) and abs(x[k])<=bound for k,bound in [('lat',90),('lon',180)]))

def assess(data):
    if not isinstance(data,dict) or not valid_report(data.get('report')) or not isinstance(data.get('candidates'),list) or len(data['candidates'])>20:
        raise HTTPException(400,'Invalid clustering inputs')
    tickets=[]
    for x in data['candidates']:
        if not valid_report(x) or not isinstance(x.get('ticket_id'),str) or not isinstance(x.get('status'),str):
            raise HTTPException(400,'Invalid candidate')
        if x['status'] in ACTIVE:
            tickets.append({**{k:x[k] for k in ('category','description','lat','lon','ticket_id')},'status':ACTIVE[x['status']]})
    if not tickets:
        return {'possibleDuplicate':False,'matchingTicketId':None}
    if not lock.acquire(blocking=False):
        raise HTTPException(429,'Clustering busy')
    try:
        from clustering import find_matching_ticket
        result=find_matching_ticket({k:data['report'][k] for k in ('category','description','lat','lon')},tickets)
        return {'possibleDuplicate':result['possible_duplicate'],'matchingTicketId':result['matching_ticket_id']}
    except Exception:
        raise HTTPException(503,'Clustering model unavailable')
    finally:
        lock.release()

@router.post('/v1/cluster-preview')
async def cluster(request: Request):
    key=os.getenv('AI_INTERNAL_KEY','')
    if len(key)<32: raise HTTPException(503,'Internal service not configured')
    if not secrets.compare_digest(key.encode(),request.headers.get('x-internal-key','').encode()): raise HTTPException(401,'Unauthorized')
    try: data=await request.json()
    except ValueError: raise HTTPException(400,'Invalid JSON')
    return {'success':True,'data':await run_in_threadpool(assess,data)}

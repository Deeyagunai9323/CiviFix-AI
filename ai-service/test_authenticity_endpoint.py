import base64
import io
import os
import sys
import types
import unittest
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image
from authenticity_endpoint import router, shape_result

GOOD = dict(evidence_status='consistent', reasons=[], needs_manual_review=False, physical_incident_verified=False)

class EvidenceTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI(); app.include_router(router)
        self.client = TestClient(app)
        buf = io.BytesIO(); Image.new('RGB',(8,8)).save(buf,format='PNG'); self.image = buf.getvalue()
        self.headers = {'X-Internal-Key':'x'*64,'Content-Type':'image/png','X-Complaint-Description':base64.b64encode('रस्त्यावर खड्डा आहे'.encode()).decode()}
        self.env = patch.dict(os.environ, {'AI_INTERNAL_KEY':'x'*64}); self.env.start(); self.addCleanup(self.env.stop)
    def test_consistent(self):
        self.assertFalse(shape_result(GOOD)['needsManualReview'])
    def test_mismatch(self):
        self.assertTrue(shape_result({**GOOD,'evidence_status':'mismatch'})['needsManualReview'])
    def test_reasons(self):
        self.assertTrue(shape_result({**GOOD,'reasons':['No civic issue detected']})['needsManualReview'])
    def test_false_verification(self):
        with self.assertRaises(ValueError): shape_result({**GOOD,'physical_incident_verified':True})
    def test_invalid_response(self):
        with self.assertRaises(ValueError): shape_result({**GOOD,'reasons':'invalid'})
    def test_unauthorized(self):
        self.assertEqual(self.client.post('/v1/verify-evidence',content=self.image,headers={**self.headers,'X-Internal-Key':'wrong'}).status_code,401)
    def test_invalid_image(self):
        self.assertEqual(self.client.post('/v1/verify-evidence',content=b'invalid',headers=self.headers).status_code,422)
    def test_missing_description(self):
        self.assertEqual(self.client.post('/v1/verify-evidence',content=self.image,headers={**self.headers,'X-Complaint-Description':''}).status_code,400)
    def test_mocked_provider(self):
        def verify(description, path, previous):
            self.assertEqual(description,'रस्त्यावर खड्डा आहे'); self.assertEqual(previous,[])
            return GOOD
        with patch.dict(sys.modules,{'authenticity':types.SimpleNamespace(verify_complaint=verify)}):
            res=self.client.post('/v1/verify-evidence',content=self.image,headers=self.headers)
        self.assertEqual(res.status_code,200); self.assertFalse(res.json()['data']['physicalIncidentVerified'])
    def test_provider_failure(self):
        def verify(*args): raise RuntimeError('provider failure')
        with patch.dict(sys.modules,{'authenticity':types.SimpleNamespace(verify_complaint=verify)}):
            self.assertEqual(self.client.post('/v1/verify-evidence',content=self.image,headers=self.headers).status_code,503)

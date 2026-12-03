import unittest
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
import location_endpoint as mod
from location_validation import distance_metres

class LocationTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict('os.environ', {'AI_INTERNAL_KEY':'x'*64,'CIVIFIX_PUBLIC_GEOCODER_DEMO':'1'})
        self.env.start(); self.addCleanup(self.env.stop)
        app=FastAPI(); app.include_router(mod.router)
        self.client=TestClient(app)
        self.headers={'X-Internal-Key':'x'*64}
        self.coords={'lat':18.599,'lng':73.762}
    def call(self, coords, area='Wakad'):
        return self.client.post('/v1/validate-location', headers=self.headers, json={'coords':coords,'reportedArea':area})
    def test_match(self):
        with patch.object(mod,'mapped_address',return_value='Wakad, Pune'):
            d=self.call(self.coords).json()['data']; self.assertEqual(d['locationStatus'],'matched'); self.assertFalse(d['physicalIncidentVerified'])
    def test_mismatch(self):
        with patch.object(mod,'mapped_address',return_value='Wakad, Pune'):
            d=self.call(self.coords,'Mumbai').json()['data']; self.assertEqual(d['locationStatus'],'mismatch'); self.assertTrue(d['needsManualReview'])
    def test_missing(self):
        self.assertEqual(self.call(None).json()['data']['locationStatus'],'missing_coordinates')
    def test_invalid(self):
        for c in ({'lat':91,'lng':73},{'lat':True,'lng':73},{'lat':'18','lng':73}):
            self.assertEqual(self.call(c).status_code,400)
    def test_unauthorized(self):
        self.assertEqual(self.client.post('/v1/validate-location',json={}).status_code,401)
    def test_disabled(self):
        with patch.dict('os.environ',{'CIVIFIX_PUBLIC_GEOCODER_DEMO':'0'}), patch.object(mod,'mapped_address') as m:
            self.assertEqual(self.call(self.coords).json()['data']['locationStatus'],'geocoder_disabled'); m.assert_not_called()
    def test_no_address(self):
        with patch.object(mod,'mapped_address',return_value=None):
            self.assertEqual(self.call(self.coords).json()['data']['locationStatus'],'not_found')
    def test_unconfirmed(self):
        with patch.object(mod,'mapped_address',return_value='Wakad, Pune'):
            self.assertEqual(self.call(self.coords,'').json()['data']['locationStatus'],'unconfirmed')
    def test_provider_failure(self):
        from fastapi import HTTPException
        with patch.object(mod,'mapped_address',side_effect=HTTPException(503,'Unavailable')):
            self.assertEqual(self.call(self.coords).status_code,503)
    def test_distance(self):
        self.assertAlmostEqual(distance_metres(18.599,73.762,18.599,73.762),0)
        self.assertTrue(100 < distance_metres(18.599,73.762,18.600,73.762) < 112)

if __name__=='__main__': unittest.main()

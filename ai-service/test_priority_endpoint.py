import unittest
from fastapi import HTTPException
from priority_endpoint import assess_priority

class PriorityTests(unittest.TestCase):
    def calc(self,d=7,r=8,l=6,n=1):
        return assess_priority(dict(damageLevel=d,safetyRisk=r,locationImpact=l,reportCount=n))
    def test_pothole(self): self.assertEqual(self.calc()['priorityScore'],64.33)
    def test_medium(self): self.assertEqual(self.calc()['priority'],'Medium')
    def test_low(self): self.assertEqual(self.calc(1,1,1,0)['priority'],'Low')
    def test_high(self): self.assertEqual(self.calc(8,8,6,1)['priority'],'High')
    def test_critical(self): self.assertEqual(self.calc(10,9,10,30)['priority'],'Critical')
    def test_risk_override(self): self.assertEqual(self.calc(0,10,0,0)['priority'],'Critical')
    def test_cap(self): self.assertEqual(self.calc(10,10,10,100)['priorityScore'],100)
    def test_missing(self): self.assertIsNone(self.calc(l=None)['priorityScore'])
    def test_invalid(self):
        for d in (True,'7',11,-1,float('nan')):
            with self.subTest(d=d), self.assertRaises(HTTPException): self.calc(d=d)
    def test_invalid_count(self):
        for n in (-1,True,1.5,None):
            with self.subTest(n=n), self.assertRaises(HTTPException): self.calc(n=n)

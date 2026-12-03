import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from PIL import Image
from image_endpoint import shape_image, validate_image, score

class ImageTests(unittest.TestCase):
    def test_valid_issue(self):
        d=shape_image({'issues':[{'category':'Broken streetlight','description':'Broken lamp','damage_level':5,'safety_risk':7,'severity':'Critical'}],'evidence_status':'consistent','needs_manual_review':False})
        self.assertEqual(d['category'],'Streetlight')
        self.assertEqual(d['issues'][0]['severity'],'High')
        self.assertFalse(d['needsManualReview'])
    def test_no_issue(self):
        d=shape_image({'issues':[{'category':'No visible civic issue'}]})
        self.assertIsNone(d['category'])
        self.assertTrue(d['needsManualReview'])
    def test_multiple(self):
        d=shape_image({'issues':[{'category':'Pothole'},{'category':'Garbage'}]})
        self.assertIsNone(d['category'])
        self.assertEqual(d['categoryOptions'],['Pothole','Garbage'])
    def test_bad_score(self):
        for v in (True, -1, 11, '5', float('nan')): self.assertIsNone(score(v))
    def test_image_format(self):
        with TemporaryDirectory() as tmp:
            p=Path(tmp)/'image.png'
            Image.new('RGB',(20,20)).save(p)
            validate_image(p,'PNG')
            with self.assertRaises(ValueError): validate_image(p,'JPEG')
    def test_invalid_shape(self):
        with self.assertRaises(ValueError): shape_image({'issues':'bad'})

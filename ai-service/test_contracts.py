import unittest

from contracts import (
    normalize_category,
    normalize_language,
    normalize_severity,
    normalize_priority,
    is_active_status
)


class TestContracts(unittest.TestCase):

    def test_pothole(self):
        self.assertEqual(
            normalize_category("pothole"), "Pothole"
        )

    def test_streetlight(self):
        self.assertEqual(
            normalize_category("Broken streetlight"),
            "Streetlight"
        )

    def test_infrastructure(self):
        self.assertEqual(
            normalize_category("Infrastructure damage"),
            "Infrastructure"
        )

    def test_unknown_category(self):
        self.assertIsNone(
            normalize_category("No visible civic issue")
        )

    def test_english(self):
        self.assertEqual(normalize_language("en-IN"), "en")

    def test_hindi(self):
        self.assertEqual(normalize_language("hi-IN"), "hi")

    def test_marathi(self):
        self.assertEqual(normalize_language("mr-IN"), "mr")

    def test_unknown_language(self):
        self.assertIsNone(normalize_language("Unknown"))

    def test_severity(self):
        self.assertEqual(normalize_severity("high"), "High")

    def test_critical_severity(self):
        self.assertEqual(
            normalize_severity("Critical"), "High"
        )

    def test_unknown_severity(self):
        self.assertIsNone(normalize_severity("Unknown"))

    def test_priority(self):
        self.assertEqual(
            normalize_priority("critical"), "Critical"
        )

    def test_invalid_priority(self):
        self.assertIsNone(normalize_priority("Urgent"))

    def test_submitted(self):
        self.assertTrue(is_active_status("Submitted"))

    def test_returned(self):
        self.assertTrue(is_active_status("Returned"))

    def test_awaiting_approval(self):
        self.assertTrue(is_active_status("Awaiting approval"))

    def test_resolved(self):
        self.assertFalse(is_active_status("Resolved"))

    def test_closed(self):
        self.assertFalse(is_active_status("Closed"))


if __name__ == "__main__":
    unittest.main()
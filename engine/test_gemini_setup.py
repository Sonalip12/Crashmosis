import io
import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
import launch_gemini
import night_ai


class Setup(unittest.TestCase):
    def test_mapping(self):
        for reason, code, expected in [
            ("API_KEY_INVALID",400,"invalid API key"),
            ("API_KEY_SERVICE_BLOCKED",403,"restrictions"),
            ("SERVICE_DISABLED",403,"disabled"),
            ("UNKNOWN",400,"unspecified"),
            ("UNKNOWN",429,"quota"),
        ]:
            body = json.dumps({"error":{"message":"private-content","details":[{"reason":reason}]}}).encode()
            exc = HTTPError("local",code,"",{},io.BytesIO(body))
            with patch.object(night_ai,"generate",side_effect=exc):
                result = night_ai.probe()
            self.assertIn(expected,result)
            self.assertNotIn("private-content",result)

    def test_setup(self):
        with patch.object(night_ai,"_key",""), patch("sys.stdin.isatty",return_value=True), patch("getpass.getpass",side_effect=["x","placeholder-value-1","placeholder-value-2"]), patch("builtins.input",return_value="y"), patch.object(night_ai,"probe",side_effect=["invalid API key",""]), patch("sys.stdout",new_callable=io.StringIO) as out:
            launch_gemini.configure()
            self.assertIn("connection OK",out.getvalue())
            self.assertNotIn("placeholder",out.getvalue())
            self.assertEqual(night_ai._key,"placeholder-value-2")

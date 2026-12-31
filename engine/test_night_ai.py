import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
import mentor
import night_ai


class NightTests(unittest.TestCase):
    def setUp(self):
        self.key = patch.object(night_ai, "_key", "dummy-private-key")
        self.key.start()
        self.addCleanup(self.key.stop)
        self.begin("INC-001")

    def begin(self, case):
        self.case = case
        mentor.begin(case, {"checks":{"backend_healthy":True, "private":"do-not-send",
                                     "sample":{"usage":49, "secret":"do-not-send"}}})
        self.token = mentor.view(case)["token"]

    def ask(self, q="Why did the API fail?", n=1):
        return mentor.ask(self.case, {"question":q, "token":self.token, "number":n})

    @patch("night_ai.build_opener")
    def test_api(self, build):
        for case, command in [("INC-001","docker ps -a"),("INC-002","show upstream"),("INC-003","show cpu")]:
            self.begin(case)
            mentor.observed(case,command,{"output":"do-not-send"})
            answer = "Compare the last recorded check with the current state using "+command+"."
            build.return_value.open.return_value.__enter__.return_value.read.return_value = json.dumps(
                {"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":answer}]}}]}).encode()
            state = self.ask()
            self.assertEqual(state["sources"],["Gemini"])
            self.assertEqual(state["hints"],[answer])
            req = build.return_value.open.call_args.args[0]
            self.assertNotIn("dummy-private-key", req.full_url)
            self.assertNotIn(b"dummy-private-key",req.data)
            self.assertNotIn(b"do-not-send",req.data)
            self.assertIn(command.encode(),req.data)
            self.assertEqual(req.get_header("X-goog-api-key"), "dummy-private-key")
            self.assertEqual(self.ask(n=2)["remaining"],2)
            self.ask("What evidence is useful?",2)
            self.assertIn(answer.encode(),build.return_value.open.call_args.args[0].data)
        self.assertEqual(build.return_value.open.call_count,6)

    @patch("night_ai.generate")
    def test_errors(self, generate):
        for error in [TimeoutError(),ValueError(),HTTPError("test",429,"quota",{},None)]:
            self.begin("INC-002")
            generate.side_effect=error
            self.assertTrue(self.ask()["sources"][0].startswith("Offline"))

    @patch("night_ai.generate")
    def test_filter(self, generate):
        for bad in ["Use docker ps and docker start minimart-backend.", "What does docker ps say?", ""]:
            self.begin("INC-001")
            generate.return_value=bad
            self.assertIn("filtered",self.ask()["sources"][0])
        generate.return_value="OUTSIDE"
        self.assertEqual(self.ask("Write a recipe",2)["remaining"],2)

    @patch("night_ai.generate")
    def test_privacy(self, generate):
        self.ask("my password is private")
        night_ai._key=""
        self.ask("How does this work?",2)
        generate.assert_not_called()

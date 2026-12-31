import unittest
import mentor
from fastapi import HTTPException


class TestMentor(unittest.TestCase):
    def test_attempts(self):
        for case, command, expected in [
            ("INC-001","docker ps -a","three states"),
            ("INC-002","nginx -t","syntax test"),
            ("INC-003","show jobs","workload"),
        ]:
            mentor.begin(case,{})
            token=mentor.view(case)["token"]
            mentor.observed(case,command,{})
            def ask(n):
                return mentor.ask(case,dict(token=token,number=n))
            self.assertIn(expected,ask(1)["hints"][0])
            with self.assertRaises(HTTPException):
                ask(1)
            ask(2)
            self.assertEqual(len(set(ask(3)["hints"])),3)
            with self.assertRaises(HTTPException) as ex:
                ask(4)
            self.assertEqual(ex.exception.status_code,429)
            mentor.finish(case,{"recovered":True})
            self.assertFalse(mentor.view(case)["active"])
            mentor.begin(case,{})
            with self.assertRaises(HTTPException):
                ask(1)
            self.assertEqual(mentor.view(case)["remaining"],3)

    def test_question(self):
        case="INC-003"
        mentor.begin(case,{})
        s=mentor.ask(case,dict(token=mentor.view(case)["token"],number=1,question="why is latency high?"))
        self.assertIn("timings",s["hints"][0])

    def test_explanations(self):
        for case,question,word in [
            ("INC-001","why are all checks failing?", "PostgreSQL"),
            ("INC-002","why is there a 502?", "upstream"),
            ("INC-003","what is throttling?", "allowance"),
        ]:
            mentor.begin(case,{"checks":{"sample":{"usage":49,"periods":10,"throttled":9}}})
            answer=mentor.ask(case,dict(token=mentor.view(case)["token"],number=1,question=question))["hints"][0]
            self.assertNotIn("?",answer)
            self.assertIn(word,answer)
            if case=="INC-003":
                self.assertIn("9/10",answer)

    def test_repeated_questions(self):
        for case, question in [
            ("INC-001", "Why are all checks failing?"),
            ("INC-002", "Why is there a 502?"),
            ("INC-003", "What is throttling?"),
        ]:
            with self.subTest(case=case):
                mentor.begin(case, {})
                token = mentor.view(case)["token"]
                def ask(n, text):
                    return mentor.ask(case, dict(token=token, number=n, question=text))
                first = ask(1, question)
                repeat = ask(2, "   " + question.upper().replace(" ", "  ") + "!!")
                self.assertEqual(first["hints"], repeat["hints"])
                self.assertEqual(repeat["remaining"], 2)
                self.assertIn("hint 1", repeat["notice"])
                second = ask(2, "")
                again = ask(3, question)
                self.assertEqual(again["hints"], second["hints"])
                self.assertEqual(again["remaining"], 1)
                self.assertEqual(ask(3, "")["remaining"], 0)
                mentor.begin(case, {})
                token = mentor.view(case)["token"]
                self.assertEqual(ask(1, question)["remaining"], 2)

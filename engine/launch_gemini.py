"""Read the Gemini key only in the engine. Never print it or a raw API error."""
import getpass
import runpy
import sys
from pathlib import Path
import night_ai


def configure():
    print("Gemini sends questions, diagnostic summaries and previous hints to Google.")
    print("Keep private information out of questions. Blank key starts offline.")
    while sys.stdin.isatty():
        night_ai._key = ""
        key = getpass.getpass("Gemini API key (hidden, session only) > ").strip()
        if not key:
            break
        if (len(key) < 16 or not key.isascii() or not key.isprintable()
                or any(c.isspace() for c in key) or key.startswith(("http:", "https:", "GEMINI_API_KEY="))
                or '"' in key or "'" in key):
            print("Paste only the key value. If Ctrl+V failed, try right-click to paste.")
            continue
        night_ai._key = key
        if input("Test Gemini now with one sample request? Uses API quota and may incur charges [y/N] > ").strip().lower() not in ("y","yes"):
            print("Gemini configured. Connection untested.")
            return
        reason = night_ai.probe()
        if not reason:
            print("Gemini connection OK. The model answered the sample request.")
            return
        print("Gemini test failed - " + reason)
        print("Enter a different key or press Enter for offline mode.")
    print("Offline mentor")


if __name__ == "__main__":
    configure()
    runpy.run_path(str(Path(__file__).with_name("launch_lab.py")), run_name="__main__")

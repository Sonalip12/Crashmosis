# Crashmosis Night Mentor

For the existing Windows installation with three incidents and the standby mentor. Finish or reset the active lab, close the launcher, and back up your changes. Merge the folders into C:\Crashmosis. Keep Docker Desktop and the MiniMart services running.

## Choose a launcher

- Start-Crashmosis.cmd runs the offline mentor.
- Start-Crashmosis-Gemini.cmd builds the same site and prompts for a Gemini API key. Create your own key at https://aistudio.google.com/apikey and check project billing before use. Paste only into the hidden launcher prompt and press Enter. An empty entry runs offline. The key stays in the engine process until you close it. Paste again next session. Never put keys into chat, the lab terminal, frontend files or Git.

Run one launcher at a time. Use one browser tab. Setup help is local. During an active incident each clue shows its source. Gemini enabled means a key was provided. A Gemini label next to a numbered hint confirms that a response passed the filter.

## Try a question

1. Verify that the shop is healthy and start Wrong Turn.
2. Ask “Why can I reach the API but see no products in the shop?”
3. Compare the answer with the last direct and Nginx checks. Repeating the question with different punctuation should preserve your remaining hints.
4. Complete the repair and Verify, or Reset to return to a healthy baseline.

## Data and limits

The engine calls gemini-3.1-flash-lite over HTTPS. Requests include your question, incident ID, last verification flags, available CPU readings, up to six recent diagnostic actions, earlier hints and a list of allowed diagnostics. Other actions are summarized. No raw logs, credentials from the engine configuration, or full terminal output are included. The input filter is a precaution and cannot detect all private text. Never enter sensitive data. Review https://ai.google.dev/gemini-api/terms and https://ai.google.dev/gemini-api/docs/pricing before using cloud mode.

A maximum of three accepted hints applies per attempt. Off-topic requests may still use API quota. Hints are plain text and cannot execute commands. The response filter discourages spoilers but cannot guarantee correctness. An offline label indicates a local hint. Check its reason for access, quota or network issues. Filtered or failed API responses use one local hint. If the engine is busy wait for the reply before retrying. The launcher uses the existing Python and frontend dependencies.

## Local checks

From the project root in PowerShell run

    .\engine\.venv\Scripts\python.exe -m unittest discover -s engine -p "test_*.py"

The included tests mock Gemini and require no key.

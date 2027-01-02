import assert from "node:assert/strict";
import api from "./mentor.mjs";
const url = "https://demo.example/api/mentor";
const env = {
  GEMINI_API_KEY: "test-only",
  LIMITER: { limit: () => ({ success: true }) },
  TOTAL: { limit: () => ({ success: true }) },
};
const ask = (id = 2, origin = "https://demo.example") => {
  const body = JSON.stringify({
    id,
    edited: true,
    commands: ["show upstream", "secret-value"],
    question: "Why 502?",
    hint: 2,
  });
  return api.fetch(
    new Request(url, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "content-length": Buffer.byteLength(body),
      },
      body,
    }),
    env,
  );
};
assert.equal((await ask(2, "https://invalid.example")).status, 403);
assert.equal((await ask(5)).status, 400);
let received;
globalThis.fetch = async (url, init) => {
  received = JSON.parse(JSON.parse(init.body).contents[0].parts[0].text);
  return Response.json({
    candidates: [
      {
        finishReason: "STOP",
        content: {
          parts: [{ text: "The proxy still uses the previous route." }],
        },
      },
    ],
  });
};
assert.equal(
  (await (await ask()).json()).text,
  "The proxy still uses the previous route.",
);
assert.deepEqual(received.history, ["show upstream"]);
assert.match(received.savedChange, /pending/);
for (const id of [1, 3]) {
  await ask(id);
  assert.match(received.checks, id === 1 ? /exited/ : /throttled/);
}
globalThis.fetch = async () => new Response("", { status: 429 });
assert.equal((await ask()).status, 429);
env.LIMITER.limit = () => ({ success: false });
globalThis.fetch = async () => {
  throw Error();
};
assert.equal((await ask()).status, 429);
delete env.GEMINI_API_KEY;
assert.equal((await ask()).status, 503);
console.log("Mentor tests passed (mock provider)");

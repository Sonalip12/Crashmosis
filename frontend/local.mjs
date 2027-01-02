import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import api from "./api/mentor.mjs";
const url = "http://127.0.0.1:8792";
const assets = new URL("./dist-demo/", import.meta.url);
function limit(max) {
  let minute = 0,
    n = 0;
  return {
    limit() {
      const t = Math.floor(Date.now() / 60000);
      if (minute !== t) {
        minute = t;
        n = 0;
      }
      return { success: ++n <= max };
    },
  };
}
const env = {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY?.trim(),
  LIMITER: limit(6),
  TOTAL: limit(20),
};
delete process.env.GEMINI_API_KEY;
const mime = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  webp: "image/webp",
};
createServer(async (req, res) => {
  try {
    if (req.headers.host !== "127.0.0.1:8792") {
      res.writeHead(403).end();
      return;
    }
    if (req.url === "/api/mentor") {
      let data = Buffer.alloc(0);
      for await (const chunk of req) {
        if (chunk.length + data.length > 4096) {
          res.writeHead(413).end();
          return;
        }
        data = Buffer.concat([data, chunk]);
      }
      const r = await api.fetch(
        new Request(url + req.url, {
          method: req.method,
          headers: req.headers,
          body: data.length ? data : undefined,
        }),
        env,
      );
      res
        .writeHead(r.status, Object.fromEntries(r.headers))
        .end(await r.text());
      return;
    }
    if (
      req.url !== "/" &&
      !/^\/assets\/[\w.-]+\.(js|css|woff2|webp)$/.test(req.url)
    ) {
      res.writeHead(404).end();
      return;
    }
    const file = req.url === "/" ? "index.html" : req.url.slice(1);
    const body = await readFile(new URL(file, assets));
    res
      .writeHead(200, {
        "Content-Type": mime[file.split(".").pop()],
        "Cache-Control": "no-store",
      })
      .end(body);
  } catch {
    res.writeHead(500).end();
  }
}).listen(8792, "127.0.0.1", () => {
  console.log("Open " + url + "/#/incidents  |  Ctrl+C to stop.");
  if (process.platform === "win32")
    execFile("explorer.exe", [url + "/#/incidents"]);
});

import Store from "./DemoStore";
import Guide from "./DemoGuide";
import React, { useState, useEffect } from "react";
import LabConsole from "./LabConsole";
import { Chart, Fireworks } from "./Impact";
import "./live.css";
import "./shift.css";
import "./simulation.css";

const cases = [
  [
    "The empty rack",
    "The storefront opens, but the catalog is empty.",
    "An exited API container took both product routes offline. Restarting it restored all nine products.",
    "Compare docker ps with docker ps -a. The second includes stopped containers.",
    "Read the backend logs. A clean shutdown explains why the API cannot respond.",
    "Restart the stopped backend using the start command in help.",
  ],
  [
    "Wrong turn",
    "The API has products. Shoppers see a gateway error.",
    "Nginx was sending requests to port 8001. Reloading the route to port 8000 restored the catalog.",
    "Use check proxy and show backend to separate a gateway failure from a backend failure.",
    "Compare show upstream with the backend port. A valid configuration can still point to the wrong service.",
    "Set the upstream to the API port, test the syntax, then reload Nginx.",
  ],
  [
    "Under pressure",
    "Products load slowly while the API stays online.",
    "A batch job competed with requests for half a CPU core. Stopping the job reduced throttling and latency.",
    "Check products and CPU usage together. A successful request can still be slow.",
    "The CPU quota is half a core. Use show jobs to see what else is running.",
    "Stop the background batch, then check the catalog latency again.",
  ],
];
const blank = {
  start: 0,
  repair: 0,
  end: 0,
  answers: [],
  commands: [],
  edited: false,
  message: "",
};
const time = (ms) =>
  [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
export default function Simulation({
  visible,
  onActive,
  wrong,
  pressure,
  blocked,
}) {
  const i = pressure ? 2 : wrong ? 1 : 0;
  const [title, brief, lesson, ...tips] = cases[i];
  const [s, set] = useState(blank),
    [now, tick] = useState(Date.now);
  const active = !!s.start && !s.end,
    fault = active && !s.repair;
  useEffect(() => {
    if (!active || !visible) return;
    tick(Date.now());
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active, visible]);
  if (!visible) return null;
  const direct = !(fault && i === 0),
    proxy = direct && !(fault && wrong);
  const slow = fault && pressure,
    ms = slow ? 389 : 47;
  const chart = { "Direct Backend": [], "Through Nginx": [], CPU: [] };
  for (let j = 24; j >= 0; j--) {
    const t = (s.end || now) - 1000 * j;
    const bad = s.start > 0 && t >= s.start && (!s.repair || t < s.repair);
    chart["Direct Backend"].push(bad && i === 0 ? 0 : 1);
    chart["Through Nginx"].push(bad && !pressure ? 0 : 1);
    chart.CPU.push((bad ? 48 : 1) + (Math.floor(t / 1000) % 3));
  }
  function patch(change) {
    set((prev) => ({ ...prev, ...change }));
  }
  function repair() {
    const at = Date.now();
    tick(at);
    patch({
      repair: at,
      message: "Catalog restored. Select Verify to finish.",
    });
    return "Recovery applied. Check MiniMart and press Verify.";
  }
  function command(c) {
    patch({ commands: [...s.commands, c].slice(-6) });
    if (c === "docker ps" || c === "docker ps -a")
      return [
        "CONTAINER            STATE",
        "minimart-frontend    running",
        direct
          ? "minimart-backend     running"
          : c.endsWith("-a")
            ? "minimart-backend     exited"
            : "",
        "minimart-db          running",
      ]
        .filter(Boolean)
        .join("\n");
    if (c === "docker logs minimart-backend")
      return direct
        ? "GET /products 200 OK"
        : "Shutting down\nApplication shutdown complete.";
    if (c === "show backend")
      return "FastAPI · running · 8000/tcp\nGET /products 200";
    if (c === "show upstream")
      return (
        "proxy_pass http://backend:" +
        (fault && !s.edited ? 8001 : 8000) +
        "/;" +
        (fault && s.edited ? " (reload pending)" : "")
      );
    if (c === "check proxy")
      return "GET /api/products " + (proxy ? "200 OK" : "502 Bad Gateway");
    if (c === "nginx -t")
      return "Syntax OK. This does not test upstream connectivity.";
    if (c === "show cpu")
      return (
        "Limit 0.50 CPU · " +
        (slow
          ? "49% of one core · throttled 8/10 periods"
          : "2% of one core · throttled 0/10 periods")
      );
    if (c === "show jobs")
      return slow ? "Lab batch · running" : "Lab batch · stopped";
    if (c === "check products") return "9 products · " + ms + " ms";
    if (!fault)
      return active
        ? "Service restored. Press Verify."
        : "Start a case before making changes.";
    if (wrong && c === "set upstream 8000") {
      patch({ edited: true });
      return "Configuration saved. Test and reload to apply.";
    }
    if (wrong && c === "nginx -s reload" && !s.edited)
      return "Reloaded unchanged settings. Gateway still returns 502.";
    if (
      ["docker start minimart-backend", "nginx -s reload", "stop batch"][i] ===
      c
    )
      return repair();
    return "Type help for commands.";
  }
  function verify() {
    if (!active)
      return patch({ message: "Healthy baseline. Start to inject a fault." });
    if (fault)
      return patch({
        message: s.edited ? "The saved route is still pending reload." : brief,
      });
    patch({ end: Date.now(), message: lesson });
    onActive(false);
  }
  return (
    <article className="live sim">
      <small>INC-00{i + 1} / Browser simulation</small>
      <h2>{title}</h2>
      <div className="shiftTop">
        <div>
          <div className="clock">
            <strong>
              {s.end ? "Solved" : active ? "On shift" : "Standby"}
            </strong>
            <span>
              {s.start ? time(Math.max(0, (s.end || now) - s.start)) : "00:00"}
            </span>
          </div>
          <p role="status">
            {blocked
              ? "Finish or reset the other incident first."
              : s.message ||
                "Press Start, then type help. Commands affect only this simulation."}
          </p>
        </div>
        <div className="controls">
          <button
            disabled={active || blocked}
            onClick={() => {
              const at = Date.now();
              tick(at);
              set({ ...blank, start: at, message: brief });
              onActive(true);
            }}
          >
            {s.end ? "Replay" : "Start"}
          </button>
          <button disabled={blocked || !!s.end} onClick={verify}>
            Verify
          </button>
          <button
            disabled={blocked}
            onClick={() => {
              set(blank);
              onActive(false);
            }}
          >
            Reset
          </button>
        </div>
      </div>
      {s.end > 0 && <Fireworks />}
      <div className="labgrid">
        <div className="impact">
          <div className="shopLive">
            <div className="caption">
              MiniMart{" "}
              <strong>
                {proxy
                  ? slow
                    ? "Slow catalog"
                    : "9 products"
                  : "Catalog unavailable"}
              </strong>
            </div>
            <Store available={proxy} slow={slow} delay={ms} />
            <div className="readings">
              <span>API {direct ? "200" : "Offline"}</span>
              <span>Nginx {proxy ? "200 · " + ms + " ms" : "502"}</span>
            </div>
          </div>
          <Chart simulated chart={chart} cpu={pressure} />
          <div className="paths">
            {[
              ["API health", direct],
              ["Database via API", direct],
              ["Products via API", direct],
              ["Products via Nginx", proxy],
              ...(pressure ? [["Lab batch stopped", !slow]] : []),
            ].map(([name, pass]) => (
              <div key={name}>
                {name}
                <b data-pass={pass}>{pass ? "Pass" : "Fail"}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="desk">
          <LabConsole
            key={s.start}
            wrong={wrong}
            pressure={pressure}
            disabled={blocked}
            request={command}
          />
          <Guide
            key={"guide"+s.start}
            state={s}
            tips={tips}
            id={i + 1}
            elapsed={time(s.end - s.start)}
            patch={patch}
          />
        </div>
      </div>
    </article>
  );
}

import React, { useEffect, useRef, useState } from "react";

export function Chart({ chart, cpu, simulated = false }) {
  const rows = cpu
    ? [["CPU", "#d7fa8a"]]
    : [
        ["Direct Backend", "#c3a1ff"],
        ["Through Nginx", "#8be6dc"],
      ];
  const max = Math.max(60, ...(chart?.CPU || []));
  return (
    <div className="history">
      <div className="caption">
        <strong>
          {cpu ? "Backend CPU · one core" : "Product availability"}
        </strong>
        {simulated ? <span>Simulated</span> : <a href="http://127.0.0.1:3000/" target="_blank" rel="noopener">
          Grafana ↗
        </a>}
      </div>
      {rows.map(([name, color]) => {
        const samples = chart?.[name];
        const last = samples?.at(-1);
        const y = (v) => (cpu ? 46 - (42 * v) / max : v ? 5 : 29);
        return (
          <div className="trace" key={name} style={{ color }}>
            <span>{name}</span>
            {!samples ? (
              <i>Awaiting metrics</i>
            ) : (
              <svg
                viewBox={"0 0 244 " + (cpu ? 50 : 34)}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {samples.map((v, i) =>
                  v == null ? null : (
                    <g key={i}>
                      {samples[i - 1] != null && (
                        <path
                          stroke={color}
                          strokeWidth="2"
                          fill="none"
                          d={
                            "M" +
                            (10 * i - 8) +
                            " " +
                            y(samples[i - 1]) +
                            (cpu
                              ? " L" + (10 * i + 2) + " "
                              : " H" + (10 * i + 2) + " V") +
                            y(v)
                          }
                        />
                      )}
                      <circle
                        cx={10 * i + 2}
                        cy={y(v)}
                        r={i === 24 ? 3 : 1.2}
                        fill={color}
                      />
                    </g>
                  ),
                )}
              </svg>
            )}
            <b>
              {last == null ? "—" : cpu ? last + "%" : last ? "UP" : "DOWN"}
            </b>
          </div>
        );
      })}
      <div className="foot">
        {simulated ? "Recent samples · 1 second apart" : <>Prometheus · last 2 min · {cpu ? "30s average" : "probes can lag 15s"}</>}
      </div>
    </div>
  );
}
export function Impact({ base, auth, revision, cpu }) {
  const [feed, set] = useState(),
    [version, refresh] = useState(0);
  const signature = JSON.stringify(auth);
  useEffect(() => {
    let stopped = false,
      timer;
    const controller = new AbortController();
    async function poll() {
      try {
        const res = await fetch(base + "pulse", {
          headers: JSON.parse(signature),
          signal: controller.signal,
          cache: "no-store",
          redirect: "error",
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!stopped) set(data);
      } catch {
        if (!stopped) set(null);
      }
      if (!stopped) timer = setTimeout(poll, 5000);
    }
    poll();
    return () => {
      stopped = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [base, signature, revision, version]);
  const shop = feed?.shop;
  const status = !feed
    ? feed === null
      ? "Monitor unavailable"
      : "Connecting…"
    : !shop
      ? "Store unreachable"
      : shop.count === 9
        ? "9 products"
        : shop.count != null
          ? shop.count + " products"
          : "Catalog unavailable";
  return (
    <section className="impact" aria-label="Customer view and monitoring">
      <div className="shopLive">
        <div className="caption">
          <a href="http://127.0.0.1:8080/" target="_blank" rel="noopener">
            MiniMart ↗
          </a>
          <strong data-pass={feed ? shop?.count === 9 : undefined}>
            {status}
          </strong>
          <button
            aria-label="Reload storefront"
            onClick={() => refresh((v) => v + 1)}
          >
            ↻
          </button>
        </div>
        <div className="window">
          <iframe
            key={[version, revision, shop?.code, shop?.count].join("-")}
            title="Live MiniMart storefront"
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            src="http://127.0.0.1:8080/"
          />
          {feed && shop?.count == null && (
            <div className="emptyShelf">
              <svg
                width="64"
                height="64"
                viewBox="0 0 64 64"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M10 23h44l4 33H6z" fill="#ffcfe1" />
                <path d="M21 26v-9a11 11 0 0122 0v9M22 36v3m20-3v3m-16 9q6-7 12 0M7 7v10M2 12h10M56 11v8m-4-4h8" />
              </svg>
              <div>
                <b>Nothing to browse</b>
                <br />
                {shop
                  ? "The product shelf failed to load."
                  : "The catalog request went unanswered."}
              </div>
            </div>
          )}
        </div>
        <div className="readings">
          {["direct", "shop"].map((k) => (
            <span key={k}>
              {k === "direct" ? "API" : "Nginx"}{" "}
              <b data-pass={feed ? feed[k]?.count === 9 : undefined}>
                {!feed
                  ? "—"
                  : feed[k]
                    ? feed[k].code + " · " + feed[k].ms + " ms"
                    : "No response"}
              </b>
            </span>
          ))}
        </div>
      </div>
      <Chart cpu={cpu} chart={feed?.chart} />
    </section>
  );
}
export function Fireworks() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("still")
    )
      return;
    const ctx = el.getContext("2d");
    const w = (el.width = innerWidth),
      h = (el.height = innerHeight);
    const colors = [
      "#ceff83",
      "#ffc06a",
      "#fd8ed5",
      "#b391ff",
      "#81eeff",
      "#fff4df",
    ];
    const sparks = [];
    for (let j = 0; j < 7; j++) {
      const x = w * [0.23, 0.75, 0.5, 0.13, 0.85, 0.36, 0.66][j],
        y = h * (0.18 + Math.random() * 0.31);
      for (let n = 0; n < 88; n++) {
        const a = n * 2.4,
          s = (60 + Math.random() * 240) * Math.min(1, w / 670);
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 30,
          color: colors[(n + j) % 6],
          delay: j * 0.23,
          life: 1.2 + Math.random() * 1.2,
          r: n % 3,
        });
      }
    }
    const begin = performance.now();
    let frame;
    function draw(now) {
      const age = (now - begin) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const p of sparks) {
        const t = age - p.delay;
        if (t < 0 || t > p.life) continue;
        const d = (1 - Math.exp(-1.7 * t)) / 0.93;
        ctx.save();
        ctx.translate(p.x + p.vx * d, p.y + p.vy * d + 135 * t * t);
        ctx.globalAlpha = Math.min(1, (p.life - t) * 1.7);
        ctx.rotate(p.vx + t * 6);
        ctx.fillStyle = p.color;
        if (p.r) ctx.fillRect(-3, -5, 6 * Math.cos(8 * t), 10);
        else {
          ctx.shadowBlur = 9;
          ctx.shadowColor = p.color;
          ctx.fillRect(-2, -2, 4, 4);
        }
        ctx.restore();
      }
      if (age < 4) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas className="fireworks" aria-hidden="true" ref={ref} />;
}

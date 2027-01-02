const demo = import.meta.env.MODE === "demo";
import React, { useState } from "react";
import campaign from "./campaign.webp";
function Hero() {
  return (
    <section className="hero">
      <div>
        <small>MiniMart • {demo ? "Browser simulation" : "Night shift"}</small>
        <h1 tabIndex={-1}>
          <span>Break it.</span>
          <span>Diagnose it.</span>
          <i>Bring it back.</i>
        </h1>
        <p>
          You're on call for MiniMart. Follow the clues, find the fault and get
          the store back online.
        </p>
        <a className="primary" href="#/incidents">
          Choose an incident
        </a>
      </div>
      <button
        className="art"
        title="Wake the night shift cat"
        aria-label="Wake the cat and change the monitor display"
      >
        <svg viewBox="0 0 640 545" aria-hidden="true">
          <defs>
            <linearGradient id="shell" x2=".3" y2="1">
              <stop stopColor="#f1e3ff" />
              <stop offset=".35" stopColor="#c9aae9" />
              <stop offset="1" stopColor="#8867b6" />
            </linearGradient>
            <linearGradient id="side" x2=".8" y2=".3">
              <stop stopColor="#9274bd" />
              <stop offset="1" stopColor="#523975" />
            </linearGradient>
            <radialGradient id="glass">
              <stop stopColor="#32403f" />
              <stop offset="1" stopColor="#141628" />
            </radialGradient>
            <linearGradient id="fur" x2=".25" y2="1">
              <stop stopColor="#433354" />
              <stop offset=".65" stopColor="#171123" />
              <stop offset="1" stopColor="#0f0b1b" />
            </linearGradient>
            <pattern
              id="lines"
              width="4"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <path stroke="#9fffa1" opacity=".1" d="M0 0h4" />
            </pattern>
            <path id="star" d="M0-22Q2-2 16 0Q2 2 0 22Q-2 2-16 0Q-2-2 0-22" />
            <path
              id="screen"
              d="M193 280Q200 268 291 269T393 280Q403 294 399 362Q398 391 383 394Q292 405 201 394Q183 392 184 352T193 280"
            />
            <clipPath id="clip">
              <use href="#screen" />
            </clipPath>
          </defs>
          <g id="sky">
            <g stroke="#b999eb" opacity=".42" fill="none">
              <circle
                cx="320"
                cy="272"
                r="231"
                strokeDasharray="2 7"
                className="ring"
              />
              <ellipse
                cx="320"
                cy="272"
                rx="316"
                ry="152"
                transform="rotate(-30 320 272)"
              />
              <ellipse
                cx="320"
                cy="272"
                rx="315"
                ry="143"
                transform="rotate(24 320 272)"
                strokeDasharray="7 9"
              />
            </g>
            <path
              fill="#f6e6b2"
              d="M117 77a42 42 0 1 0 56 61Q108 147 117 77"
              style={{ filter: "drop-shadow(0 0 16px #ffdf9566)" }}
            />
            <g fill="#e2ff91">
              <use href="#star" x="522" y="105" className="spark" />
              <use href="#star" x="84" y="346" />
              <use href="#star" x="456" y="500" className="spark" />
            </g>
            <g fill="#e2caff">
              <use href="#star" x="159" y="462" />
              <use href="#star" x="579" y="228" className="spark" />
              <use href="#star" x="191" y="54" className="spark" />
              <use href="#star" x="56" y="197" />
            </g>
          </g>
          <g id="machine">
            <g
              transform="rotate(-6 320 290)"
              stroke="#110d20"
              strokeWidth="5"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path
                d="M439 402C596 520 625 349 554 356S502 555 331 483S132 371 95 421"
                fill="none"
                strokeWidth="13"
              />
              <path
                d="M439 399C596 517 625 346 554 353S502 552 331 480S132 368 95 418"
                fill="none"
                stroke="#745892"
                strokeWidth="4"
              />
              <path
                d="M394 194C557 241 494 74 549 135C584 181 474 242 451 140"
                id="tail"
                fill="none"
                strokeWidth="29"
              />
              <path
                d="M180 232L238 204Q248 199 270 199H454Q495 199 497 228V384Q498 411 473 423L415 453Z"
                fill="url(#side)"
              />
              <path
                d="M184 232L240 204Q252 199 267 199H463L422 230Z"
                fill="#e4cbff"
              />
              <path d="M195 435V461L225 473H395L448 448V424Z" fill="#634889" />
              <rect
                x="151"
                y="228"
                width="288"
                height="226"
                rx="31"
                fill="url(#shell)"
              />
              <rect
                x="169"
                y="251"
                width="247"
                height="160"
                rx="24"
                fill="#654e87"
                stroke="#4a346b"
              />
              <use href="#screen" fill="url(#glass)" />
              <g clipPath="url(#clip)" stroke="none">
                <use href="#screen" fill="url(#lines)" />
                <path
                  className="scan"
                  stroke="#d9ffb0"
                  strokeOpacity=".08"
                  strokeWidth="12"
                  d="M176 335H403"
                />
                <g
                  id="trace"
                  stroke="#dbff83"
                  strokeWidth="4"
                  fill="none"
                  style={{ filter: "drop-shadow(0 0 5px #dfff87aa)" }}
                >
                  <path d="M182 335H231L240 325 252 352 269 287 288 372 303 316 314 335H343L351 326 363 335H407" />
                  <circle r="5" fill="#ffffdc" id="dot" />
                </g>
                <text
                  id="message"
                  x="293"
                  y="346"
                  fontFamily="monospace"
                  fontWeight="bold"
                  fontSize="36"
                  textAnchor="middle"
                  fill="#dfff87"
                ></text>
                <path
                  d="M199 282Q254 272 327 279L192 344Q190 292 199 282"
                  fill="#ffffff0a"
                />
              </g>
              <path
                strokeWidth="6"
                stroke="#2b1b43"
                d="M182 432h65m212-157v56m10-61v56m10-61v56"
              />
              <circle cx="396" cy="432" r="9" fill="#dbff88" strokeWidth="3" />
              <circle cx="367" cy="432" r="5" fill="#503261" strokeWidth="2" />
              <g className="charm">
                <path
                  d="M479 354V426"
                  stroke="#d6b6ff"
                  strokeWidth="3"
                  strokeDasharray="1 6"
                />
                <path
                  d="M479 413L487 428 504 430 492 442 495 460 479 451 463 460 466 442 454 430 471 428Z"
                  fill="#ffe4a4"
                  strokeWidth="3"
                />
              </g>
              <path
                d="M234 217Q222 116 370 123Q473 116 463 201Q458 229 417 229H240Z"
                fill="url(#fur)"
              />
              <g id="head">
                <path
                  d="M192 164Q182 146 193 57Q195 42 209 54L264 95Q298 86 335 98L389 61Q402 52 402 70L399 162L413 174 399 178 408 188 392 188Q368 223 292 224Q207 225 192 185L174 186 185 174 171 170Z"
                  fill="url(#fur)"
                />
                <path
                  fill="#956795"
                  stroke="none"
                  d="M204 78L210 125 241 106ZM386 82L355 108 385 126Z"
                />
                <g id="eyes" stroke="none" fill="#deff89">
                  <ellipse cx="245" cy="159" rx="29" ry="30" />
                  <ellipse cx="339" cy="159" rx="29" ry="30" />
                  <g id="pupils" fill="#100d19">
                    <ellipse cx="245" cy="159" rx="13" ry="24" />
                    <ellipse cx="339" cy="159" rx="13" ry="24" />
                    <circle cx="240" cy="148" r="5" fill="white" />
                    <circle cx="334" cy="148" r="5" fill="white" />
                  </g>
                </g>
                <path
                  d="M285 175L298 175 291 181Z"
                  fill="#ffb4ce"
                  stroke="none"
                />
                <path
                  stroke="#f6c6e3"
                  strokeWidth="2"
                  fill="none"
                  d="M291 181Q284 191 278 184M291 181Q298 191 305 184M215 173L158 157M215 182L155 189M373 171L431 161M373 180L430 195"
                />
                <use
                  href="#star"
                  transform="translate(291 122) scale(.51)"
                  fill="#ddbbff"
                  stroke="none"
                />
              </g>
              <g fill="#21182f" strokeWidth="4">
                <rect x="209" y="209" width="53" height="37" rx="18" />
                <rect x="344" y="209" width="53" height="37" rx="18" />
              </g>
              <path
                d="M227 244v-9m14 9v-9m121 9v-9m14 9v-9"
                stroke="#746088"
                strokeWidth="3"
              />
            </g>
          </g>
          <g id="bug" fill="#edffac">
            <path d="M0 0C-22-27-23 1-10 1Q-14 16 0 0" />
            <path d="M0 0C22-27 23 1 10 1Q14 16 0 0" />
            <ellipse rx="2" ry="5" />
          </g>
        </svg>
      </button>
      <button className="down" id="down">
        Scroll to explore <span>↓</span>
      </button>
    </section>
  );
}
function Introduction() {
  return (
    <section className="chapter" id="intro">
      <div className="visual stack">
        <svg
          viewBox="0 0 540 440"
          role="img"
          aria-label="Exploded diagram of the MiniMart stack with its API layer highlighted"
        >
          <defs>
            <pattern
              id="grid"
              width="60"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 16L30 0 60 16 30 32Z"
                stroke="#666"
                strokeWidth=".65"
                fill="none"
              />
            </pattern>
            <radialGradient id="fade">
              <stop stopColor="white" />
              <stop offset="1" />
            </radialGradient>
            <mask id="fog">
              <rect width="540" height="440" fill="url(#fade)" />
            </mask>
            <linearGradient id="metal" x2=".85" y2="1">
              <stop stopColor="#c8a9f7" />
              <stop offset="1" stopColor="#644585" />
            </linearGradient>
            <linearGradient id="heat" x2="1" y2=".6">
              <stop stopColor="#e8ffc2" />
              <stop offset="1" stopColor="#9cc94a" />
            </linearGradient>
            <g id="layer" strokeLinejoin="round">
              <path d="M110 94L270 9 430 94 270 179Z" fill="var(--top)" />
              <path d="M110 94V133L270 218V179Z" fill="var(--left)" />
              <path d="M430 94V133L270 218V179Z" fill="var(--right)" />
              <g
                stroke="none"
                fill="#101113"
                transform="matrix(1 .531 0 1 126 111)"
              >
                <rect width="127" height="21" rx="3" />
                <path d="M8 7h28m-28 6h28" stroke="#747579" strokeWidth="2" />
                <circle cx="110" cy="10" r="4" fill="var(--light)" />
                <circle cx="97" cy="10" r="4" fill="var(--light)" />
              </g>
              <path
                transform="matrix(1 -.531 0 1 290 181)"
                d="M0 0H118M0 6H118M0 12H118M0 18H118"
                stroke="#101113"
                strokeWidth="3"
                strokeDasharray="3 3"
              />
            </g>
          </defs>
          <rect width="540" height="440" fill="url(#grid)" mask="url(#fog)" />
          <g
            stroke="#77797d"
            style={{
              "--top": "url(#metal)",
              "--left": "#463363",
              "--right": "#251d39",
              "--light": "#ededdd",
            }}
          >
            <use href="#layer" y="201" />
            <use
              href="#layer"
              y="110"
              stroke="#eeffbd"
              style={{
                "--top": "url(#heat)",
                "--left": "#bcdd79",
                "--right": "#72933c",
                "--light": "#e7ffa7",
              }}
            />
            <use href="#layer" y="19" />
          </g>
          <path
            d="M142 113L270 45 398 113 270 181Z"
            stroke="#888"
            strokeDasharray="3 4"
            fill="none"
          />
          <g transform="translate(270 110) scale(2 1.4)" fill="#dfff87">
            <use href="#star" />
          </g>
          <g stroke="#bbb" fill="none">
            <path d="M363 86L416 33H517M131 344L74 401H12" />
            <path stroke="#dfff87" d="M421 235L464 192H518" />
          </g>
          <g fontFamily="monospace" fontSize="13" fill="#ddd">
            <text x="425" y="26">
              01 / WEB
            </text>
            <text x="450" y="183" fill="#dfff87">
              02 / API
            </text>
            <text x="12" y="420">
              03 / DB
            </text>
          </g>
        </svg>
      </div>
      <div>
        <small>What is Crashmosis?</small>
        <h2>
          A playground for <i>things that break.</i>
        </h2>
        <p>
          Crashmosis is a troubleshooting lab. You’re the engineer on call for a
          small online store. When something goes wrong, you figure out which
          part failed and how to bring it back.
        </p>
        <p>
          Three {demo ? "simulations" : "live labs"} share the same MiniMart setup. Explore them without
          changing your running services.
        </p>
      </div>
    </section>
  );
}
function Walkthrough() {
  return (
    <section id="walk">
      <div className="sticky">
        <small>How it works</small>
        <h2>
          Follow the <i>signal.</i>
        </h2>
        <div className="term">
          <div>
            <span></span> MiniMart / incident replay
          </div>
          <pre aria-hidden="true"></pre>
        </div>
      </div>
      <div className="steps">
        <div>
          <code>01 / Observe</code>
          <h3>Spot the symptom.</h3>
          <p>
            The store opens, but the shelves are empty. Start with the request
            that should have loaded the products.
          </p>
        </div>
        <div>
          <code>02 / Investigate</code>
          <h3>Read the evidence.</h3>
          <p>
            A 502 means the gateway couldn’t get a valid response from the next
            service. Compare the proxy logs with the API logs. What stopped
            responding?
          </p>
        </div>
        <div>
          <code>03 / Recover</code>
          <h3>Check your diagnosis.</h3>
          <p>
            Decide what you’d fix before revealing the recovery steps. In this
            example, a successful request and nine visible products confirm the
            store is back.
          </p>
        </div>
      </div>
    </section>
  );
}
function StorePreview() {
  const [offline, setOffline] = useState(false);
  return (
    <section className="chapter" id="shop">
      <div>
        <small>The storefront</small>
        <h2>
          Meet <i>MiniMart.</i>
        </h2>
        <p>
          One shop, nine products. What does a backend outage look like to a
          shopper? Switch the preview to see which parts of the page still work.
        </p>
        <button
          className="switch"
          aria-pressed={offline}
          onClick={() => setOffline(!offline)}
        >
          {offline ? "Restore catalog" : "Preview an outage"}
        </button>
        <a
          className="local"
          target="_blank"
          rel="noopener"
          href={demo ? "https://github.com/Sonalip12/Crashmosis" : "http://127.0.0.1:8080/"}
        >
          {demo ? "Explore Docker source ↗" : "Open local store ↗"}
        </a>
      </div>
      <div className="visual">
        <div className="mock">
          <div className="bar">
            minimart<em>✳</em>
            <span>Shop all　 Bag (0)</span>
          </div>
          <div className="campaign">
            <div>
              Off <i>duty.</i>
            </div>
            <img alt="MiniMart weekend collection" src={campaign} />
          </div>
          <div className="rack" aria-live="polite">
            <div className="products" hidden={offline}>
              <b>On the rack　⁹</b>
              <div className="items">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
              </div>
            </div>
            <div className="failure" hidden={!offline}>
              <b>Oops! Unable to load products.</b>
              <br />
              502 Bad Gateway
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
function Mentor() {
  const hints = [
    "The shop shell and catalog load separately. A working homepage can still have a broken product request.",
    "A 502 means the gateway could not get a valid upstream response. Compare the direct API and Nginx checks to narrow it down.",
  ];
  const [count, setCount] = useState(0);
  return (
    <section className="chapter" id="mentor">
      <div className="visual ghost">
        <svg viewBox="0 0 500 400" aria-hidden="true">
          <defs>
            <linearGradient id="cloak" x1=".3" y1="0" x2=".6" y2="1">
              <stop stopColor="#fff6ff" />
              <stop offset=".56" stopColor="#ceafff" />
              <stop offset="1" stopColor="#885ee7" />
            </linearGradient>
          </defs>
          <g stroke="#b7a3fe" fill="none">
            <ellipse cx="250" cy="336" rx="112" ry="16" opacity=".6" />
            <ellipse
              cx="250"
              cy="336"
              rx="144"
              ry="25"
              opacity=".3"
              strokeDasharray="4 9"
              className="rip"
            />
          </g>
          <g className="spirit">
            <path
              d="M135 271C176 246 127 101 227 81S337 153 343 209Q347 254 388 267Q356 294 318 265Q291 315 249 271Q212 312 189 269Q158 291 135 271"
              fill="url(#cloak)"
              stroke="#ecd8ff"
              strokeWidth="3"
            />
            <path
              d="M185 176C185 109 311 112 311 176C311 236 185 236 185 176"
              fill="#26183c"
            />
            <g className="blink" fill="#eaff9f">
              <ellipse cx="221" cy="175" rx="8" ry="16" />
              <ellipse cx="275" cy="175" rx="8" ry="16" />
            </g>
            <path
              d="M240 189Q248 198 256 189"
              fill="none"
              stroke="#ffc0e9"
              strokeWidth="3"
            />
            <ellipse
              cx="242"
              cy="52"
              rx="49"
              ry="11"
              transform="rotate(-10 242 52)"
              stroke="#e3ff9c"
              strokeWidth="5"
              fill="none"
            />
            <path
              d="M158 202Q92 134 125 222Q142 253 162 237M336 217Q419 157 368 240Q346 258 336 241"
              fill="#e3c8ff"
            />
            <path
              d="M248 226L254 240 269 246 254 252 248 267 242 252 227 246 242 240Z"
              fill="#f6ffae"
            />
          </g>
          <g fill="#ecffa9">
            <use href="#star" x="90" y="112" className="spark" />
            <use href="#star" x="406" y="152" className="spark" />
            <use href="#star" x="392" y="72" className="spark" />
          </g>
        </svg>
      </div>
      <div>
        <small>Lab mentor • Preview</small>
        <h2>
          A little help <i>in the dark.</i>
        </h2>
        <p>
          {demo ? "Each simulation includes three guided hints. Preview two below." : "Stuck on an empty catalog? The mentor matches your question and lab activity to three hints per attempt. Try two sample hints below."}
        </p>
        <button
          className="switch"
          id="hint"
          onClick={() => setCount((count + 1) % 3)}
        >
          {count === 2
            ? "Reset example"
            : "Reveal hint " + (count + 1) + " of 2"}
        </button>
        <div id="clue" aria-live="polite">
          {hints.slice(0, count).map((h) => (
            <p key={h}>{h}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
function Portal() {
  return (
    <section className="gate" id="end">
      <div className="portal" aria-hidden="true">
        <div></div>
        <div></div>
        <div></div>
      </div>
      <small>Night shift • MiniMart</small>
      <h2>
        You're <i>on call.</i>
      </h2>
      <a href="#/incidents" className="primary">
        Enter the lab
      </a>
    </section>
  );
}
export default function Home({ hidden }) {
  return (
    <div id="journey" hidden={hidden}>
      <Hero />
      <Introduction />
      <Walkthrough />
      <StorePreview />
      <Mentor />
      <Portal />
    </div>
  );
}

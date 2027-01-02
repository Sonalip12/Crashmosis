import React, { useLayoutEffect, useState, useRef } from "react";
import { flushSync } from "react-dom";
import DockerIncident from "./LiveIncident";
import Simulation from "./Simulation";
const demo = import.meta.env.MODE === "demo";
const LiveIncident = demo ? Simulation : DockerIncident;
import Home from "./Home";
import { IncidentLibrary, Briefing } from "./Incidents";
import { startEffects } from "./motion";
const inLibrary = () => location.hash === "#/incidents";
export default function App() {
  const [library, setLibrary] = useState(inLibrary);
  const [selected, select] = useState(null);
  const [active, setActive] = useState(false);
  const [second, setSecond] = useState(false);
  const [third, setThird] = useState(false);
  const modal = useRef(null);
  function open(id) {
    select(id);
    modal.current.showModal();
  }
  function guide() {
    if (library) open("guide");
    else
      document.querySelector("#walk").scrollIntoView({
        behavior: document.documentElement.classList.contains("still")
          ? "instant"
          : "smooth",
      });
  }
  useLayoutEffect(() => {
    const effects = startEffects();
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    let saved = 0;
    function navigate() {
      const next = inLibrary();
      if (next) saved = scrollY;
      modal.current.close();
      effects.transition(() => {
        flushSync(() => setLibrary(next));
        scrollTo(0, next ? 0 : saved);
        effects.story();
        document
          .querySelector(next ? "#cases h2" : "h1")
          .focus({ preventScroll: true });
      });
    }
    window.addEventListener("hashchange", navigate);
    return () => {
      window.removeEventListener("hashchange", navigate);
      effects.stop();
      history.scrollRestoration = previous;
    };
  }, []);
  useLayoutEffect(() => {
    document.title = library
      ? "Incident library • Crashmosis"
      : "Crashmosis • Night shift";
  }, [library]);
  return (
    <>
      {" "}
      <div id="deep"></div>
      <div id="progress"></div>
      <canvas></canvas>
      <div id="halo" aria-hidden="true"></div>
      <svg
        aria-hidden="true"
        id="mist"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
      >
        <path
          fill="#362355"
          d="M0 76Q120 10 260 90T620 134T980 121T1320 103T1680 125T2100 90V220H0Z"
        />
        <path
          fill="#26193f"
          d="M0 145Q135 71 310 134T616 153T987 158T1390 106T1740 152T2100 106V220H0Z"
        />
      </svg>
      <header>
        <a href="#/home">
          <strong>
            <svg width="41" height="40" viewBox="0 0 44 40">
              <path
                fill="#ceafff"
                d="M3 22L6 3L17 12Q22 10 27 12L39 3L41 23Q42 37 22 37T3 22"
              />
              <path
                stroke="#130e20"
                strokeWidth="5"
                strokeLinecap="round"
                d="M15 20v5m14-5v5"
              />
            </svg>
            Crashmosis
          </strong>
        </a>
        <nav>
          <a href="#/home" aria-current={!library ? "page" : undefined}>
            Home
          </a>
          <a href="#/incidents" aria-current={library ? "page" : undefined}>
            Incidents
          </a>
          <button id="guide" onClick={guide}>
            How it works
          </button>
          <a target="_blank" rel="noopener" href={demo ? "https://github.com/Sonalip12/Crashmosis" : "http://127.0.0.1:3000/"}>
            {demo ? "GitHub ↗" : "Grafana ↗"}
          </a>
          <button id="motion" aria-label="Pause animations">
            II
          </button>
        </nav>
      </header>
      <main>
        <Home hidden={library} />
        <IncidentLibrary
          active={[active, second, third]}
          hidden={!library}
          open={open}
        />
      </main>
      <footer>
        <span>
          {demo ? "MiniMart • Browser simulation" : library
            ? "MiniMart • Local incident lab"
            : "MiniMart • Infrastructure incident lab"}
        </span>
        <a href={demo ? "https://github.com/Sonalip12/Crashmosis" : "http://127.0.0.1:8080/"} target="_blank" rel="noopener">
          {demo ? "Docker lab source" : "Open local MiniMart"} <span className="out"></span>
        </a>
      </footer>
      <dialog
        ref={modal}
        aria-label={
          selected === 0 || selected === 1 || selected === 2
            ? demo ? "MiniMart simulation" : "MiniMart live lab"
            : "Practice guide"
        }
        onClose={e => { if(e.target === e.currentTarget && !e.currentTarget.open) select(null); }}
      >
        <button aria-label="Close" onClick={() => modal.current.close()}>
          ×
        </button>
        <LiveIncident
          visible={selected === 0}
          onActive={setActive}
          blocked={second || third}
        />{" "}
        <LiveIncident
          wrong
          visible={selected === 1}
          onActive={setSecond}
          blocked={active || third}
        />
        <LiveIncident
          pressure
          visible={selected === 2}
          onActive={setThird}
          blocked={active || second}
        />
        {selected === "guide" && <Briefing key={selected} index={selected} />}
      </dialog>
    </>
  );
}

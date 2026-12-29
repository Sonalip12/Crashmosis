// The canvas, SVG animation loop and scroll observers share one lifecycle.
export function startEffects() {
  const controller = new AbortController();
  function listen(target, event, handler, options) {
    target.addEventListener(event, handler, {
      ...options,
      signal: controller.signal,
    });
  }
  let current = -1;
  const dialog = document.querySelector("dialog");
  const $ = (s) => document.querySelector(s),
    all = (s) => document.querySelectorAll(s);
  const canvas = $("canvas"),
    ctx = canvas.getContext("2d"),
    art = $(".art"),
    pulse = $("#trace path"),
    length = pulse.getTotalLength(),
    pref = matchMedia("(prefers-reduced-motion: reduce)");
  let w,
    h,
    t = 0,
    last = 0,
    paused = true,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    frame,
    mode = 0,
    timer;
  const stars = Array.from({ length: 175 }, () => [
    Math.random(),
    Math.random(),
    Math.random() * 6.28,
    Math.random() * 1.25 + 0.25,
  ]);
  function resize() {
    w = canvas.width = innerWidth;
    h = canvas.height = innerHeight;
  }
  resize();
  listen(window, "resize", () => {
    resize();
    if (paused) paint();
  });
  listen(window, "pointermove", (e) => {
    const r = $("#eyes").getBoundingClientRect();
    tx = Math.tanh((e.clientX - r.left - r.width / 2) / 160);
    ty = Math.tanh((e.clientY - r.top - r.height / 2) / 150);
  });
  function paint() {
    updateScene();
    x += (tx - x) * 0.09;
    y += (ty - y) * 0.09;
    $("#pupils").setAttribute(
      "transform",
      "translate(" + x * 10 + " " + y * 5 + ")",
    );
    $("#sky").setAttribute(
      "transform",
      "translate(" + -x * 11 + " " + -y * 10 + ")",
    );
    $("#machine").parentElement.style.transform =
      "perspective(800px) rotateY(" + x * 5 + "deg) rotateX(" + -y * 5 + "deg)";
    const q = Math.sin(t * 1.7) * 24;
    $("#tail").setAttribute(
      "d",
      "M410 189C540 256 549 " +
        (115 + q) +
        " 510 " +
        (107 + q) +
        "S461 " +
        (150 + q) +
        " 480 " +
        (160 + q),
    );
    const point = pulse.getPointAtLength(((t * 0.44 + 0.39) % 1) * length);
    $("#dot").setAttribute("cx", point.x);
    $("#dot").setAttribute("cy", point.y);
    ctx.clearRect(0, 0, w, h);
    for (const [u, v, a, r] of stars) {
      ctx.fillStyle = a > 5 ? "#e4ff99" : "#e9d3ff";
      ctx.globalAlpha = 0.37 + 0.29 * Math.sin(a + t * r);
      ctx.beginPath();
      ctx.arc(
        u * w + Math.cos(a + t * 0.4) * 7 + x * r * 8,
        (v * h - ((t * r * 3) % h) + h) % h,
        r,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    const z = t % 8;
    if (z < 1.3) {
      ctx.globalAlpha = Math.sin((z / 1.3) * Math.PI) * 0.6;
      const sx = w * 0.9 - z * 420,
        sy = z * 220;
      const g = ctx.createLinearGradient(sx, sy, sx + 115, sy - 60);
      g.addColorStop(0, "#fff");
      g.addColorStop(1, "transparent");
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 115, sy - 60);
      ctx.stroke();
    }
  }
  function loop(now) {
    if (now - last > 14) {
      t += Math.min((now - last) / 1000, 0.06);
      last = now;
      paint();
    }
    frame = requestAnimationFrame(loop);
  }
  function setPaused(value) {
    paused = value;
    cancelAnimationFrame(frame);
    document.documentElement.classList.toggle("still", paused);
    $("#motion").textContent = paused ? "Play" : "II";
    $("#motion").setAttribute(
      "aria-label",
      paused ? "Play animations" : "Pause animations",
    );
    paint();
    if (!paused) frame = requestAnimationFrame(loop);
    story();
  }
  pref.onchange = () => setPaused(pref.matches);
  $("#motion").onclick = () => setPaused(!paused);
  art.onclick = () => {
    if (!paused)
      for (let j = 0; j < 18; j++) {
        const a = (j * Math.PI) / 9,
          star = document.createElement("span");
        star.style.cssText =
          "position:absolute;top:48%;left:50%;width:8px;height:8px;pointer-events:none;background:" +
          (j % 2 ? "#dfff87" : "#d1afff");
        art.append(star);
        star.animate(
          [
            { opacity: 0 },
            { opacity: 1, offset: 0.22 },
            {
              transform:
                "translate(" +
                Math.cos(a) * art.clientWidth * 0.55 +
                "px," +
                Math.sin(a) * art.clientHeight * 0.55 +
                "px) rotate(225deg) scale(.2)",
              opacity: 0,
            },
          ],
          { duration: 850, easing: "ease-out" },
        ).onfinish = () => star.remove();
      }
    clearTimeout(timer);
    art.classList.remove("zap");
    void art.offsetWidth;
    art.classList.add("zap");
    $("#trace").style.display = "none";
    $("#message").textContent = ["MEOW!", "502?!", ">_ <", "9 LIVES"][
      mode++ % 4
    ];
    timer = setTimeout(() => {
      $("#message").textContent = "";
      $("#trace").style.display = "";
    }, 2000);
  };
  const root = document.documentElement,
    home = $("#journey"),
    halo = $("#halo");
  let mx = 0,
    my = 0,
    hx = 0,
    hy = 0,
    scale = 1,
    active = false,
    visible = false,
    stamp = 0,
    focusTime = -10;
  const fine = matchMedia("(pointer:fine)");
  function scatter(count) {
    if (paused || !fine.matches) return;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("i"),
        angle = Math.random() * 6.28,
        range = count > 1 ? 28 + Math.random() * 55 : 10 + Math.random() * 23;
      el.className = "dust";
      el.style.left = mx - 4 + "px";
      el.style.top = my - 4 + "px";
      if (Math.random() > 0.5) el.style.background = "#d7b6ff";
      (dialog.open ? dialog : document.body).append(el);
      el.animate(
        [
          { transform: "scale(1)" },
          {
            transform:
              "translate(" +
              Math.cos(angle) * range +
              "px," +
              Math.sin(angle) * range +
              "px) rotate(130deg) scale(.1)",
            opacity: 0,
          },
        ],
        { duration: 540, easing: "ease-out" },
      ).onfinish = () => el.remove();
    }
  }
  function track(e) {
    if (e.pointerType === "touch" || paused || !fine.matches) return;
    mx = e.clientX;
    my = e.clientY;
    if (!visible) {
      hx = mx;
      hy = my;
      visible = true;
    }
    halo.style.opacity = 1;
    active = !!e.target.closest("button,a,summary");
    focusTime = t;
    const c = e.target.closest(".card");
    if (c) {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", mx - r.left + "px");
      c.style.setProperty("--my", my - r.top + "px");
    }
    if (e.timeStamp - stamp > 36) {
      scatter(1);
      stamp = e.timeStamp;
    }
  }
  function hide() {
    halo.style.opacity = 0;
    visible = false;
  }
  listen(document, "pointermove", track);
  listen(document, "pointerdown", (e) => {
    track(e);
    if (e.pointerType !== "touch") scatter(13);
  });
  listen(document, "pointerleave", hide);
  listen(window, "blur", hide);
  function updateScene() {
    if (visible) {
      hx += (mx - hx) * 0.26;
      hy += (my - hy) * 0.26;
      scale += ((active ? 1.46 : 1) - scale) * 0.22;
      halo.style.transform =
        "translate3d(" +
        hx +
        "px," +
        hy +
        "px,0) rotate(" +
        t * 110 +
        "deg) scale(" +
        scale +
        ")";
    }
    if (home.hidden || scrollY > innerHeight * 1.3) return;
    const bx = 314 + 232 * Math.sin(t * 0.58 + 1.4),
      by = 258 + 155 * Math.sin(t * 1.16 + 2.8) + 14 * Math.cos(t * 3);
    $("#bug").setAttribute(
      "transform",
      "translate(" + bx + " " + by + ") rotate(" + Math.sin(t * 2) * 28 + ")",
    );
    if (t - focusTime > 2) {
      tx = (bx - 290) / 300;
      ty = (by - 174) / 265;
    }
  }
  const steps = [...all(".steps>div")],
    term = $("pre");
  const replay = [
    "GET /                  200 OK\nGET /api/products      502\n\nCatalog unavailable",
    "Nginx   › upstream unreachable\nFastAPI › shutdown complete\n\nAPI connection failed",
    "GET /api/products      200 OK\nProducts returned      9\n\nCatalog restored",
  ];
  function story() {
    const ratio = home.hidden
      ? 0
      : Math.min(
          1,
          Math.max(
            0,
            scrollY / Math.max(1, document.body.scrollHeight - innerHeight),
          ),
        );
    root.style.setProperty("--progress", ratio);
    root.style.setProperty(
      "--depth",
      paused ? 0 : Math.sin(ratio * Math.PI) * 0.92,
    );
    if (home.hidden) return;
    const narrow = innerWidth <= 830;
    const focus = narrow ? innerHeight * 0.68 : innerHeight * 0.5;
    const index = steps.reduce(
      (k, el, i) => (el.getBoundingClientRect().top < focus ? i : k),
      0,
    );
    if (index !== current) {
      current = index;
      term.textContent = replay[index];
      steps.forEach((el, i) => el.classList.toggle("on", index === i));
      if (!paused)
        term.animate(
          [{ clipPath: "inset(0 0 96% 0)" }, { clipPath: "inset(0 0 0 0)" }],
          { duration: 460, easing: "steps(6)" },
        );
    }
    for (const el of all(".visual")) {
      const r = el.parentElement.getBoundingClientRect();
      el.style.setProperty(
        "--lift",
        paused
          ? "0px"
          : Math.max(
              -38,
              Math.min(38, (r.top + r.height / 2 - innerHeight / 2) * 0.095),
            ) + "px",
      );
    }
    const distance = Math.max(
      0,
      $(".gate").getBoundingClientRect().top / innerHeight,
    );
    $(".portal").style.setProperty(
      "--zoom",
      paused ? 1 : Math.max(0.55, 1 - distance * 0.45),
    );
  }
  listen(window, "scroll", story, { passive: true });
  listen(window, "resize", story);
  $("#down").onclick = () =>
    $("#intro").scrollIntoView({ behavior: paused ? "instant" : "smooth" });
  const revealOnScroll = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          if (!paused)
            entry.target.animate(
              [
                { opacity: 0, translate: "0 34px" },
                { opacity: 1, translate: "0 0" },
              ],
              { duration: 780, easing: "ease-out" },
            );
          revealOnScroll.unobserve(entry.target);
        }
    },
    { threshold: 0.12 },
  );
  all(".chapter>div,.gate h2").forEach((el) => revealOnScroll.observe(el));

  setPaused(pref.matches);
  return {
    story,
    transition(swap) {
      root.style.setProperty("--px", visible ? mx + "px" : "50%");
      root.style.setProperty("--py", visible ? my + "px" : "50%");
      if (!paused && document.startViewTransition)
        document.startViewTransition(swap);
      else swap();
    },
    stop() {
      controller.abort();
      revealOnScroll.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      pref.onchange = null;
      art.onclick = null;
      $("#motion").onclick = null;
      $("#down").onclick = null;
    },
  };
}

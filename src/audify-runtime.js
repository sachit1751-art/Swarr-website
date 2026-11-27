// @ts-nocheck
export function initAudify() {

  const siteHeader = document.querySelector('.nav');
  if (siteHeader) {
    const updateHeaderHeight = () => {
      document.documentElement.style.setProperty('--nav-height', siteHeader.getBoundingClientRect().height + 'px');
    };
    if (window.ResizeObserver) {
      new ResizeObserver(updateHeaderHeight).observe(siteHeader);
    }
    window.addEventListener('pageshow', updateHeaderHeight);
    updateHeaderHeight();
  }


let stopped = false;
let currentRaf = 0;

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const root = document.documentElement;
  const fmt = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const setText = (el, v) => { if (el._t !== v) { el._t = v; el.textContent = v; } };
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const NIGHT_HEX = "#110D0D";

  /* ===== play/pause as one shape ===== */
  const PLAY = [[6, 4, 12, 7.8, 12, 16.2, 6, 20], [12, 7.8, 19, 12, 19, 12, 12, 16.2]];
  const PAUSE = [[6, 4.5, 10, 4.5, 10, 19.5, 6, 19.5], [14, 4.5, 18, 4.5, 18, 19.5, 14, 19.5]];
  function morphPath(ids, p) {
    ids.forEach((id, k) => {
      const a = PLAY[k], b = PAUSE[k], pts = [];
      for (let j = 0; j < 8; j += 2) pts.push((a[j] + (b[j] - a[j]) * p).toFixed(2) + " " + (a[j + 1] + (b[j + 1] - a[j + 1]) * p).toFixed(2));
      $(id).setAttribute("d", "M" + pts.join("L") + "Z");
    });
  }
  // Skip arrows that roll a step on: [t] 0..1 through one roll.
  function arrows(ids, t, forward) {
    const head = 9, h = 13, cy = 12, start = 3;
    const shapes = [[start, t], [start + t * head, 1], [start + head + t * head, 1 - t]];
    const d = shapes.map(([left, s]) => {
      if (s < 0.02) return "";
      const w = head * s, hh = h * s / 2;
      let pts = [[left, cy - hh], [left + w, cy], [left, cy + hh]];
      if (!forward) pts = pts.map(([x, y]) => [24 - x, y]);
      return "M" + pts.map((p) => p[0].toFixed(2) + " " + p[1].toFixed(2)).join("L") + "Z";
    });
    $(ids[0]).setAttribute("d", d[0] + d[1]);
    $(ids[1]).setAttribute("d", d[2]);
  }

  /* ===== nav: clear over the painted hero, solid after it ===== */
  const nav = $("nav"), hero = $("hero"), readline = $("readline");
  let solid = null;
  function onScroll() {
    const y = scrollY, doc = root.scrollHeight - innerHeight;
    const now = y > hero.offsetHeight - nav.offsetHeight;
    nav.classList.toggle("raised", y > 4 && !now);
    if (now !== solid) { solid = now; nav.classList.toggle("solid", now); themeMeta.setAttribute("content", now ? NIGHT_HEX : songs[index].tint); }
    readline.style.transform = "scaleX(" + (doc > 0 ? clamp(y / doc) : 0).toFixed(4) + ")";
  }
  const navToggle = $("nav-toggle"), mobileNav = $("mobile-nav");
  let scrollLockY = 0;
  if (navToggle && mobileNav) {
    const toggleMenu = (open) => {
      const show = typeof open === "boolean" ? open : mobileNav.hidden;
      mobileNav.hidden = !show;
      navToggle.setAttribute("aria-expanded", String(show));
      if (show) {
        scrollLockY = window.scrollY;
        document.documentElement.classList.add("menu-open");
        document.body.classList.add("menu-open");
        document.body.style.position = "fixed";
        document.body.style.top = "-" + scrollLockY + "px";
        document.body.style.width = "100%";
        nav.classList.add("solid");
      } else {
        document.documentElement.classList.remove("menu-open");
        document.body.classList.remove("menu-open");
        const restoreY = scrollLockY;
        document.body.style.position = "";
        document.body.style.top = "";
        document.body.style.width = "";
        window.scrollTo(0, restoreY);
        onScroll();
      }
      navToggle.innerHTML = show
        ? '<svg class="line-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
        : '<svg class="line-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>';
    };
    navToggle.addEventListener("click", (e) => { e.stopPropagation(); toggleMenu(); });
    const backBtn = $("mobile-nav-back"), closeBtn = $("mobile-nav-close");
    if (backBtn) backBtn.addEventListener("click", () => toggleMenu(false));
    if (closeBtn) closeBtn.addEventListener("click", () => toggleMenu(false));
    mobileNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", (e) => {
        const href = a.getAttribute("href");
        toggleMenu(false);
        if (href && href.startsWith("#")) {
          e.preventDefault();
          const target = document.querySelector(href);
          if (target) {
            setTimeout(() => {
              target.scrollIntoView({ behavior: "smooth" });
            }, 60);
          }
        }
      });
    });
    mobileNav.addEventListener("touchmove", (e) => {
      e.stopPropagation();
    }, { passive: true });
    document.addEventListener("click", (e) => {
      if (!mobileNav.hidden && !nav.contains(e.target)) toggleMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !mobileNav.hidden) toggleMenu(false);
    });
  }
  /* ===== hero player ===== */
  const songs = [
    { t: "Blinding Lights", a: "The Weeknd", al: "After Hours", img: "img/cover-00hd.jpg", tint: "#E5483A", dur: 200, at: 64 },
    { t: "Levitating", a: "Dua Lipa", al: "Future Nostalgia", img: "img/cover-01.jpg", tint: "#E46AA2", dur: 203, at: 41 },
    { t: "As It Was", a: "Harry Styles", al: "Harry's House", img: "img/cover-16.jpg", tint: "#5B86D6", dur: 167, at: 22 },
    { t: "Do I Wanna Know?", a: "Arctic Monkeys", al: "AM", img: "img/cover-08.jpg", tint: "#B7C1CC", dur: 272, at: 95 },
  ];
  const art = $("art");
  const imgs = songs.map((s, i) => { const im = new Image(); im.src = s.img; im.alt = s.al + " cover"; if (i) im.className = "out"; art.appendChild(im); return im; });
  let index = 0, playing = true, shownAt = performance.now(), base = songs[0].at, lastSwitch = performance.now();
  const HOLD = 7000;
  function show(i) {
    const prev = index;
    index = (i + songs.length) % songs.length;
    const s = songs[index];
    imgs[prev].classList.add("out"); imgs[index].classList.remove("out");
    root.style.setProperty("--tint", s.tint);
    if (!solid) themeMeta.setAttribute("content", s.tint);
    $("hex").textContent = s.tint;
    const names = $("names"); names.classList.add("swap");
    setTimeout(() => { $("title").textContent = s.t; $("artist").textContent = s.a; $("album").textContent = s.al; names.classList.remove("swap"); }, still ? 0 : 260);
    base = s.at; shownAt = performance.now(); lastSwitch = shownAt;
    setTimeout(drawXf, still ? 0 : 950);
    if (still) paintHero();
  }
  const position = () => playing ? base + (performance.now() - shownAt) / 1000 : base;
  let morph = 1, morphTo = 1;
  morphPath(["ppa", "ppb"], 1);
  $("pp").addEventListener("click", () => {
    if (playing) base = position(); else { shownAt = performance.now(); lastSwitch = shownAt; }
    playing = !playing; morphTo = playing ? 1 : 0;
    $("pp").setAttribute("aria-label", playing ? "Pause" : "Play");
    if (still) { morph = morphTo; morphPath(["ppa", "ppb"], morph); }
  });
  $("next").addEventListener("click", () => show(index + 1));
  $("prev").addEventListener("click", () => show(index - 1));
  const miniWords = "Oh Danny boy, the pipes, the pipes are calling".split(" ");
  $("mini-lyric").innerHTML = miniWords.map((w) => "<span>" + w + "</span>").join(" ");
  const miniSpans = [...$("mini-lyric").children];

  // The waveform under the hero is the phone's seek bar, drawn wide. Click it to seek.
  const wave = $("wave");
  let waveBars = [], waveLit = -1;
  const waveHeight = (i) => 0.16 + 0.84 * Math.abs(Math.sin(i * 0.31) * 0.55 + Math.sin(i * 0.083 + 2) * 0.3 + Math.sin(i * 1.73) * 0.15);
  function buildWave() {
    const n = Math.max(24, Math.floor(wave.clientWidth / 7));
    if (n === waveBars.length) return;
    wave.textContent = ""; waveBars = []; waveLit = -1;
    for (let i = 0; i < n; i++) { const b = document.createElement("i"); b.style.height = (waveHeight(i) * 100).toFixed(1) + "%"; wave.appendChild(b); waveBars.push(b); }
  }
  function paintWave(f) {
    const lit = Math.round(clamp(f) * waveBars.length);
    if (lit === waveLit) return;
    waveBars.forEach((b, i) => b.classList.toggle("on", i < lit));
    waveLit = lit;
  }
  buildWave(); addEventListener("resize", () => { buildWave(); if (still) paintHero(); });
  wave.addEventListener("click", (e) => {
    const r = wave.getBoundingClientRect();
    base = clamp((e.clientX - r.left) / r.width) * songs[index].dur; shownAt = performance.now(); lastSwitch = shownAt;
    if (still) paintHero();
  });
  function paintHero() {
    const s = songs[index], pos = Math.min(position(), s.dur);
    $("progress").style.width = (pos / s.dur * 100).toFixed(2) + "%";
    setText($("pos"), fmt(pos)); setText($("left"), "-" + fmt(s.dur - pos));
    paintWave(pos / s.dur);
    return pos;
  }

  /* ===== lyrics card: a sweep through each letter ===== */
  const LYRIC = [
    "Oh Danny boy, the pipes, the pipes are calling",
    "From glen to glen, and down the mountain side",
    "The summer's gone, and all the roses falling",
    "'Tis you, 'tis you must go and I must bide",
  ];
  const kar = $("karaoke");
  let lyricStyle = "karaoke";
  const kLines = LYRIC.map((text) => {
    const line = document.createElement("div"); line.className = "k-line";
    const words = [];
    text.split(" ").forEach((w, wi) => {
      // The space between words sits outside them, so a wrapped line starts flush.
      if (wi) line.appendChild(document.createTextNode(" "));
      const ws = document.createElement("span"); ws.className = "wrd";
      const chars = [...w].map((ch) => { const c = document.createElement("span"); c.className = "ch"; c.textContent = ch; ws.appendChild(c); return c; });
      line.appendChild(ws); words.push({ el: ws, chars, held: /[,]$/.test(w) || w.length > 6 });
    });
    kar.appendChild(line);
    return { line, words };
  });
  // Each word takes time by its length; a held word (end of a phrase) lasts longer.
  const timings = kLines.map((l) => { let t = 0; return l.words.map((w) => { const d = 140 + w.chars.length * 42 + (w.held ? 260 : 0); const s = t; t += d; return [s, d]; }).concat([[t, 900]]); });
  let kIndex = 0, kStart = performance.now();
  function setLyricStyle(s) {
    lyricStyle = s;
    kLines.forEach((l) => { l.line.classList.remove("style-karaoke", "style-fluid", "style-bounce", "style-reveal"); l.line.classList.add("style-" + s); });
    document.querySelectorAll("#lyric-styles .pill").forEach((p) => p.classList.toggle("on", p.dataset.style === s));
  }
  document.querySelectorAll("#lyric-styles .pill").forEach((p) => p.addEventListener("click", () => setLyricStyle(p.dataset.style)));
  setLyricStyle("karaoke");
  // Lines change places once per line, not every frame; only the line being
  // sung is touched while it plays, and a letter is written only when its
  // fill changes.
  function placeLines() {
    kLines.forEach((l, i) => {
      const rel = (i - kIndex + kLines.length) % kLines.length;
      l.line.classList.toggle("now", rel === 0);
      l.line.classList.toggle("past", rel === kLines.length - 1);
      l.line.classList.toggle("next", rel === 1);
      l.line.style.transform = rel === 0 ? "scale(1.035)" : "scale(1)";
      l.line.style.order = rel;
      if (rel !== 0) l.words.forEach((w) => {
        w.el.classList.remove("held", "sung");
        w.chars.forEach((c) => { if (c._p !== 0) { c._p = 0; c.style.setProperty("--p", 0); } });
      });
    });
  }
  placeLines();
  function lyricsFrame(t) {
    const tm = timings[kIndex];
    const total = tm[tm.length - 1][0] + tm[tm.length - 1][1];
    let el = t - kStart;
    if (el > total) { kIndex = (kIndex + 1) % kLines.length; kStart = t; el = 0; placeLines(); }
    const l = kLines[kIndex], timing = timings[kIndex];
    l.words.forEach((w, wi) => {
      const [st, d] = timing[wi];
      const p = clamp((el - st) / d);
      const n = w.chars.length;
      w.chars.forEach((c, ci) => {
        const v = Math.round(clamp(p * n - ci) * 100) / 100;
        if (c._p !== v) { c._p = v; c.style.setProperty("--p", v); }
      });
      const singing = p > 0 && p < 1;
      w.el.classList.toggle("held", singing && w.held && lyricStyle !== "reveal");
      if (lyricStyle === "bounce" && p > 0) w.el.classList.add("sung");
    });
  }
  if (still) { kLines[0].words.forEach((w) => w.chars.forEach((c) => c.style.setProperty("--p", 1))); }

  /* ===== quality upgrade card ===== */
  let qStart = performance.now();
  const Q_MS = 6500, UPGRADE_AT = 0.28;
  $("replay-q").addEventListener("click", () => { qStart = performance.now(); if (still) qualityFrame(qStart + Q_MS * 0.7); });
  function qualityFrame(t) {
    const p = ((t - qStart) % Q_MS) / Q_MS;
    $("q-play-a").style.left = (p * 100) + "%";
    $("q-play-b").style.left = (p * 100) + "%";
    const up = p > UPGRADE_AT;
    $("q-hi").style.left = (UPGRADE_AT * 100) + "%";
    $("q-hi").style.width = up ? ((p - UPGRADE_AT) * 100) + "%" : "0";
    $("q-lo").style.width = (Math.min(p, UPGRADE_AT) * 100) + "%";
    setText($("q-ours"), up ? "Opus 160 kbps" : "AAC 128 kbps");
    setText($("q-now"), up ? "Opus" : "AAC 128");
    $("q-gap").style.opacity = p > 0.46 && p < 0.62 ? 1 : 0.35;
  }

  /* ===== listen together card: the app's own correction ===== */
  const DRIFT_MS = 400, IN_STEP = 25, MAX_NUDGE = 0.05, FULL = 120;
  let hostPos = 72000, guestPos = 72000, rate = 1;
  // With reduced motion there is no clock, so the catch-up runs at once and the result is shown.
  $("knock").addEventListener("click", () => { guestPos -= 300; if (still) { for (let k = 0; k < 1000; k++) togetherFrame(0, 16, false); togetherFrame(0, 0); } });
  function togetherFrame(t, dt, draw = true) {
    hostPos += dt; guestPos += dt * rate;
    const d = guestPos - hostPos;
    if (Math.abs(d) > DRIFT_MS) { guestPos = hostPos; rate = 1; }
    else if (Math.abs(d) > IN_STEP) rate = 1 - MAX_NUDGE * clamp(d / FULL, -1, 1);
    else rate = 1;
    if (!draw) return;
    const dur = 200000;
    $("t-host").style.width = ((hostPos % dur) / dur * 100) + "%";
    $("t-guest").style.width = ((guestPos % dur) / dur * 100) + "%";
    const f = (ms) => { ms = ms % dur; return Math.floor(ms / 60000) + ":" + (ms / 1000 % 60).toFixed(1).padStart(4, "0"); };
    setText($("p-host"), f(hostPos)); setText($("p-guest"), f(guestPos));
    setText($("drift"), Math.round(d) + " ms");
    setText($("rate"), rate.toFixed(2) + "x");
    $("drift-dot").style.left = (50 + clamp(d / 320, -1, 1) * 46) + "%";
  }

  /* ===== sound card ===== */
  const HZ = ["25", "40", "63", "100", "160", "250", "400", "630", "1k", "1.6k", "2.5k", "4k", "6.3k", "10k", "16k"];
  const PRESETS = { Flat: HZ.map(() => 0), "Bass boost": [7, 6.5, 6, 5, 3.5, 2, .5, 0, 0, 0, 0, 0, 0, 0, 0], Clarity: [-5, -1.5, 2, 2, .5, -1.5, -2, -.5, .5, 1.5, 2.5, 3, 3, 3.5, 4], Vocal: [-2, -2, -1.5, -1, 0, 1.5, 3, 4, 4.5, 4, 2.5, 1, 0, -.5, -1] };
  const eq = $("eq"), gains = PRESETS["Bass boost"].slice();
  const bands = HZ.map((f) => {
    const b = document.createElement("div"); b.className = "band";
    b.innerHTML = '<div class="spec"></div><div class="groove"></div><div class="knob"></div>';
    eq.appendChild(b);
    const l = document.createElement("span"); l.textContent = f; $("hz").appendChild(l);
    return { b, knob: b.querySelector(".knob"), spec: b.querySelector(".spec") };
  });
  function placeKnobs() { const h = eq.clientHeight / 2 - 10; bands.forEach((x, i) => { x.knob.style.transform = "translateY(" + (-gains[i] / 12 * h).toFixed(1) + "px)"; }); }
  const presetBox = $("presets");
  Object.keys(PRESETS).forEach((name) => {
    const p = document.createElement("button"); p.className = "pill" + (name === "Bass boost" ? " on" : ""); p.textContent = name;
    p.addEventListener("click", () => { PRESETS[name].forEach((g, i) => { gains[i] = g; }); placeKnobs(); [...presetBox.children].forEach((c) => c.classList.toggle("on", c === p)); });
    presetBox.appendChild(p);
  });
  let dragging = null;
  function setFromPointer(e, i) {
    const r = eq.getBoundingClientRect();
    const v = clamp(1 - (e.clientY - r.top) / r.height) * 24 - 12;
    gains[i] = Math.round(v * 2) / 2; placeKnobs();
    [...presetBox.children].forEach((c) => c.classList.remove("on"));
  }
  bands.forEach((x, i) => {
    x.b.addEventListener("pointerdown", (e) => {
      // A mouse can set a band anywhere on it; a finger has to take the knob.
      if (e.pointerType !== "mouse" && !x.knob.contains(e.target)) return;
      dragging = i; x.b.classList.add("drag"); x.b.setPointerCapture(e.pointerId); setFromPointer(e, i);
    });
    x.b.addEventListener("pointermove", (e) => { if (dragging === i) setFromPointer(e, i); });
    const end = () => { dragging = null; x.b.classList.remove("drag"); };
    x.b.addEventListener("pointerup", end); x.b.addEventListener("pointercancel", end);
  });
  placeKnobs(); addEventListener("resize", placeKnobs);
  // Equal-power crossfade: the outgoing song falls on a cosine as the next rises on a sine.
  const xf = $("xf"), xc = xf.getContext("2d");
  function drawXf() {
    const d = Math.min(devicePixelRatio || 1, 2), w = xf.clientWidth, h = xf.clientHeight;
    if (!w || !h) return;
    xf.width = w * d; xf.height = h * d; xc.setTransform(d, 0, 0, d, 0, 0);
    const len = +$("xf-slider").value; $("xf-val").textContent = len + " s";
    const span = w * (len / 12) * 0.86, x0 = (w - span) / 2;
    const tint = getComputedStyle(root).getPropertyValue("--tint").trim() || "#E5483A";
    const grey = getComputedStyle(xf).color || "#BBBBBB";
    xc.clearRect(0, 0, w, h);
    xc.lineWidth = 2.5; xc.lineCap = "round";
    [[grey, (q) => Math.cos(q * Math.PI / 2)], [tint, (q) => Math.sin(q * Math.PI / 2)]].forEach(([col, f]) => {
      xc.strokeStyle = col; xc.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const q = clamp((x - x0) / span);
        const y = 8 + (1 - f(q)) * (h - 16);
        x ? xc.lineTo(x, y) : xc.moveTo(x, y);
      }
      xc.stroke();
    });
  }
  xf.style.color = "var(--muted)";
  $("xf-slider").addEventListener("input", drawXf);
  addEventListener("resize", drawXf);
  drawXf();

  /* ===== button designs card ===== */
  const demo = $("btn-demo");
  let bdPlaying = true, bdMorph = 1, bdTo = 1, rollPrev = 1, rollNext = 1;
  morphPath(["bd-a", "bd-b"], 1); arrows(["bd-pa", "bd-pb"], 1, false); arrows(["bd-na", "bd-nb"], 1, true);
  document.querySelectorAll("#btn-styles .pill").forEach((p) => p.addEventListener("click", () => {
    demo.className = "btn-demo " + p.dataset.b + (bdPlaying ? " playing" : "");
    document.querySelectorAll("#btn-styles .pill").forEach((q) => q.classList.toggle("on", q === p));
  }));
  $("bd-main").addEventListener("click", () => { bdPlaying = !bdPlaying; bdTo = bdPlaying ? 1 : 0; demo.classList.toggle("playing", bdPlaying); $("bd-main").setAttribute("aria-label", bdPlaying ? "Pause" : "Play"); if (still) { bdMorph = bdTo; morphPath(["bd-a", "bd-b"], bdTo); } });
  $("bd-prev").addEventListener("click", () => { rollPrev = 0; });
  $("bd-next").addEventListener("click", () => { rollNext = 0; });

  /* ===== radar ===== */
  const radar = $("radar");
  [[.62, .38], [.3, .62], [.78, .7], [.44, .24], [.2, .3]].forEach(([x, y]) => { const s = document.createElement("i"); s.className = "st"; s.style.left = x * 100 + "%"; s.style.top = y * 100 + "%"; radar.appendChild(s); });

  /* ===== colour chapter ===== */
  const crate = $("colour"), stack = $("stack"), stepsEl = $("crate-steps");
  const cards = songs.map((d, i) => {
    const c = document.createElement("div"); c.className = "cardx"; c.innerHTML = '<img src="' + d.img + '" alt="' + d.al + ' cover, for ' + d.t + '">'; c.style.zIndex = songs.length - i; stack.appendChild(c);
    const li = document.createElement("li"); li.innerHTML = '<i class="sw" style="background:' + d.tint + '"></i><div><b>' + d.t + '</b><span>' + d.a + '</span></div><code>' + d.tint + '</code>'; stepsEl.appendChild(li);
    return c;
  });
  const crateSteps = [...stepsEl.children];
  let shownStep = -1;
  function crateFx(vh) {
    const r = crate.getBoundingClientRect();
    const p = still ? 0 : clamp(-r.top / Math.max(1, r.height - vh));
    const pos = p * (cards.length - 1);
    cards.forEach((c, i) => {
      const d = i - pos; let tx = 0, ty = 0, rot = 0, sc = 1, op = 1;
      if (d < 0) { const q = ease(clamp(-d)); tx = -q * 118; ty = q * 6; rot = -q * 16; op = 1 - q; }
      else { sc = 1 - Math.min(d, 3) * 0.075; ty = -Math.min(d, 3) * 6; rot = Math.min(d, 3) * (i % 2 ? 3.5 : -3.5); }
      c.style.transform = "translate(" + tx.toFixed(2) + "%," + ty.toFixed(2) + "%) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")";
      c.style.opacity = op.toFixed(3);
    });
    const now = Math.min(cards.length - 1, Math.round(pos));
    if (now !== shownStep) { shownStep = now; crate.style.setProperty("--wash", songs[now].tint); crateSteps.forEach((li, k) => li.classList.toggle("on", k === now)); }
  }

  /* ===== pinned screens ===== */
  const screens = $("screens"), pin = $("pin"), rail = pin.querySelector(".rail"), figs = [...rail.children];
  // Scrolling down slides the screenshots across, on phones too, and with
  // reduced motion as well: the row only moves as far as you scroll.
  const pinned = true;
  let railTravel = 0, centres = [], laidWidth = 0;
  // The small viewport height: it doesn't change when a phone's address bar
  // slides in and out, so the section never changes length under the finger.
  const svhProbe = document.createElement("div");
  svhProbe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;height:100svh;width:0;top:0";
  document.body.appendChild(svhProbe);
  let svh = svhProbe.offsetHeight || innerHeight;
  addEventListener("resize", () => { svh = svhProbe.offsetHeight || innerHeight; });
  function layout(force) {
    if (!force && innerWidth === laidWidth) return;
    laidWidth = innerWidth;
    screens.classList.toggle("pinned", pinned);
    railTravel = Math.max(0, rail.scrollWidth - innerWidth);
    // offsetLeft ignores transforms, so these are the resting centres.
    centres = figs.map((f) => f.offsetLeft + f.offsetWidth / 2);
    // On phones one flick covers a lot of page, so the row takes twice the
    // scrolling to cross and can't be skipped past in a blink.
    pin.style.height = Math.round(railTravel * (innerWidth < 900 ? 2.1 : 1.15) + svh - nav.offsetHeight) + "px";
    railFx(svh, !still);
  }
  layout(true); addEventListener("resize", () => layout(false)); addEventListener("load", () => layout(true));
  figs.forEach((f) => {
    const im = f.querySelector("img");
    if (im && !im.complete) im.addEventListener("load", () => layout(true), { once: true });
  });
  if (document.fonts) document.fonts.ready.then(() => layout(true));

  /* ===== closing word ===== */
  const letters = [..."Swarr"].map((ch) => { const s = document.createElement("span"); s.textContent = ch; s.setAttribute("aria-hidden", "true"); $("word").appendChild(s); return s; });

  /* ===== releases ===== */
  // releases.json is written next to this page each time it's deployed, and the site is
  // redeployed after every release, so it always names the newest build without the page
  // being edited. GitHub's API is asked as well, for download counts; it allows 60 lookups
  // an hour per network, so it can't be relied on alone. The copy below only fills in
  // notes for v0.2.0.
  const LATEST_PAGE = "https://github.com/prxshxnt-dev/Swarr/releases/latest";
  const FALLBACK = [];
  const ago = (iso) => { const d = (Date.now() - new Date(iso)) / 864e5; return d < 1 ? "today" : d < 2 ? "yesterday" : d < 30 ? Math.floor(d) + " days ago" : Math.floor(d / 30) + " months ago"; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mb = (bytes) => (bytes / 1048576).toFixed(1) + " MB";
  function notesOf(rel) {
    if (rel.highlights) return rel.highlights.slice(0, 2);
    const known = FALLBACK.find((f) => f.tag_name === rel.tag_name);
    const rawLines = (rel.body || "").split("\n").map((l) => l.trim()).filter((l) => /^[-*] /.test(l)).map((l) => l.replace(/^[-*] /, "").replace(/\*\*/g, "").replace(/\(?https?:\/\/\S+\)?/g, "").trim()).filter(Boolean);
    const lines = rawLines.map((l) => (l.length > 80 ? l.slice(0, 77) + "..." : l));
    return lines.length ? lines.slice(0, 2) : (known && known.highlights ? known.highlights.slice(0, 2) : []);
  }
  function renderReleases(list, live) {
    const box = $("rel-list"); box.innerHTML = "";
    list.slice(0, 5).forEach((rel, i) => {
      const assets = rel.assets || [];
      const isPhoneApk = (a) => /\.apk$/i.test(a.name) && !/(?:^tv-|TV|Wear)/i.test(a.name);
      const phoneApk =
        assets.find((a) => isPhoneApk(a) && /arm64-v8a/i.test(a.name)) ||
        assets.find((a) => isPhoneApk(a) && /universal/i.test(a.name)) ||
        assets.find((a) => isPhoneApk(a) && /^Swarr-[0-9]/i.test(a.name)) ||
        assets.find(isPhoneApk) ||
        assets.find((a) => /\.apk$/i.test(a.name));
      const apkUrl = phoneApk && phoneApk.browser_download_url;
      const downloads = assets.filter((a) => /\.apk$/i.test(a.name)).reduce((n, a) => n + (a.download_count || 0), 0);
      const notes = notesOf(rel);
      const when = new Date(rel.published_at);
      const dated = isNaN(when) ? "" : when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + " &middot; " + ago(rel.published_at);
      const row = document.createElement("article"); row.className = "rel";
      let sideHtml = '<div class="side" style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">';
      if (phoneApk) {
        sideHtml += '<a class="btn btn-tint btn-small" href="' + esc(phoneApk.browser_download_url) + '" title="Download Android APK"><svg class="line-ico"><use href="#i-download"/></svg>Download APK' + (phoneApk.size ? ' <span class="sub">' + mb(phoneApk.size) + '</span>' : '') + '</a>';
      }
      if (rel.html_url) {
        sideHtml += '<a href="' + esc(rel.html_url) + '" target="_blank" rel="noopener" style="font-size: 13px; margin-left: auto;">Notes &rsaquo;</a>';
      }
      if (live && downloads) {
        sideHtml += '<span class="num" style="width: 100%;">' + downloads.toLocaleString("en-US") + ' downloads</span>';
      }
      sideHtml += '</div>';

      row.innerHTML =
        '<div class="ver"><b>' + esc(rel.tag_name) + '</b>' + (i === 0 ? '<span class="new">Latest</span>' : '') + (dated ? '<small>' + dated + '</small>' : '') + '</div>' +
        '<div class="notes"><h3>' + esc(rel.name || rel.tag_name) + '</h3>' + (notes.length ? '<ul>' + notes.map((n) => '<li>' + esc(n) + '</li>').join("") + '</ul>' : '<p>See the release notes on GitHub.</p>') + '</div>' +
        sideHtml;
      box.appendChild(row);

      if (i === 0) {
        $("ver-badge").textContent = rel.tag_name + (rel.prerelease ? " · Pre" : "");
        if (notes.length) {
          $("ver-note").textContent = "Latest release: " + notes[0];
        } else if (rel.name && rel.name !== rel.tag_name) {
          $("ver-note").textContent = rel.name;
        } else {
          $("ver-note").textContent = "See what's new in " + rel.tag_name;
        }

        document.querySelectorAll("[data-latest-apk]").forEach((link) => {
          link.href = apkUrl || LATEST_PAGE;
        });

        const size = $("dl-size");
        size.hidden = !(phoneApk && phoneApk.size);
        if (phoneApk && phoneApk.size) size.textContent = mb(phoneApk.size);
      }
    });
    $("rel-intro").textContent = list.length + (list.length === 1 ? " published build" : " published builds") + ", straight from GitHub Releases.";
    $("rel-source").textContent = live ? "Synced live from GitHub Releases (prxshxnt-dev/Swarr)." : "Loaded from repository releases feed.";
  }
  const published = (list) => {
    if (!Array.isArray(list)) return [];
    const nonDraft = list.filter((r) => !r.draft);
    const stable = nonDraft.filter((r) => !r.prerelease);
    return stable.length ? stable : nonDraft;
  };
  const getJson = (url, opts) => fetch(url, opts).then((r) => {
    const ct = (r.headers.get("content-type") || "").toLowerCase();
    if (!r.ok || !ct.includes("application/json")) return Promise.reject(r.status);
    return r.json();
  });
  const relSig = (list) => (list || []).slice(0, 5).map((r) =>
    [
      r.tag_name || "",
      r.name || "",
      r.published_at || "",
      r.prerelease ? "1" : "0",
      (r.body || "").length,
      (r.assets || []).map((a) => `${a.name}:${a.size || 0}:${a.download_count || 0}`).join(","),
    ].join("|")
  ).join("||");

  let releasesShown = false;
  let renderedSig = "";
  let renderedLive = false;
  const applyReleases = (list, live) => {
    const clean = published(list);
    if (!clean.length) return false;
    const sig = relSig(clean);
    if (!releasesShown || sig !== renderedSig || (live && !renderedLive)) {
      renderReleases(clean, live);
      releasesShown = true;
      renderedSig = sig;
      renderedLive = live;
    }
    return true;
  };

  function updateStars(count) {
    const s = $("stars-nav");
    if (!s) return;
    if (typeof count === "number" && count > 0) {
      s.textContent = count.toLocaleString("en-US");
      s.hidden = false;
    } else {
      s.hidden = true;
    }
  }

  function renderEmptyReleases(live, repoInfo, latestCommit) {
    const box = $("rel-list");
    const commitLine = latestCommit && latestCommit.message
      ? '<p style="margin-top:6px;">Latest commit on <code>' + esc((repoInfo && repoInfo.default_branch) || "main") + '</code>: <a href="' + esc(latestCommit.url || "https://github.com/prxshxnt-dev/Swarr/commits") + '" target="_blank" rel="noopener">' + esc(latestCommit.message) + '</a>' + (latestCommit.date ? ' (' + esc(ago(latestCommit.date)) + ')' : '') + '.</p>'
      : '';
    const emptySig = "EMPTY|" + (live ? "1" : "0") + "|" + (latestCommit?.message || "") + "|" + (repoInfo?.pushed_at || "");
    if (releasesShown && renderedSig === emptySig) return;
    renderedSig = emptySig;
    releasesShown = true;
    renderedLive = live;

    box.innerHTML =
      '<article class="rel">' +
      '<div class="ver"><b>Upcoming</b><span class="new">GitHub</span></div>' +
      '<div class="notes"><h3>No releases published yet</h3><p>Builds for Swarr will appear here automatically as soon as they are published to <a href="https://github.com/prxshxnt-dev/Swarr/releases" target="_blank" rel="noopener">prxshxnt-dev/Swarr</a>.</p>' + commitLine + '</div>' +
      '<div class="side" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><a class="btn btn-tint btn-small" href="https://github.com/prxshxnt-dev/Swarr" target="_blank" rel="noopener"><svg class="line-ico"><use href="#i-code"/></svg>View Repository</a></div>' +
      '</article>';
    $("ver-badge").textContent = "GitHub";
    $("ver-note").textContent = latestCommit && latestCommit.message
      ? "Latest on GitHub: " + latestCommit.message
      : "Follow Swarr releases on prxshxnt-dev/Swarr";
    $("rel-intro").textContent = "Synced live with prxshxnt-dev/Swarr on GitHub.";
    const pushedNote = repoInfo && repoInfo.pushed_at ? " · Last updated " + ago(repoInfo.pushed_at) : "";
    $("rel-source").textContent = (live ? "Synced live from GitHub (prxshxnt-dev/Swarr)" : "Source of truth: github.com/prxshxnt-dev/Swarr") + pushedNote + ".";
  }

  let lastGithubSyncAt = 0;
  let githubSyncInFlight = null;

  async function syncGitHub(force = false) {
    const now = Date.now();
    if (!force && now - lastGithubSyncAt < 20000) return;
    if (githubSyncInFlight) return githubSyncInFlight;
    lastGithubSyncAt = now;

    githubSyncInFlight = (async () => {
      const bust = "?t=" + Date.now();
      let liveLoaded = false;
      try {
        const apiData = await getJson("/api/releases" + bust, { cache: "no-store" });
        if (apiData) {
          updateStars(apiData.stargazers_count);
          if (Array.isArray(apiData.releases)) {
            if (apiData.releases.length > 0 && applyReleases(apiData.releases, true)) {
              liveLoaded = true;
            } else {
              renderEmptyReleases(true, apiData.repo, apiData.latest_commit);
              liveLoaded = true;
            }
          }
        }
      } catch {}

      if (!liveLoaded) {
        try {
          const [ghList, repo] = await Promise.all([
            getJson("https://api.github.com/repos/prxshxnt-dev/Swarr/releases?per_page=15", { cache: "no-store" }),
            getJson("https://api.github.com/repos/prxshxnt-dev/Swarr", { cache: "no-store" }).catch(() => null),
          ]);
          if (repo) updateStars(repo.stargazers_count);
          if (Array.isArray(ghList) && ghList.length > 0 && applyReleases(ghList, true)) {
            liveLoaded = true;
          } else if (Array.isArray(ghList) && ghList.length === 0) {
            renderEmptyReleases(true, repo, null);
            liveLoaded = true;
          }
        } catch {}
      }

      if (!releasesShown) {
        applyReleases(FALLBACK, false);
      }
      if (!releasesShown) {
        renderEmptyReleases(false, null, null);
      }
    })().finally(() => {
      githubSyncInFlight = null;
    });

    return githubSyncInFlight;
  }

  // Paint from local feed only if it has builds, then always upgrade with live GitHub data from prxshxnt-dev/Swarr.
  getJson("/releases.json", { cache: "no-store" })
    .then((list) => applyReleases(list, false))
    .catch(() => {});
  syncGitHub(true);

  /* ===== contribution calendar ===== */
  // A year of days from GitHub's contribution graph, by week, newest on the right.
  let calResizeBound = false;
  let calFitFn = null;
  let renderedCalSig = "";
  function renderCalendar(days) {
    const calSig = days.length + ":" + days.reduce((s, d) => s + d.count, 0) + ":" + (days[days.length - 1]?.date || "");
    if (calSig === renderedCalSig) return;
    renderedCalSig = calSig;
    const grid = $("cal-grid"), months = $("cal-months");
    grid.textContent = ""; months.textContent = "";
    const first = new Date(days[0].date + "T00:00:00");
    // Start the first column on Sunday, as GitHub does.
    for (let k = 0; k < first.getDay(); k++) { const pad = document.createElement("i"); pad.style.visibility = "hidden"; pad.style.setProperty("--w", 0); grid.appendChild(pad); }
    let week = 0, lastMonth = -1, total = 0, busiest = null;
    const dateFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });
    const monthName = new Intl.DateTimeFormat("en", { month: "short" });
    days.forEach((d, i) => {
      const date = new Date(d.date + "T00:00:00");
      week = Math.floor((i + first.getDay()) / 7);
      if (date.getDay() === 0 || i === 0) {
        if (date.getMonth() !== lastMonth && date.getDate() <= 7) {
          const m = document.createElement("span");
          m.textContent = monthName.format(date);
          m.style.gridColumn = String(week + 1);
          months.appendChild(m);
          lastMonth = date.getMonth();
        }
      }
      const cell = document.createElement("i");
      cell.dataset.l = String(d.level);
      cell.style.setProperty("--w", week);
      cell.title = (d.count === 0 ? "No contributions" : d.count + (d.count === 1 ? " contribution" : " contributions")) + " on " + dateFmt.format(date);
      grid.appendChild(cell);
      total += d.count;
      if (!busiest || d.count > busiest.count) busiest = d;
    });
    $("cal-total").textContent = total.toLocaleString("en-US");
    if (busiest && busiest.count > 0) $("cal-note").textContent = "contributions in the last year · busiest day " + dateFmt.format(new Date(busiest.date + "T00:00:00")) + " with " + busiest.count;
    const scroller = $("cal-scroll"), cal = $("cal"), weeks = week + 1;
    calFitFn = () => {
      const w = scroller.clientWidth;
      if (!w) return;
      const gap = w > 700 ? 4 : 3;
      const c = Math.max(11, Math.min(20, Math.floor((w - gap * (weeks - 1)) / weeks)));
      cal.style.setProperty("--c", c + "px");
      cal.style.setProperty("--g", gap + "px");
      scroller.scrollLeft = scroller.scrollWidth;
    };
    calFitFn();
    if (!calResizeBound) {
      calResizeBound = true;
      addEventListener("resize", () => calFitFn && calFitFn(), { passive: true });
      if (window.ResizeObserver) {
        new ResizeObserver(() => calFitFn && calFitFn()).observe(scroller);
      }
    }
    if (!still) requestAnimationFrame(() => grid.classList.add("in"));
  }

  let lastCalSyncAt = 0;
  async function syncContributions(force = false) {
    const now = Date.now();
    if (!force && now - lastCalSyncAt < 60000) return;
    lastCalSyncAt = now;
    const bust = "?t=" + Date.now();
    const sources = [
      () => getJson("/api/contributions" + bust, { cache: "no-store" }),
      () => getJson("https://github-contributions-api.jogruber.de/v4/prxshxnt-dev?y=last", { cache: "no-store" }),
      () => getJson("/contributions.json", { cache: "no-store" }),
    ];
    for (const load of sources) {
      try {
        const data = await load();
        if (data && Array.isArray(data.contributions) && data.contributions.length) {
          renderCalendar(data.contributions);
          return;
        }
      } catch {}
    }
    if (!renderedCalSig) {
      $("cal-total").textContent = "See it on GitHub";
      $("cal-note").textContent = "The calendar couldn't be loaded just now.";
      $("cal-scroll").hidden = true;
    }
  }
  syncContributions(true);

  const onTabReturn = () => {
    if (!document.hidden) {
      syncGitHub(false);
      syncContributions(false);
    }
  };
  document.addEventListener("visibilitychange", onTabReturn);
  window.addEventListener("focus", onTabReturn);
  const pollTimer = setInterval(() => {
    if (!document.hidden) {
      syncGitHub(false);
      syncContributions(false);
    }
  }, 5 * 60 * 1000);

  /* ===== what's on screen ===== */
  // Parts off screen keep their clocks but aren't drawn, so scrolling has
  // the main thread to itself.
  const onScreen = new Set();
  let shown = () => true;
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); }), { rootMargin: "120px 0px" });
    shown = (el) => onScreen.has(el);
    ["hero", "karaoke", "q-play-b", "t-host", "eq", "btn-demo", "colour", "pin", "outro"].forEach((id) => { const el = $(id); if (el) seen.observe(el); });
  }

  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ===== one clock for everything that moves ===== */
  const stage = $("stage"), phone = $("phone");
  let rx = 0, ry = 0, tx = 0, ty = 0;
  stage.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = stage.getBoundingClientRect(); tx = ((e.clientY - r.top) / r.height - .5) * -12; ty = ((e.clientX - r.left) / r.width - .5) * 16; });
  stage.addEventListener("pointerleave", () => { tx = 0; ty = 0; });
  const outro = $("outro");
  let clock = 0, lastFrame = performance.now(), visible = !document.hidden;
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; lastFrame = performance.now(); });

  function frame(t) {
    const dt = Math.min(64, t - lastFrame); lastFrame = t;
    // The small viewport height, so the address bar sliding in and out never
    // nudges a scroll effect.
    const vh = svh, y = scrollY;

    // Hero player, its moving cover and the waveform under it.
    const heroOn = shown(hero);
    if (heroOn) paintHero();
    if (morph !== morphTo) { morph += (morphTo - morph) * 0.2; if (Math.abs(morphTo - morph) < 0.004) morph = morphTo; morphPath(["ppa", "ppb"], morph); }
    if (playing) {
      clock += dt / 1000;
      if (t - lastSwitch > HOLD) show(index + 1);
    }
    if (playing && heroOn) {
      const z = 0.075 + 0.035 * Math.sin(clock * 0.21), room = z * 0.42;
      const im = imgs[index];
      im.style.transform = "translate(" + (room * 100 * (0.7 * Math.sin(clock * 0.13) + 0.3 * Math.sin(clock * 0.31 + 1.3))).toFixed(2) + "%," + (room * 100 * (0.7 * Math.cos(clock * 0.11) + 0.3 * Math.sin(clock * 0.27 + 0.4))).toFixed(2) + "%) scale(" + (1 + z).toFixed(4) + ")";
      const lit = Math.floor((clock * 2.2) % (miniSpans.length + 3));
      miniSpans.forEach((sp, i) => sp.classList.toggle("on", i < lit));
    }
    if (heroOn) {
      const hp = clamp(y / Math.max(1, hero.offsetHeight));
      const stacked = window.innerWidth <= 900;
      rx += (tx - rx) * 0.08; ry += (ty - ry) * 0.08;
      const tyPx = stacked ? 0 : (-hp * 70);
      const rotZ = stacked ? (-1 + hp * 2) : (-2 + hp * 4);
      phone.style.transform = "translateY(" + tyPx.toFixed(1) + "px) rotate(" + rotZ.toFixed(2) + "deg) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    }

    if (visible) {
      if (shown($("karaoke"))) lyricsFrame(t); else kStart += dt;
      if (shown($("q-play-b"))) qualityFrame(t);
      togetherFrame(t, dt, shown($("t-host")));
      if (shown($("btn-demo"))) {
        if (bdMorph !== bdTo) { bdMorph += (bdTo - bdMorph) * 0.22; if (Math.abs(bdTo - bdMorph) < 0.004) bdMorph = bdTo; morphPath(["bd-a", "bd-b"], bdMorph); }
        if (rollPrev < 1) { rollPrev = Math.min(1, rollPrev + dt / 420); arrows(["bd-pa", "bd-pb"], ease(rollPrev), false); }
        if (rollNext < 1) { rollNext = Math.min(1, rollNext + dt / 420); arrows(["bd-na", "bd-nb"], ease(rollNext), true); }
      }
      if (shown(eq)) bands.forEach((x, i) => { const v = 0.5 + 0.28 * Math.sin(t * 0.0042 * (1 + i * 0.11) + i * 1.9) + 0.2 * Math.sin(t * 0.0071 + i * 0.7); x.spec.style.transform = "scaleY(" + (clamp(v) * (1 - i / 22) * 0.9 + 0.08).toFixed(3) + ")"; });
    }

    if (shown(crate)) crateFx(vh);

    if (pinned && shown(pin)) railFx(vh, true);

    if (shown(outro)) {
      const or = outro.getBoundingClientRect();
      const op = clamp((vh - or.top) / (vh * 0.8));
      letters.forEach((l, i) => { const q = ease(clamp(op * 1.6 - i * 0.075)); l.style.transform = "translateY(" + ((1 - q) * 105).toFixed(1) + "%) rotate(" + ((1 - q) * 8).toFixed(2) + "deg)"; });
    }

    (!stopped ? (currentRaf = requestAnimationFrame(frame)) : 0);
  }
  /* The screenshots follow the scroll; the tilt is left out with reduced motion. */
  function railFx(vh, tilt) {
    const pr = pin.getBoundingClientRect(), navH = nav.offsetHeight;
    const pp = clamp(-(pr.top - navH) / Math.max(1, pr.height - (svh - navH)));
    const shift = pp * railTravel;
    rail.style.transform = "translateX(" + (-shift).toFixed(1) + "px)";
    // The tilt follows the scroll position, never where a card was last
    // drawn, so it can't feed back on itself and wobble.
    if (tilt) figs.forEach((f, i) => { const c = clamp((centres[i] - shift - innerWidth / 2) / innerWidth, -1, 1); f.style.transform = "perspective(1000px) rotateY(" + (c * -16).toFixed(2) + "deg) translateY(" + (Math.abs(c) * 26).toFixed(1) + "px) scale(" + (1 - Math.abs(c) * 0.06).toFixed(3) + ")"; });
  }
  railFx(svh, !still);
  if (still) {
    const stillRail = () => { if (pinned) railFx(svh, false); };
    addEventListener("scroll", stillRail, { passive: true });
    addEventListener("resize", stillRail);
    stillRail();
    paintHero();
    crateFx(svh);
    qualityFrame(qStart + Q_MS * 0.7);
    togetherFrame(0, 0);
  } else (!stopped ? (currentRaf = requestAnimationFrame(frame)) : 0);

  return () => {
    stopped = true;
    if (currentRaf) cancelAnimationFrame(currentRaf);
    clearInterval(pollTimer);
    document.removeEventListener("visibilitychange", onTabReturn);
    window.removeEventListener("focus", onTabReturn);
  };
}

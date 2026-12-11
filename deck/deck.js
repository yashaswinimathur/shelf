/* =====================================================================
   deck.js · a small slide engine
   ---------------------------------------------------------------------
   Slides:   <section class="slide"> … </section>, each drawn on a 1600×900 canvas.
   Builds:   data-step="2"   appears from step 2 on
             data-only="2"   only at step 2
             data-until="2"  until step 2, then gone
   Figures:  <svg class="fig" data-fig="name"></svg> plus figure("name", { shapes, steps })  (see figure.js)
   Needs:    figure.js loaded before this file
   Keys:     → space PageDown click: next   ← PageUp: back   F fullscreen   D dark
             O overview   S speaker window   P make a PDF (one page per step)
   ===================================================================== */
(() => {
  const W = 1600, H = 900;
  const { FIGS, build: buildFig, stateAt, paint, effects } = window.Fig;

  /* ---------------------------------------------------------------
     The deck
     --------------------------------------------------------------- */
  let slides = [], cur = 0, step = 0;
  const figsOf = (sec) => [...sec.querySelectorAll("svg.fig")];
  function stepsOf(sec) {
    let n = 0;
    sec.querySelectorAll("[data-step],[data-only],[data-until]").forEach((e) => (n = Math.max(n, +(e.dataset.step || e.dataset.only || e.dataset.until) || 0)));
    figsOf(sec).forEach((f) => { const d = FIGS[f.dataset.fig]; if (d) n = Math.max(n, (f.dataset.start ? +f.dataset.start : 0) + d.steps.length - 1); });
    return n + 1;
  }
  function applyBuilds(sec, k) {
    sec.querySelectorAll("[data-step]").forEach((e) => e.classList.toggle("hidden", k < +e.dataset.step));
    sec.querySelectorAll("[data-only]").forEach((e) => e.classList.toggle("hidden", k !== +e.dataset.only));
    sec.querySelectorAll("[data-until]").forEach((e) => e.classList.toggle("hidden", k > +e.dataset.until));
  }
  function applyFigs(sec, k, animate, forward) {
    for (const f of figsOf(sec)) {
      const def = FIGS[f.dataset.fig]; if (!def) continue;
      if (!f._G) f._G = buildFig(f, def);
      const fk = Math.max(0, Math.min(def.steps.length - 1, k - (+f.dataset.start || 0)));
      const S = stateAt(def, fk); paint(f._G, S, animate);
      if (forward && animate && fk === k - (+f.dataset.start || 0)) effects(f._G, def.steps[fk], S);
    }
  }
  function show(i, k, animate = true) {
    const forward = i === cur ? k > step : i > cur;
    const changed = i !== cur;
    cur = Math.max(0, Math.min(slides.length - 1, i)); step = Math.max(0, Math.min(stepsOf(slides[cur]) - 1, k));
    slides.forEach((s, j) => s.classList.toggle("current", j === cur));
    applyBuilds(slides[cur], step);
    applyFigs(slides[cur], step, animate && !changed, forward);
    document.getElementById("deck-progress").style.width = `${((cur + (step + 1) / stepsOf(slides[cur])) / slides.length) * 100}%`;
    document.getElementById("deck-count").textContent = `${cur + 1} / ${slides.length}`;
    history.replaceState(null, "", `#${cur + 1}.${step + 1}`);
    chan && chan.postMessage({ cur, step });
  }
  const next = () => (step < stepsOf(slides[cur]) - 1 ? show(cur, step + 1) : cur < slides.length - 1 && show(cur + 1, 0));
  const prev = () => (step > 0 ? show(cur, step - 1) : cur > 0 && show(cur - 1, stepsOf(slides[cur - 1]) - 1));

  function fit() { const s = Math.min(innerWidth / W, innerHeight / H); document.documentElement.style.setProperty("--scale", s); }

  /* overview: every slide at a glance; click one to jump */
  function overview(on) {
    document.body.classList.toggle("overview", on);
    if (on) slides.forEach((s, j) => { applyBuilds(s, stepsOf(s) - 1); applyFigs(s, 99, false, false); s.onclick = () => { overview(false); show(j, 0, false); }; });
    else { slides.forEach((s) => (s.onclick = null)); show(cur, step, false); }
  }

  /* PDF: lay every step out as its own page, then print → "Save as PDF" */
  function printPages(noPrint) {
    const box = document.createElement("div"); box.id = "print-pages";
    slides.forEach((s) => { const n = stepsOf(s); for (let k = 0; k < n; k++) { if (document.body.dataset.pdf === "last" && k < n - 1) continue; const c = s.cloneNode(true); c.classList.add("current", "page"); c.querySelectorAll("aside.notes").forEach((a) => a.remove()); c.querySelectorAll("svg.fig").forEach((f) => (f._G = null)); applyBuilds(c, k); box.appendChild(c); c.querySelectorAll("svg.fig").forEach((f) => { f._G = buildFig(f, FIGS[f.dataset.fig]); const def = FIGS[f.dataset.fig]; paint(f._G, stateAt(def, Math.max(0, Math.min(def.steps.length - 1, k - (+f.dataset.start || 0)))), false); }); } });
    document.body.appendChild(box); document.body.classList.add("printing");
    const done = () => { box.remove(); document.body.classList.remove("printing"); removeEventListener("afterprint", done); };
    addEventListener("afterprint", done);
    if (!noPrint) setTimeout(() => window.print(), 300);
    return box.children.length;
  }

  /* speaker window: notes, timer, what comes next. Opens with S. */
  let chan = "BroadcastChannel" in window ? new BroadcastChannel("deck") : null;
  function speaker() {
    const w = window.open("", "deck-speaker", "width=900,height=600"); if (!w) return;
    w.document.write(`<title>Speaker</title><body style="margin:0;background:#16171c;color:#eee;font:18px system-ui;display:grid;grid-template-rows:auto 1fr;height:100vh"><div style="display:flex;gap:20px;padding:14px 18px;background:#0d0e12;align-items:baseline"><b id="t" style="font:700 34px ui-monospace,monospace">0:00</b><span id="w"></span><span style="flex:1"></span><button id="r" style="font:inherit">reset timer</button></div><div style="padding:18px;overflow:auto"><div id="n" style="font-size:24px;line-height:1.5"></div><p id="x" style="color:#999;margin-top:30px"></p></div></body>`);
    const t0 = { v: Date.now() };
    w.document.getElementById("r").onclick = () => (t0.v = Date.now());
    const paintW = () => { const s = slides[cur]; const n = s.querySelector("aside.notes"); w.document.getElementById("n").innerHTML = n ? n.innerHTML : "<i>no notes for this slide</i>"; w.document.getElementById("w").textContent = `slide ${cur + 1}/${slides.length} · step ${step + 1}/${stepsOf(s)}`; const nx = slides[cur + 1]; w.document.getElementById("x").textContent = nx ? "next: " + (nx.dataset.title || nx.querySelector("h1,h2")?.textContent || "") : "last slide"; };
    paintW(); const iv = setInterval(() => { if (w.closed) return clearInterval(iv); const s = Math.floor((Date.now() - t0.v) / 1000); w.document.getElementById("t").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; paintW(); }, 500);
    w.addEventListener("keydown", key);
  }

  function key(e) {
    if (e.target.closest && e.target.closest("input,textarea")) return;
    const k = e.key;
    if (["ArrowRight", "ArrowDown", " ", "PageDown", "Enter", "n"].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p"].includes(k) && k !== "p") { e.preventDefault(); prev(); }
    else if (k === "Home") show(0, 0, false); else if (k === "End") show(slides.length - 1, stepsOf(slides[slides.length - 1]) - 1, false);
    else if (k === "f" || k === "F") (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
    else if (k === "d" || k === "D") { document.body.classList.toggle("dark"); try { localStorage.setItem("deck-dark", document.body.classList.contains("dark") ? 1 : 0); } catch (x) {} }
    else if (k === "o" || k === "O" || k === "Escape") overview(!document.body.classList.contains("overview") && k !== "Escape");
    else if (k === "s" || k === "S") speaker();
    else if (k === "P") printPages();
  }

  window.deck = { next: () => next(), prev: () => prev(), go: (i, k) => show(i, k), pages: () => printPages(true), where: () => [cur, step] };
  function init() {
    slides = [...document.querySelectorAll("section.slide")];
    document.body.insertAdjacentHTML("beforeend", `<div id="deck-progress"></div><div id="deck-ui"><a href="https://yashaswinimathur.github.io/shelf/" data-same-tab title="back to Obvious in Hindsight">⌂</a><button data-a="prev" title="back (←)">←</button><span id="deck-count"></span><button data-a="next" title="next (→)">→</button><button data-a="o" title="all slides (O)">▦</button><button data-a="d" title="light / dark (D)">◐</button><button data-a="f" title="fullscreen (F)">⛶</button><button data-a="P" title="save as PDF (shift+P)">PDF</button></div>`);
    document.getElementById("deck-ui").onclick = (e) => { const a = e.target.closest("button")?.dataset.a; if (!a) return; e.stopPropagation(); if (a === "next") next(); else if (a === "prev") prev(); else key({ key: a, target: e.target, preventDefault() {} }); };
    try { if (localStorage.getItem("deck-dark") === "1") document.body.classList.add("dark"); } catch (x) {}
    if (window.renderMathInElement) renderMathInElement(document.body, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false });
    fit(); addEventListener("resize", fit);
    addEventListener("keydown", key);
    document.getElementById("deck-stage").addEventListener("click", (e) => { if (document.body.classList.contains("overview") || e.target.closest("a,button")) return; (e.clientX < innerWidth * 0.25 ? prev : next)(); });
    let sx = null; addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true }); addEventListener("touchend", (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) (dx < 0 ? next : prev)(); sx = null; });
    addEventListener("hashchange", () => { const h = location.hash.match(/^#(\d+)(?:\.(\d+))?/); if (h && (+h[1] - 1 !== cur || (h[2] ? +h[2] - 1 : 0) !== step)) show(+h[1] - 1, h[2] ? +h[2] - 1 : 0, false); });
    const m = location.hash.match(/^#(\d+)(?:\.(\d+))?/);
    cur = -1; show(m ? +m[1] - 1 : 0, m && m[2] ? +m[2] - 1 : 0, false);
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();

/* links: everything opens in a new tab except jumps within the page (#…) and the page tabs (nav.pages, .pager).
   Set at click time, so links added later (hub list, notes) follow the same rule. */
(() => {
  if (window.__newTabLinks) return; window.__newTabLinks = true;
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || a.hasAttribute("download")) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href) || a.closest("nav.pages, .pager, [data-same-tab]")) return;
    a.target = "_blank";
    if (new URL(a.href, location.href).origin !== location.origin) a.rel = "noopener";
  }, true);
})();

/* the Shelf icon in the browser tab, unless the page has its own */
(() => { if (document.querySelector('link[rel~="icon"]')) return; const l = document.createElement("link"); l.rel = "icon"; l.type = "image/svg+xml"; l.href = "https://yashaswinimathur.github.io/shelf/favicon.svg"; document.head.append(l); })();

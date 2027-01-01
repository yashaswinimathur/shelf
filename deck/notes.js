/* =====================================================================
   notes.js · background notes: a normal scrolling page whose figures
   you can step through (same figure() as the slides).
   ---------------------------------------------------------------------
   <svg class="fig" data-fig="name"></svg>      a stepper appears under it
     data-at="3"          start at step 3 instead of 0
     data-print="steps"   in the PDF, print every step as a small strip
                          (otherwise the PDF shows the last step)
   figure("name", { …, captions: ["…", "…"] })  one line of text per step (optional)
   Keys on a figure (click it first): → / space next, ← back, Home restart.
   <h2> headings fill the contents list automatically.
   ===================================================================== */
(() => {
  const { FIGS, build, stateAt, paint, effects } = window.Fig;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function stepper(svg) {
    const def = FIGS[svg.dataset.fig]; if (!def) return console.warn("notes: no figure called", svg.dataset.fig);
    const n = def.steps.length;
    const box = document.createElement("figure"); box.className = "stepfig"; box.tabIndex = 0;
    svg.replaceWith(box); box.appendChild(svg);
    box.insertAdjacentHTML("beforeend", `<figcaption><span class="cap"></span><span class="ctl">
      <button data-a="restart" title="start again (Home)">↺</button><button data-a="prev" title="back (←)">←</button>
      <span class="k"></span><button data-a="next" title="next (→)">→</button><button data-a="play" title="play all">▶</button></span></figcaption>`);
    svg._G = build(svg, def);
    let k = 0, timer = null;
    const cap = box.querySelector(".cap"), kk = box.querySelector(".k"), play = box.querySelector("[data-a=play]");
    function go(j, animate = true) {
      const forward = j > k; k = Math.max(0, Math.min(n - 1, j));
      const S = stateAt(def, k); paint(svg._G, S, animate);
      if (animate && forward) effects(svg._G, def.steps[k], S);
      kk.textContent = `${k + 1} / ${n}`;
      cap.innerHTML = def.captions?.[k] ?? "";
      if (window.renderMathInElement) renderMathInElement(cap, MATH);
      box.querySelector("[data-a=prev]").disabled = k === 0;
      box.querySelector("[data-a=next]").disabled = k === n - 1;
    }
    const stop = () => { clearInterval(timer); timer = null; play.textContent = "▶"; };
    function toggle() {
      if (timer) return stop();
      if (k === n - 1) go(0, false);
      play.textContent = "❚❚";
      timer = setInterval(() => (k < n - 1 ? go(k + 1) : stop()), reduce ? 2200 : 1700);
    }
    box.addEventListener("click", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (a === "play") return toggle();
      stop();
      if (a === "next") go(k + 1); else if (a === "prev") go(k - 1); else if (a === "restart") go(0, false);
      else if (e.target.closest("svg")) go(k < n - 1 ? k + 1 : 0, k < n - 1);
    });
    box.addEventListener("keydown", (e) => {
      if (["ArrowRight", " "].includes(e.key)) { e.preventDefault(); stop(); go(k + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stop(); go(k - 1); }
      else if (e.key === "Home") { stop(); go(0, false); }
    });
    box._steps = { def, n, go: (j) => go(j, false), at: () => k };
    go(+svg.dataset.at || 0, false);
  }

  /* PDF: the last step of each figure, or a strip of every step with data-print="steps" */
  function beforePrint() {
    document.body.dataset.wasDark = document.body.classList.contains("dark") ? "1" : ""; document.body.classList.remove("dark");
    document.querySelectorAll("figure.stepfig").forEach((box) => {
      const svg = box.querySelector("svg.fig"), { def, n } = box._steps;
      if (box.querySelector(".strip")) return;   // already laid out (beforeprint can fire twice)
      box._was = box._steps.at();
      if (svg.dataset.print !== "steps") { box._steps.go(n - 1); return; }
      const strip = document.createElement("div"); strip.className = "strip";
      for (let j = 0; j < n; j++) {
        const cell = document.createElement("div"); const c = svg.cloneNode(false); cell.appendChild(c);
        const G = build(c, def); paint(G, stateAt(def, j), false);
        cell.insertAdjacentHTML("beforeend", `<div class="cap">${j + 1}. ${def.captions?.[j] ?? ""}</div>`);
        strip.appendChild(cell);
      }
      if (window.renderMathInElement) renderMathInElement(strip, MATH);
      box.appendChild(strip);
    });
  }
  function afterPrint() {
    if (document.body.dataset.wasDark) document.body.classList.add("dark");
    document.querySelectorAll("figure.stepfig").forEach((box) => { box.querySelector(".strip")?.remove(); box._steps.go(box._was ?? 0); }); }

  const MATH = { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false };
  function init() {
    // light / dark: follows the device until you press the button once
    let pref = null; try { pref = localStorage.getItem("notes-dark"); } catch (x) {}
    const dark = pref === null ? matchMedia("(prefers-color-scheme: dark)").matches : pref === "1";
    document.body.classList.toggle("dark", dark);
    document.querySelectorAll("[data-toggle=dark]").forEach((b) => (b.onclick = () => { const on = document.body.classList.toggle("dark"); try { localStorage.setItem("notes-dark", on ? "1" : "0"); } catch (x) {} }));
    // text size: A− / A+ next to the dark button, remembered on this device for every page
    const SIZES = [0.8, 0.9, 1, 1.1, 1.2, 1.32, 1.45, 1.6];
    let si = 2; try { const s = +localStorage.getItem("notes-size"); if (SIZES.includes(s)) si = SIZES.indexOf(s); } catch (x) {}
    const page = document.querySelector(".page");
    const applySize = () => { if (page) page.style.zoom = SIZES[si] === 1 ? "" : SIZES[si]; try { localStorage.setItem("notes-size", SIZES[si]); } catch (x) {} };
    const dk = document.querySelector("[data-toggle=dark]");
    if (dk && page) {
      dk.insertAdjacentHTML("afterend", `<button data-size="-1" title="smaller text">A−</button><button data-size="1" title="larger text">A+</button>`);
      dk.parentNode.querySelectorAll("[data-size]").forEach((b) => (b.onclick = () => { si = Math.max(0, Math.min(SIZES.length - 1, si + +b.dataset.size)); applySize(); }));
    }
    applySize();
    // contents from the h2 headings
    const toc = document.getElementById("toc");
    if (toc) {
      const hs = [...document.querySelectorAll("article h2")];
      hs.forEach((h, i) => { if (!h.id) h.id = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "s" + i; });
      toc.innerHTML = hs.map((h) => `<a href="#${h.id}">${h.innerHTML.replace(/<a [^>]*>|<\/a>/g, "")}</a>`).join("");
      if (window.renderMathInElement) renderMathInElement(toc, MATH);
    }
    if (window.renderMathInElement) renderMathInElement(document.querySelector("article") || document.body, MATH);
    document.querySelectorAll("svg.fig").forEach(stepper);
    addEventListener("beforeprint", beforePrint); addEventListener("afterprint", afterPrint);
    window.notes = { print: () => window.print(), beforePrint, afterPrint };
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
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href) || a.closest("nav.pages, .pager, [data-same-tab], a.rl, a.pl")) return;   // a.rl, a.pl: result and paper links between the tabs of a guide
    a.target = "_blank";
    if (new URL(a.href, location.href).origin !== location.origin) a.rel = "noopener";
  }, true);
})();

/* pop-ups (.tip > .pop) stay on screen: when one opens near an edge, slide it sideways */
(() => {
  if (window.__popFit) return; window.__popFit = true;
  const fit = (e) => {
    const tip = e.target.closest && e.target.closest(".tip"); if (!tip) return;
    const pop = tip.querySelector(":scope > .pop"); if (!pop) return;
    pop.style.transform = "";
    requestAnimationFrame(() => {
      const r = pop.getBoundingClientRect(), pad = 8, w = document.documentElement.clientWidth;
      const dx = r.left < pad ? pad - r.left : r.right > w - pad ? w - pad - r.right : 0;
      if (dx) pop.style.transform = `translateX(calc(-50% + ${Math.round(dx)}px))`;
    });
  };
  document.addEventListener("focusin", fit);
  document.addEventListener("mouseover", fit);
})();

/* back to the hub (Obvious in Hindsight): a link at the start of the header line (not on the hub itself, whose byline has data-home) */
(() => {
  if (window.__shelfHome) return; window.__shelfHome = true;
  const add = () => {
    const b = document.querySelector("header .byline, .byline");
    if (!b || b.hasAttribute("data-home") || b.querySelector(".shelf-home")) return;
    b.insertAdjacentHTML("afterbegin", '<a class="shelf-home" href="https://yashaswinimathur.github.io/shelf/" data-same-tab title="all talks, notes and papers">← Obvious in Hindsight</a><span>·</span>');
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", add) : add();
})();

/* the Shelf icon in the browser tab, unless the page has its own */
(() => { if (document.querySelector('link[rel~="icon"]')) return; const l = document.createElement("link"); l.rel = "icon"; l.type = "image/svg+xml"; l.href = "https://yashaswinimathur.github.io/shelf/favicon.svg"; document.head.append(l); })();

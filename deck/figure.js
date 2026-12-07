/* =====================================================================
   figure.js · the drawing engine shared by slides (deck.js) and notes (notes.js)
   ---------------------------------------------------------------------
   figure("name", { viewBox, shapes, steps }) defines a figure;
   <svg class="fig" data-fig="name"></svg> is where it is drawn.
   Shapes: block rect circle line arrow poly text hand knapsack meter counter graph
   Add your own shape kind to SHAPES below: a function (o, g) that draws into g.
   ===================================================================== */
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const FIGS = {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------
     Shapes. Each returns an SVG group; (x, y) is where its anchor sits.
     Every shape can then be moved, faded, recoloured… by the steps.
     --------------------------------------------------------------- */
  const el = (tag, a = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] !== undefined) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const COLORS = { green: "var(--c-green)", blue: "var(--c-blue)", orange: "var(--c-orange)", yellow: "var(--c-yellow)", pink: "var(--c-pink)", purple: "var(--c-purple)", red: "var(--c-red)", ink: "var(--ink)", paper: "var(--paper)", none: "none" };
  const col = (c) => COLORS[c] || c || "var(--paper)";
  const SHAPES = {
    // a rounded block standing on its bottom-left corner: an item to pack
    block(o, g) { el("rect", { x: 2, y: -o.h, width: o.w - 4, height: o.h, rx: 10, class: "fill", fill: col(o.color), stroke: "var(--line)", "stroke-width": 3 }, g); if (o.label) el("text", { x: o.w / 2, y: -o.h / 2 + 7, "text-anchor": "middle", class: "f-label txt" }, g).textContent = o.label; if (o.tag) el("text", { x: o.w / 2, y: -o.h - 12, "text-anchor": "middle", class: "f-tag tag" }, g).textContent = o.tag; },
    rect(o, g) { el("rect", { x: 0, y: 0, width: o.w, height: o.h, rx: o.r ?? 8, class: "fill", fill: col(o.color), stroke: "var(--line)", "stroke-width": o.stroke ?? 3 }, g); if (o.label) el("text", { x: o.w / 2, y: o.h / 2 + 7, "text-anchor": "middle", class: "f-label txt" }, g).textContent = o.label; },
    circle(o, g) { el("circle", { r: o.r ?? 12, class: "fill", fill: col(o.color), stroke: "var(--line)", "stroke-width": o.stroke ?? 3 }, g); if (o.label) el("text", { y: 7, "text-anchor": "middle", class: "f-label txt" }, g).textContent = o.label; },
    line(o, g) { el("path", { d: `M0 0 L${o.to[0]} ${o.to[1]}`, stroke: col(o.color || "ink"), "stroke-width": o.width ?? 3, "stroke-linecap": "round", "stroke-dasharray": o.dash ? "2 10" : undefined, class: "stroke", style: "transition: stroke .5s, stroke-width .5s" }, g); if (o.dots) { el("circle", { r: 5, fill: col(o.color || "ink") }, g); el("circle", { cx: o.to[0], cy: o.to[1], r: 5, fill: col(o.color || "ink") }, g); } },
    // an arrow from "at" to at + to; bend: 0 is straight, try ±0.3 for a gentle curve; both: heads at both ends
    arrow(o, g) {
      const [dx, dy] = o.to, k = o.bend || 0, cx = dx / 2 - dy * k, cy = dy / 2 + dx * k;
      el("path", { d: `M0 0 Q${cx} ${cy} ${dx} ${dy}`, fill: "none", stroke: col(o.color || "ink"), "stroke-width": o.width ?? 3, "stroke-linecap": "round", "stroke-dasharray": o.dash ? "2 10" : undefined, class: "stroke", style: "transition: stroke .5s, stroke-width .5s" }, g);
      const head = (x, y, fx, fy) => { const a = Math.atan2(y - fy, x - fx), L = 16, sp = 0.45; el("path", { d: `M${x} ${y} L${x - L * Math.cos(a - sp)} ${y - L * Math.sin(a - sp)} L${x - L * Math.cos(a + sp)} ${y - L * Math.sin(a + sp)} Z`, fill: col(o.color || "ink"), class: "head" }, g); };
      head(dx, dy, cx, cy); if (o.both) head(0, 0, cx, cy);
      if (o.label) el("text", { x: cx / 2 + dx / 4 + (o.labelAt?.[0] ?? 10), y: cy / 2 + dy / 4 + (o.labelAt?.[1] ?? -10), class: "f-hand txt", fill: col(o.labelColor || o.color || "ink") }, g).textContent = o.label;
    },
    poly(o, g) { el("path", { d: "M" + o.points.map((p) => p.join(" ")).join(" L") + (o.open ? "" : " Z"), class: "fill", fill: col(o.color || "none"), stroke: "var(--line)", "stroke-width": o.stroke ?? 3, "stroke-linejoin": "round" }, g); },
    text(o, g) { el("text", { class: "f-text txt " + (o.big ? "big" : ""), "text-anchor": o.align || "start" }, g).textContent = o.text; },
    hand(o, g) { el("text", { class: "f-hand txt", fill: col(o.color || "red"), "text-anchor": o.align || "start" }, g).textContent = o.text; },
    // an open knapsack with a ruler underneath; (x, y) is its top-left
    knapsack(o, g) {
      const u = o.w / o.capacity;
      el("path", { d: `M-14 -20 L0 ${o.h} L${o.w} ${o.h} L${o.w + 14} -20`, fill: "var(--tint)", stroke: "var(--line)", "stroke-width": 4, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
      for (let i = 0; i <= o.capacity; i++) { el("path", { d: `M${i * u} ${o.h + 8} v${i % 5 ? 8 : 14}`, stroke: "var(--line)", "stroke-width": 2 }, g); if (i % 5 === 0) el("text", { x: i * u, y: o.h + 44, "text-anchor": "middle", class: "f-label" }, g).textContent = i; }
      el("text", { x: o.w + 30, y: o.h + 2, class: "f-label" }, g).textContent = o.label ?? `B = ${o.capacity}`;
    },
    // a bar that fills up to value/max, with "value / max" written beside it
    meter(o, g) { el("text", { x: -14, y: 18, "text-anchor": "end", class: "f-label" }, g).textContent = o.label || ""; el("rect", { width: o.w ?? 300, height: 22, rx: 6, fill: "none", stroke: "var(--line)", "stroke-width": 2 }, g); el("rect", { width: 0, height: 22, rx: 6, fill: col(o.color || "yellow"), class: "bar" }, g); el("text", { x: (o.w ?? 300) + 20, y: 20, class: "f-count val" }, g); },
    // a number that counts up or down
    counter(o, g) { el("text", { x: -14, y: 18, "text-anchor": "end", class: "f-label" }, g).textContent = o.label || ""; el("text", { y: 20, class: "f-count val" }, g); },
    // a graph: nodes {id: [x, y]} and edges [[u, v], …]
    graph(o, g) { for (const [u, v] of o.edges) el("path", { d: `M${o.nodes[u][0]} ${o.nodes[u][1]} L${o.nodes[v][0]} ${o.nodes[v][1]}`, stroke: "var(--line)", "stroke-width": 3 }, g); for (const k in o.nodes) el("circle", { cx: o.nodes[k][0], cy: o.nodes[k][1], r: o.r ?? 13, fill: col(o.color || "paper"), stroke: "var(--line)", "stroke-width": 3 }, g); },
  };

  /* ---------------------------------------------------------------
     figure("name", { shapes: { id: { kind, at:[x,y], …options } }, steps: [ {…}, {…} ] })
     Each step only lists what CHANGES. For any shape you can write:
       at: [x, y]     move there            rot: 15      turn (degrees)
       scale: 1.2     grow / shrink         show / hide: true
       dim: true      grey it out            color: "blue"  recolour
       text: "…"      change its words       value: 7       (meter, counter)
     and effects that play once when you arrive at the step going forwards:
       bounce: [x, y] jump towards a point and come back      shake: true
       pulse: true    a quick grow and back                   flash: true (appear, then fade)
     The special key "_" holds shapes to show or hide in one go: _: { show: ["a","b"], hide: ["c"] }
     --------------------------------------------------------------- */
  window.figure = (name, def) => { FIGS[name] = def; };

  function buildFig(svg, def) {
    svg.innerHTML = ""; svg.setAttribute("viewBox", def.viewBox || "0 0 760 700");
    const G = {};
    for (const id in def.shapes) {
      const o = def.shapes[id], g = el("g", { class: "shape", "data-id": id }, svg);
      (SHAPES[o.kind] || SHAPES.text)(o, g);
      G[id] = { g, o, max: o.max ?? 10 };
    }
    return G;
  }
  // the full state at step k: start from each shape's own options, then apply steps 0…k in order
  function stateAt(def, k) {
    const S = {};
    for (const id in def.shapes) { const o = def.shapes[id]; S[id] = { at: o.at || [0, 0], rot: o.rot || 0, scale: o.scale || 1, show: !o.hidden, dim: false, color: o.color, text: o.text ?? o.label, value: o.value ?? 0, tag: !o.tagHidden, width: o.width }; }
    for (let i = 0; i <= k && i < def.steps.length; i++) {
      const st = def.steps[i] || {};
      for (const id in st) {
        if (id === "_") { for (const s of st._.show || []) S[s].show = true; for (const s of st._.hide || []) S[s].show = false; continue; }
        const c = st[id], s = S[id]; if (!s) { console.warn(`figure: no shape called "${id}"`); continue; }
        if (c === "show") { s.show = true; continue; } if (c === "hide") { s.show = false; continue; } if (typeof c === "number") { s.value = c; continue; } if (typeof c === "string") { s.text = c; continue; }
        if (c.at) s.at = c.at; if (c.rot !== undefined) s.rot = c.rot; if (c.scale !== undefined) s.scale = c.scale;
        if (c.show) s.show = true; if (c.hide) s.show = false; if (c.dim !== undefined) s.dim = c.dim; if (c.color) s.color = c.color; if (c.text !== undefined) s.text = c.text; if (c.value !== undefined) s.value = c.value; if (c.tag !== undefined) s.tag = c.tag; if (c.width !== undefined) s.width = c.width;
      }
    }
    return S;
  }
  function paint(G, S, animate) {
    for (const id in G) {
      const { g, o, max } = G[id], s = S[id];
      g.style.transition = animate && !reduce ? "" : "none";
      g.style.transform = `translate(${s.at[0]}px, ${s.at[1]}px) rotate(${s.rot}deg) scale(${s.scale})`;
      g.style.opacity = s.show ? (s.dim ? 0.3 : 1) : 0;
      const f = g.querySelector(".fill"); if (f && s.color) f.setAttribute("fill", col(s.color));
      if (o.kind === "line" || o.kind === "arrow") { const ln = g.querySelector(".stroke"); if (s.color) ln.setAttribute("stroke", col(s.color)); if (s.width) ln.setAttribute("stroke-width", s.width); g.querySelectorAll("circle, .head").forEach((c) => s.color && c.setAttribute("fill", col(s.color))); }
      const tg = g.querySelector(".tag"); if (tg) { tg.style.transition = "opacity .5s"; tg.style.opacity = s.tag ? 1 : 0; }
      const t = g.querySelector(".txt"); if (t && s.text !== undefined && o.kind !== "block" && o.kind !== "arrow") t.textContent = s.text;
      if (o.kind === "meter") { g.querySelector(".bar").style.transition = animate && !reduce ? "" : "none"; g.querySelector(".bar").setAttribute("width", ((o.w ?? 300) * Math.min(s.value, max)) / max); count(g.querySelector(".val"), s.value, animate, (v) => `${v} / ${max}`); }
      if (o.kind === "counter") count(g.querySelector(".val"), s.value, animate, (v) => `${v}`);
      if (!animate) g.offsetWidth;
    }
  }
  function count(t, to, animate, fmt) {
    const from = Number(t.dataset.v ?? to); t.dataset.v = to;
    if (!animate || reduce || from === to) { t.textContent = fmt(to); return; }
    const t0 = performance.now(); const tick = (now) => { const k = Math.min(1, (now - t0) / 600); t.textContent = fmt(Math.round(from + (to - from) * k)); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  }
  function effects(G, st, S) {
    if (reduce || !st) return;
    for (const id in st) {
      const c = st[id]; if (!G[id] || typeof c !== "object") continue;
      const g = G[id].g, s = S[id], base = `translate(${s.at[0]}px, ${s.at[1]}px) rotate(${s.rot}deg) scale(${s.scale})`;
      let frames = null;
      if (c.bounce) frames = [{ transform: base }, { transform: `translate(${c.bounce[0]}px, ${c.bounce[1]}px) rotate(${s.rot}deg)`, offset: 0.45 }, { transform: `translate(${c.bounce[0] + 24}px, ${c.bounce[1] - 30}px) rotate(${s.rot + 8}deg)`, offset: 0.6 }, { transform: base }];
      if (c.shake) frames = [{ transform: base }, { transform: base + " translate(-10px,0)" }, { transform: base + " translate(10px,0)" }, { transform: base + " translate(-6px,0)" }, { transform: base }];
      if (c.pulse) frames = [{ transform: base }, { transform: `translate(${s.at[0]}px, ${s.at[1]}px) rotate(${s.rot}deg) scale(${s.scale * 1.15})` }, { transform: base }];
      if (frames) g.animate(frames, { duration: c.bounce ? 900 : 500, easing: "ease-in-out", delay: c.delay || 0 });
      if (c.flash) g.animate([{ opacity: 0, transform: base }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: base + " translate(0,-24px)" }], { duration: 1600, delay: c.delay || 0 });
    }
  }


  window.Fig = { FIGS, SHAPES, build: buildFig, stateAt, paint, effects, col, el };
})();

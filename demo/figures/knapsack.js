/* Used by the slides (index.html) and the notes (notes.html). Edit once, both change. */
{
/* The knapsack figure. Read it top to bottom:
   "shapes" says what exists and where it starts; each line of "steps" is one click
   and lists only what changes on that click. Numbers are positions on a 760 × 700 canvas. */
const U = 46;                     // one unit of size, in pixels; the knapsack holds 10 units
const BOX = [120, 640];           // bottom-left corner inside the knapsack
const slot = (k) => [BOX[0] + k * U, BOX[1]];
figure("knapsack", {
  viewBox: "0 0 760 700",
  // one line per step, shown under the figure in the notes (the slides ignore it)
  captions: [
    "Four items and a knapsack of size 10. Width is size, height is profit.",
    "Read the picture: wider means bigger, taller means more profit.",
    "Greedy idea: sort by profit per unit of size.",
    "Take the densest item first, the small green one.",
    "The big blue item no longer fits.",
    "Orange fits. Profit so far: 6.",
    "Yellow doesn't fit either, so greedy stops at 6.",
    "But the optimum takes only the big item: profit 10.",
    "The fix: return the better of greedy and the single best item.",
  ],
  shapes: {
    shelf:  { kind: "line", at: [0, 175], to: [740, 0], dash: true },
    table:  { kind: "line", at: [0, 345], to: [740, 0], dash: true },
    box:    { kind: "knapsack", at: [120, 470], w: 10 * U, h: 170, capacity: 10 },
    used:   { kind: "meter", at: [240, 380], label: "size used", w: 300, max: 10 },
    profit: { kind: "counter", at: [240, 418], label: "profit" },
    //        width = size × U, height grows with profit
    a: { kind: "block", at: [40, 345],  w: 1 * U,  h: 52,  color: "green",  label: "p=2",          tag: "2/unit",    tagHidden: true },
    b: { kind: "block", at: [180, 345], w: 10 * U, h: 140, color: "blue",   label: "s=10   p=10",  tag: "1/unit",    tagHidden: true },
    c: { kind: "block", at: [60, 175],  w: 6 * U,  h: 74,  color: "orange", label: "s=6   p=4",    tag: "0.67/unit", tagHidden: true },
    d: { kind: "block", at: [400, 175], w: 5 * U,  h: 63,  color: "yellow", label: "s=5   p=3",    tag: "0.6/unit",  tagHidden: true },
    tip:    { kind: "hand", at: [230, -40], text: "width = size,  height = profit", hidden: true },
    nofit:  { kind: "hand", at: [610, 540], text: "doesn't fit!", hidden: true },
  },
  steps: [
    /* 0 */ {},
    /* 1 */ { tip: "show" },
    /* 2 */ { tip: { text: "idea 1: best profit per unit of size first" },
              a: { at: [20, 175], tag: true }, b: { tag: true }, c: { at: [110, 175], tag: true }, d: { at: [420, 175], tag: true } },
    /* 3 */ { tip: "hide", a: { at: slot(0), tag: false }, used: 1, profit: 2 },
    /* 4 */ { b: { bounce: [300, 420], dim: true }, nofit: { flash: true } },
    /* 5 */ { c: { at: slot(1), tag: false }, used: 7, profit: 6 },
    /* 6 */ { d: { bounce: [300, 420], dim: true }, nofit: { flash: true } },
    /* 7 */ { tip: { show: true, text: "greedy gets 6 … OPT takes the big one: 10!" },
              a: { at: [20, 175], dim: true, tag: true }, c: { at: [110, 175], dim: true, tag: true }, d: { dim: true },
              b: { at: slot(0), dim: false, tag: false }, used: 10, profit: 10 },
    /* 8 */ { tip: { text: "so take the better of the two ✓" } },
  ],
});
}

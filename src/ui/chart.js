// Small live line chart: crosshair, tooltip, legend. No dependencies.
import { h } from "../lib/dom.js";

const NS = "http://www.w3.org/2000/svg";
const s = (tag, attrs = {}, text) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
};
const W = 400, H = 110, PAD = { l: 34, r: 8, t: 6, b: 16 };

export function createChart({ title, unit, step, series }) {
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none", role: "img", "aria-label": title });
  const tip = h("div", { class: "zte_tip", hidden: true });
  const key = (c) => h("span", { class: "zte_key", style: `background:var(${c})` });
  const node = h("div", { class: "zte_chart" },
    h("h4", {}, `${title} (${unit})`),
    h("div", { class: "zte_legend" }, series.map((x) => h("span", {}, key(x.color), x.label))),
    svg, tip);
  let data = [];
  let hover = null;

  const x = (i) => PAD.l + (data.length > 1 ? i / (data.length - 1) : 1) * (W - PAD.l - PAD.r);

  function render() {
    svg.replaceChildren();
    const values = data.flatMap((d) => series.map((q) => d[q.key])).filter((v) => v !== null);
    if (!values.length) {
      svg.append(s("text", { x: W / 2, y: H / 2, "text-anchor": "middle" }, "No data yet"));
      tip.hidden = true;
      return;
    }
    const min = Math.floor((Math.min(...values) - 1) / step) * step;
    const max = Math.ceil((Math.max(...values) + 1) / step) * step;
    const y = (v) => PAD.t + ((max - v) / (max - min)) * (H - PAD.t - PAD.b);
    for (const v of [min, (min + max) / 2, max]) {
      svg.append(s("line", { class: "grid", x1: PAD.l, x2: W - PAD.r, y1: y(v), y2: y(v) }),
        s("text", { x: PAD.l - 4, y: y(v) + 3, "text-anchor": "end" }, Math.round(v)));
    }
    const ago = Math.round((data[data.length - 1].time - data[0].time) / 1000);
    svg.append(s("text", { x: PAD.l, y: H - 3 }, ago >= 60 ? `${Math.round(ago / 60)} min ago` : `${ago} s ago`),
      s("text", { x: W - PAD.r, y: H - 3, "text-anchor": "end" }, "now"));
    for (const q of series) {
      let path = "";
      let pen = "M";
      data.forEach((d, i) => {
        if (d[q.key] === null) { pen = "M"; return; } // a gap stays a gap
        path += `${pen}${x(i).toFixed(1)} ${y(d[q.key]).toFixed(1)}`;
        pen = "L";
      });
      svg.append(s("path", { d: path, style: `stroke:var(${q.color})` }));
    }
    const i = hover === null ? data.length - 1 : Math.min(hover, data.length - 1);
    if (hover !== null) svg.append(s("line", { class: "cross", x1: x(i), x2: x(i), y1: PAD.t, y2: H - PAD.b }));
    for (const q of series) {
      if (data[i][q.key] !== null) svg.append(s("circle", { cx: x(i), cy: y(data[i][q.key]), r: 4, style: `fill:var(${q.color})` }));
    }
    tip.hidden = hover === null;
    if (hover !== null) {
      tip.replaceChildren(h("div", {}, new Date(data[i].time).toLocaleTimeString()),
        ...series.map((q) => h("div", {}, key(q.color), h("b", {}, data[i][q.key] === null ? "—" : `${data[i][q.key]} ${unit}`), q.label)));
      const left = (x(i) / W) * 100;
      tip.style.left = left < 50 ? `calc(${left}% + 10px)` : "auto";
      tip.style.right = left < 50 ? "auto" : `calc(${100 - left}% + 10px)`;
    }
  }

  svg.addEventListener("pointermove", (e) => {
    if (!data.length) return;
    const box = svg.getBoundingClientRect();
    const ratio = (((e.clientX - box.left) / box.width) * W - PAD.l) / (W - PAD.l - PAD.r);
    hover = Math.round(Math.min(1, Math.max(0, ratio)) * (data.length - 1));
    render();
  });
  svg.addEventListener("pointerleave", () => { hover = null; render(); });

  return { node, update(rows) { data = rows; render(); } };
}

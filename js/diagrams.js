// Diagram viewer: loads .mmd (Mermaid) and .svg files, draws them, and adds pan, zoom, and hover notes.
// You never edit this file to add a diagram. Add the file to /diagrams and one line to diagrams/index.js.
import { h, $$ } from "./dom.js";

const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
let mermaidPromise = null;
const loadMermaid = () => (mermaidPromise ??= import(MERMAID_URL).then(m => m.default).catch(err => { mermaidPromise = null; throw err; }));

function mermaidConfig(theme) {
  const dark = theme === "dark";
  return {
    startOnLoad: false, securityLevel: "strict", theme: "base",
    flowchart: { curve: "basis", htmlLabels: true },
    themeVariables: {
      background: "transparent",
      primaryColor: dark ? "#151a23" : "#eef2f7", primaryTextColor: dark ? "#e7eaf0" : "#12161c",
      primaryBorderColor: dark ? "#3b475a" : "#c3cbd8", lineColor: dark ? "#7b8798" : "#64748b",
      secondaryColor: dark ? "#10141b" : "#ffffff", tertiaryColor: dark ? "#10141b" : "#ffffff",
      fontFamily: "ui-sans-serif, system-ui, sans-serif", fontSize: "14px",
    },
  };
}

function parseSvg(text) {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  if (doc.querySelector("parsererror")) throw new Error("This SVG file is not valid XML.");
  doc.querySelectorAll("script, foreignObject").forEach(n => n.remove());
  doc.querySelectorAll("*").forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name)) n.removeAttribute(a.name); }));
  return document.importNode(doc.documentElement, true);
}

function naturalSize(svg) {
  const vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
  if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) return { w: vb[2], h: vb[3] };
  const w = parseFloat(svg.getAttribute("width")), hh = parseFloat(svg.getAttribute("height"));
  return { w: w > 0 ? w : 800, h: hh > 0 ? hh : 400 };
}

export function mountDiagrams(root, list, getTheme) {
  const cache = new Map();
  let current = null, token = 0, uid = 0, size = { w: 800, h: 400 };
  const view = { x: 0, y: 0, k: 1 };

  const tabs = h("div", { class: "tabs", role: "tablist", "aria-label": "Diagrams" });
  const inner = h("div", { class: "vp-inner" });
  const viewer = h("div", { class: "viewer", tabindex: "0", role: "img", "aria-label": "Architecture diagram. Drag to pan." }, inner);
  const note = h("div", { class: "dg-note" });
  const caption = h("p", { class: "muted", style: "margin:12px 0 0" });
  const srcPre = h("pre", { class: "code" });
  const srcBox = h("details", { class: "src" }, h("summary", null, "View diagram source file"), srcPre);
  const DEFAULT_NOTE = "Hover or tap a box to see what it does.";

  const apply = () => { inner.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`; };
  function fit() {
    const vw = viewer.clientWidth || 800, vh = viewer.clientHeight || 400;
    view.k = Math.min(1, (vw - 24) / size.w, (vh - 24) / size.h);
    view.x = (vw - size.w * view.k) / 2; view.y = (vh - size.h * view.k) / 2; apply();
  }
  function zoom(factor, cx = viewer.clientWidth / 2, cy = viewer.clientHeight / 2) {
    const k = Math.max(0.2, Math.min(4, view.k * factor)), r = k / view.k;
    view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; view.k = k; apply();
  }
  const tool = (label, title, fn) => h("button", { type: "button", "aria-label": title, title, onclick: fn }, label);
  viewer.append(h("div", { class: "viewer-tools" }, tool("+", "Zoom in", () => zoom(1.25)), tool("−", "Zoom out", () => zoom(0.8)), tool("⟲", "Reset view", fit)));

  // Drag to pan
  let drag = null;
  viewer.addEventListener("pointerdown", e => {
    if (e.target.closest(".viewer-tools")) return;
    drag = { x: e.clientX - view.x, y: e.clientY - view.y }; viewer.classList.add("dragging");
    viewer.setPointerCapture?.(e.pointerId);
  });
  viewer.addEventListener("pointermove", e => { if (drag) { view.x = e.clientX - drag.x; view.y = e.clientY - drag.y; apply(); } });
  const stop = () => { drag = null; viewer.classList.remove("dragging"); };
  viewer.addEventListener("pointerup", stop); viewer.addEventListener("pointercancel", stop);
  viewer.addEventListener("wheel", e => {
    if (!(e.ctrlKey || e.metaKey)) return; // plain scroll keeps scrolling the page
    e.preventDefault(); const r = viewer.getBoundingClientRect();
    zoom(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  window.addEventListener("resize", () => { if (current) fit(); });

  function wireNotes(item, svg) {
    const nodes = item.type === "svg" ? $$("[data-id]", svg) : $$(".node", svg);
    const show = (id, el) => {
      nodes.forEach(n => n.classList.remove("is-active")); el.classList.add("is-active");
      const text = item.notes?.[id];
      note.replaceChildren(h("b", null, id + ": "), text || "No note for this box yet. Add one in diagrams/index.js.");
    };
    nodes.forEach(n => {
      const id = item.type === "svg" ? n.getAttribute("data-id") : (n.id.match(/^flowchart-(.+)-\d+$/) || [])[1];
      if (!id) return;
      n.addEventListener("mouseenter", () => show(id, n));
      n.addEventListener("click", () => show(id, n));
    });
  }

  async function load(item) {
    const my = ++token; current = item;
    note.textContent = DEFAULT_NOTE; caption.textContent = item.caption || "";
    inner.replaceChildren(h("div", { class: "dg-error" }, "Loading…"));
    let text = "";
    try {
      text = cache.get(item.file);
      if (text === undefined) {
        const res = await fetch(item.file);
        if (!res.ok) throw new Error(`could not load ${item.file} (HTTP ${res.status})`);
        text = await res.text(); cache.set(item.file, text);
      }
      srcPre.textContent = text;
      let svg;
      if (item.type === "svg") svg = parseSvg(text);
      else {
        const mermaid = await loadMermaid();
        mermaid.initialize(mermaidConfig(getTheme()));
        const out = await mermaid.render("mmd-" + item.id.replace(/[^\w-]/g, "") + "-" + (++uid), text);
        const tmp = h("div"); tmp.innerHTML = out.svg; svg = tmp.querySelector("svg");
        if (!svg) throw new Error("Mermaid returned no drawing");
      }
      if (my !== token) return;
      size = naturalSize(svg);
      svg.removeAttribute("height"); svg.style.maxWidth = "none"; svg.setAttribute("width", size.w);
      svg.style.width = size.w + "px"; svg.style.height = size.h + "px";
      inner.replaceChildren(svg); fit(); wireNotes(item, svg);
    } catch (err) {
      if (my !== token) return;
      view.x = 0; view.y = 0; view.k = 1; apply();
      inner.replaceChildren(h("div", { class: "dg-error" },
        h("p", null, "Could not draw this diagram: " + err.message),
        text ? h("pre", { class: "code" }, text) : null));
    }
  }

  function select(id) {
    const item = list.find(d => d.id === id) || list[0];
    if (!item) return;
    [...tabs.children].forEach(b => b.setAttribute("aria-selected", String(b.dataset.id === item.id)));
    return load(item);
  }

  list.forEach(item => tabs.append(h("button", { type: "button", role: "tab", "data-id": item.id, "aria-selected": "false", onclick: () => select(item.id) }, item.title)));
  root.replaceChildren(tabs, viewer, note, caption, srcBox);
  if (list.length) select(list[0].id); else root.append(h("p", { class: "muted" }, "No diagrams yet. Add one in diagrams/index.js."));

  return { select, refresh: () => current && load(current), ids: list.map(d => d.id) };
}

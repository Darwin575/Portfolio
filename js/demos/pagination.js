// Demo 2: why search_after exists. A tiny in-browser simulation of Elasticsearch paging.
import { h, sleep } from "../dom.js";

export const MAX_WINDOW = 10000;

// 25,000 fake log documents, sorted by (timestamp, id). Some share a timestamp on purpose.
export function makeDocs(n = 25000, seed = 7) {
  let x = seed;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  let ts = Date.UTC(2026, 0, 1);
  const docs = [];
  for (let i = 1; i <= n; i++) {
    if (rnd() > 0.2) ts += Math.floor(rnd() * 4000) + 500;
    docs.push({ id: i, ts });
  }
  return docs;
}

export function searchFromSize(docs, from, size) {
  if (from + size > MAX_WINDOW) {
    throw new Error(`Result window is too large, from + size must be less than or equal to: [${MAX_WINDOW}] but was [${from + size}].`);
  }
  return docs.slice(from, from + size);
}

// Returns the next page after the given sort values [ts, id] (binary search, like an index would).
export function searchAfter(docs, after, size) {
  let lo = 0, hi = docs.length;
  if (after) {
    while (lo < hi) {
      const mid = (lo + hi) >> 1, d = docs[mid];
      if (d.ts > after[0] || (d.ts === after[0] && d.id > after[1])) hi = mid; else lo = mid + 1;
    }
  }
  return docs.slice(lo, lo + size);
}

// Collect everything page by page, with a safety limit like a real export job should have.
export function planCollect(docs, { pageSize, limit }) {
  const pages = []; let after = null, total = 0, stoppedEarly = false;
  for (;;) {
    let hits = searchAfter(docs, after, pageSize);
    if (!hits.length) break;
    if (total + hits.length >= limit) { hits = hits.slice(0, limit - total); stoppedEarly = total + hits.length < docs.length; }
    pages.push(hits.length); total += hits.length;
    if (stoppedEarly || total >= limit) break;
    const last = hits[hits.length - 1]; after = [last.ts, last.id];
  }
  return { pages, total, stoppedEarly };
}

export function mount(root) {
  const docs = makeDocs();
  let running = false;

  const fromIn = h("input", { id: "pg-from", type: "number", value: "9900", min: "0" });
  const sizeIn = h("input", { id: "pg-size", type: "number", value: "200", min: "1" });
  const pageSel = h("select", { id: "pg-page" }, [100, 250, 500, 1000].map(n => h("option", { value: n, selected: n === 500 }, n)));
  const limitIn = h("input", { id: "pg-limit", type: "number", value: "25000", min: "100" });
  const result = h("div", { class: "result", "aria-live": "polite" }, "Try the first button, then the second.");
  const bar = h("i"); const barWrap = h("div", { class: "bar" }, bar);
  const log = h("div", { class: "log" }, "log output appears here");
  const field = (label, control) => h("div", { class: "field" }, h("label", { for: control.id }, label), control);

  const fromSizeBtn = h("button", { class: "btn", type: "button", onclick: () => {
    try {
      const hits = searchFromSize(docs, Number(fromIn.value), Number(sizeIn.value));
      result.className = "result ok"; result.textContent = `from=${fromIn.value}, size=${sizeIn.value}: got ${hits.length} documents.`;
    } catch (e) { result.className = "result bad"; result.textContent = e.message; }
  } }, "Run from + size");

  const afterBtn = h("button", { class: "btn primary", type: "button", onclick: async () => {
    if (running) return; running = true; log.textContent = ""; bar.style.width = "0";
    const plan = planCollect(docs, { pageSize: Number(pageSel.value), limit: Number(limitIn.value) });
    let sum = 0;
    for (let i = 0; i < plan.pages.length; i++) {
      sum += plan.pages[i];
      log.append(h("div", null, `page ${i + 1}: +${plan.pages[i]} docs (total ${sum.toLocaleString()})`));
      log.scrollTop = log.scrollHeight;
      bar.style.width = Math.min(100, (sum / docs.length) * 100) + "%";
      await sleep(plan.pages.length > 60 ? 8 : 25);
    }
    const msg = `Retrieved ${plan.total.toLocaleString()} of ${docs.length.toLocaleString()} documents in ${plan.pages.length} pages.`;
    result.className = "result " + (plan.stoppedEarly ? "bad" : "ok");
    result.textContent = plan.stoppedEarly ? msg + " Stopped early at the safety limit." : msg;
    running = false;
  } }, "Run search_after");

  root.append(h("div", { class: "demo-grid" },
    h("div", null, h("h3", null, "1. from + size"),
      h("p", { class: "muted" }, "Classic paging. Elasticsearch refuses to go past 10,000 results this way."),
      field("from", fromIn), field("size", sizeIn), fromSizeBtn),
    h("div", null, h("h3", null, "2. search_after"),
      h("p", { class: "muted" }, "Each page asks for “documents after the last one I saw”, so there is no 10,000 limit."),
      field("page size", pageSel), field("safety limit (stop after this many)", limitIn), afterBtn, barWrap)),
    result, h("div", { class: "field", style: "margin-top:12px" }, h("label", null, "log"), log),
    h("p", { class: "note" }, "Simulation: 25,000 generated documents in memory, sorted by timestamp then id. No server is involved."));
}

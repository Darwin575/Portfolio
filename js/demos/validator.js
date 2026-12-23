// Demo 3: check scraped or AI-generated records against a schema, Pydantic style.
import { h } from "../dom.js";

const BOOL_TRUE = ["true", "1", "yes", "y", "on", "t"], BOOL_FALSE = ["false", "0", "no", "n", "off", "f"];

// Returns { ok, errors: [{loc, msg}], value } for one record.
export function validateRecord(rec, schema, { lax = true } = {}) {
  const errors = [], value = {};
  for (const [name, rule] of Object.entries(schema)) {
    let v = rec?.[name];
    if (v === undefined || v === null) {
      if (rule.required) errors.push({ loc: name, msg: "Field required" });
      else if (rule.default !== undefined) value[name] = rule.default;
      continue;
    }
    const t = rule.type || "string";
    const bad = msg => errors.push({ loc: name, msg });
    if (t === "string" || t === "url") {
      if (typeof v !== "string") { bad("Input should be a valid string"); continue; }
      if (t === "url" && !/^https?:\/\/[^\s/]+\.[^\s/]+/.test(v)) { bad("Input should be a valid URL"); continue; }
      if (rule.minLength && v.length < rule.minLength) { bad(`String should have at least ${rule.minLength} characters`); continue; }
    } else if (t === "integer" || t === "number") {
      if (typeof v === "string" && lax && /^\s*-?\d+(\.\d+)?\s*$/.test(v)) v = Number(v);
      if (typeof v !== "number" || Number.isNaN(v)) { bad(t === "integer" ? "Input should be a valid integer" : "Input should be a valid number, unable to parse string as a number"); continue; }
      if (t === "integer" && !Number.isInteger(v)) { bad("Input should be a valid integer, got a number with a fractional part"); continue; }
      if (rule.min !== undefined && v < rule.min) { bad(`Input should be greater than or equal to ${rule.min}`); continue; }
      if (rule.max !== undefined && v > rule.max) { bad(`Input should be less than or equal to ${rule.max}`); continue; }
    } else if (t === "boolean") {
      if (typeof v === "string" && lax) {
        const s = v.trim().toLowerCase();
        if (BOOL_TRUE.includes(s)) v = true; else if (BOOL_FALSE.includes(s)) v = false;
      }
      if (typeof v !== "boolean") { bad("Input should be a valid boolean, unable to interpret input"); continue; }
    }
    if (rule.enum && !rule.enum.includes(v)) { bad(`Input should be one of: ${rule.enum.join(", ")}`); continue; }
    value[name] = v;
  }
  return { ok: errors.length === 0, errors, value };
}

export function validateAll(records, schema, opts) {
  return records.map(r => validateRecord(r, schema, opts));
}

const DEFAULT_SCHEMA = {
  name: { type: "string", required: true, minLength: 2 },
  price: { type: "number", required: true, min: 0 },
  url: { type: "url", required: true },
  in_stock: { type: "boolean", default: false },
  category: { type: "string", enum: ["tools", "electrical", "safety"] },
};
const DEFAULT_RECORDS = [
  { name: "Safety helmet", price: "349.50", url: "https://example.com/p/1", in_stock: "yes", category: "safety" },
  { name: "Cordless drill", price: "₱2,499", url: "https://example.com/p/2", in_stock: true, category: "tools" },
  { name: "X", price: 120, url: "example.com/p/3", category: "tools" },
  { price: 99, url: "https://example.com/p/4" },
  { name: "Extension cord", price: -5, url: "https://example.com/p/5", in_stock: "maybe", category: "misc" },
];

export function mount(root) {
  const schemaIn = h("textarea", { id: "va-schema", spellcheck: "false" });
  const recsIn = h("textarea", { id: "va-recs", spellcheck: "false" });
  schemaIn.value = JSON.stringify(DEFAULT_SCHEMA, null, 2);
  recsIn.value = JSON.stringify(DEFAULT_RECORDS, null, 2);
  const lax = h("input", { type: "checkbox", id: "va-lax", checked: true });
  const summary = h("div", { class: "result", "aria-live": "polite" });
  const list = h("div"); const clean = h("pre", { class: "code" });
  const field = (label, control) => h("div", { class: "field" }, h("label", { for: control.id }, label), control);

  function run() {
    let schema, records;
    try { schema = JSON.parse(schemaIn.value); records = JSON.parse(recsIn.value); if (!Array.isArray(records)) throw new Error("records must be a JSON array"); }
    catch (e) { summary.className = "result bad"; summary.textContent = "Invalid JSON: " + e.message; list.replaceChildren(); clean.textContent = ""; return; }
    const results = validateAll(records, schema, { lax: lax.checked });
    const good = results.filter(r => r.ok);
    summary.className = "result " + (good.length === results.length ? "ok" : "bad");
    summary.textContent = `${good.length} valid, ${results.length - good.length} rejected`;
    list.replaceChildren(...results.map((r, i) => h("div", { class: "rec " + (r.ok ? "ok" : "bad") },
      h("div", null, `record ${i + 1}: ${r.ok ? "valid" : "rejected"}`),
      r.ok ? null : h("ul", null, r.errors.map(e => h("li", null, `${e.loc}: ${e.msg}`))))));
    clean.textContent = JSON.stringify(good.map(r => r.value), null, 2);
  }
  let timer; const later = () => { clearTimeout(timer); timer = setTimeout(run, 250); };
  schemaIn.addEventListener("input", later); recsIn.addEventListener("input", later); lax.addEventListener("change", run);

  root.append(h("div", { class: "demo-grid" },
    h("div", null, field("schema (type, required, min, max, minLength, enum, default)", schemaIn)),
    h("div", null, field("records (like messy scraper output)", recsIn))),
    h("div", { class: "row" }, h("label", null, lax, " lax mode (coerce “349.50” to 349.5 and “yes” to true, like Pydantic's default)")),
    summary, h("div", { class: "demo-list-spaced" }, list),
    h("div", { class: "field" }, h("label", null, "clean output (valid records only)"), clean),
    h("p", { class: "note" }, "Edit either box. This mirrors how my scraper checks LLM output before saving it. It is a small JavaScript validator in the style of Pydantic, not Pydantic itself."));
  run();
}

// Demo 1: HMAC-signed requests (service-to-service authentication).
// Real Web Crypto, nothing faked. Pure functions are exported so they can be tested.
import { h } from "../dom.js";

const enc = new TextEncoder();
const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");

export const canonical = ({ ts, method, path, body }) => `${ts}\n${method.toUpperCase()}\n${path}\n${body}`;

export async function sign(secret, message) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

// Compare without stopping at the first different character.
export function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verify({ secret, ts, method, path, body, signature, now, windowSec = 300 }) {
  const age = Math.abs(now - ts);
  if (age > windowSec) return { ok: false, reason: `Rejected: the timestamp is ${age}s away from the server clock (limit ${windowSec}s). This is how replayed requests are stopped.` };
  const expected = await sign(secret, canonical({ ts, method, path, body }));
  return safeEqual(expected, signature)
    ? { ok: true, reason: "Accepted: the signature matches, so the request was not changed and the sender knows the secret." }
    : { ok: false, reason: "Rejected: the signature does not match. The body or path was changed, or the secret is different." };
}

export function mount(root) {
  if (!globalThis.crypto?.subtle) {
    root.append(h("p", { class: "result bad" }, "This demo needs a secure page (https or localhost) for the Web Crypto API."));
    return;
  }
  let sent = null; // what the sender produced

  const secret = h("input", { id: "hm-secret", value: "demo-shared-secret", autocomplete: "off" });
  const method = h("select", { id: "hm-method" }, ["POST", "PUT", "GET"].map(m => h("option", { value: m }, m)));
  const path = h("input", { id: "hm-path", value: "/v1/sync/records" });
  const body = h("textarea", { id: "hm-body", spellcheck: "false" });
  body.value = '{"record_id": 42, "status": "closed"}';
  const headers = h("pre", { class: "code" }, "Press “Sign request”.");

  const rBody = h("textarea", { id: "hm-rbody", spellcheck: "false" });
  const rSecret = h("input", { id: "hm-rsecret", value: "demo-shared-secret", autocomplete: "off" });
  const delay = h("input", { id: "hm-delay", type: "range", min: "0", max: "900", value: "0" });
  const delayLabel = h("span", { class: "muted" }, "0 s");
  const result = h("div", { class: "result", "aria-live": "polite" }, "Sign a request first, then verify it here.");
  delay.addEventListener("input", () => { delayLabel.textContent = delay.value + " s"; });

  const signBtn = h("button", { class: "btn primary", type: "button", onclick: async () => {
    const ts = Math.floor(Date.now() / 1000);
    const signature = await sign(secret.value, canonical({ ts, method: method.value, path: path.value, body: body.value }));
    sent = { ts, method: method.value, path: path.value, signature };
    headers.textContent = `${method.value} ${path.value}\nX-Timestamp: ${ts}\nX-Signature: ${signature}`;
    rBody.value = body.value; rSecret.value = secret.value;
    result.className = "result"; result.textContent = "Signed. Now change something on the receiver side, or just verify.";
  } }, "Sign request");

  const verifyBtn = h("button", { class: "btn", type: "button", onclick: async () => {
    if (!sent) { result.className = "result bad"; result.textContent = "Sign a request first."; return; }
    const r = await verify({ secret: rSecret.value, ts: sent.ts, method: sent.method, path: sent.path, body: rBody.value,
      signature: sent.signature, now: sent.ts + Number(delay.value) });
    result.className = "result " + (r.ok ? "ok" : "bad"); result.textContent = r.reason;
  } }, "Verify on receiver");

  const field = (label, control) => h("div", { class: "field" }, h("label", { for: control.id }, label), control);
  root.append(h("div", { class: "demo-grid" },
    h("div", null, h("h3", null, "Sender"), field("shared secret", secret), field("method", method), field("path", path), field("body", body), signBtn,
      h("div", { class: "field", style: "margin-top:12px" }, h("label", null, "headers sent"), headers)),
    h("div", null, h("h3", null, "Receiver"), field("body it received (edit it to tamper)", rBody), field("receiver's secret", rSecret),
      h("div", { class: "field" }, h("label", { for: "hm-delay" }, "request arrives later by"), h("div", { class: "row" }, delay, delayLabel)), verifyBtn, result)),
    h("p", { class: "note" }, "Signature = HMAC-SHA256(secret, timestamp + method + path + body). Computed in your browser with the Web Crypto API."));
}

import { profile, skills, projects, experience } from "./content.js";
import { demos } from "./demos/index.js";
import { diagrams } from "../diagrams/index.js";
import { mountDiagrams } from "./diagrams.js";
import { createPalette } from "./palette.js";
import { h, $, $$, sleep } from "./dom.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
const getTheme = () => document.documentElement.dataset.theme || "dark";

// ---------- small helpers ----------
let toastTimer;
function toast(message) {
  const el = $("#toast"); el.textContent = message; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 1800);
}
function go(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}
async function copyEmail() {
  try { await navigator.clipboard.writeText(profile.email); toast("Email copied"); }
  catch { toast(profile.email); }
}

// ---------- hero ----------
function renderHero() {
  $("#heroEyebrow").textContent = profile.eyebrow + " ";
  $("#heroName").textContent = profile.name;
  $("#heroTagline").textContent = profile.tagline;
  const cta = $("#heroCta");
  cta.append(
    h("a", { class: "btn primary", href: "#demos" }, "Try the live demos"),
    h("a", { class: "btn", href: `https://github.com/${profile.github}`, target: "_blank", rel: "noopener" }, "GitHub"),
    profile.resume ? h("a", { class: "btn", href: profile.resume, target: "_blank", rel: "noopener" }, "Open resume") : null,
  );
  document.title = `${profile.name} | ${profile.role}`;
}

async function typeTerminal() {
  const term = $("#term");
  const prompt = () => h("span", { class: "prompt" }, "$ ");
  for (const [cmd, out] of profile.terminal) {
    const text = h("span");
    term.append(h("div", null, prompt(), text));
    if (reduce) text.textContent = cmd;
    else for (const ch of cmd) { text.textContent += ch; await sleep(35); }
    term.append(h("div", { class: "out" }, out));
    if (!reduce) await sleep(220);
  }
  term.append(h("div", null, prompt(), h("span", { class: "caret" })));
}

// ---------- content sections ----------
function renderSkills() {
  $("#skills").append(...skills.map(g => h("div", { class: "skill-row" },
    h("h3", null, g.group), h("div", { class: "chips" }, g.items.map(i => h("span", { class: "chip" }, i))))));
}

function renderProjects() {
  $("#projectGrid").append(...projects.map(p => h("article", { class: "card" },
    h("div", { class: "card-top" }, h("h3", null, p.title), h("span", { class: "tag" }, p.tag)),
    h("p", null, p.desc),
    h("div", { class: "chips" }, p.stack.map(s => h("span", { class: "chip" }, s))),
    h("div", { class: "links-row" }, p.links.map(l => h("a", { href: l.url, target: "_blank", rel: "noopener" }, l.label + " ↗"))))));
}

function renderTimeline() {
  $("#timeline").append(...experience.map(e => h("div", { class: "tl-item" },
    h("h3", null, e.title + " · ", e.orgUrl ? h("a", { href: e.orgUrl, target: "_blank", rel: "noopener" }, e.org) : e.org),
    e.meta ? h("div", { class: "tl-meta" }, e.meta) : null,
    h("ul", null, e.bullets.map(b => h("li", null, b))))));
}

function renderContact() {
  $("#contactBox").append(
    h("p", null, "Open to full stack, backend, data, and AI automation roles. The fastest way to reach me is email."),
    h("div", { class: "cta" },
      h("a", { class: "btn primary", href: `mailto:${profile.email}` }, "Email me"),
      h("button", { class: "btn", type: "button", onclick: copyEmail }, "Copy email"),
      h("a", { class: "btn", href: `https://github.com/${profile.github}`, target: "_blank", rel: "noopener" }, "GitHub")));
}

async function loadRepos() {
  const box = $("#repos");
  box.append(h("p", { class: "muted" }, "Loading from the GitHub API…"));
  try {
    const res = await fetch(`https://api.github.com/users/${profile.github}/repos?sort=updated&per_page=12`);
    if (!res.ok) throw new Error(res.status === 403 ? "GitHub rate limit reached, try again later" : "HTTP " + res.status);
    const repos = (await res.json()).filter(r => !r.fork).slice(0, 6);
    if (!repos.length) throw new Error("no public repositories found");
    box.replaceChildren(...repos.map(r => h("a", { class: "card", href: r.html_url, target: "_blank", rel: "noopener", style: "color:inherit;text-decoration:none" },
      h("div", { class: "card-top" }, h("h3", null, r.name), r.language ? h("span", { class: "tag" }, r.language) : null),
      h("p", null, r.description || "No description yet."),
      h("div", { class: "muted", style: "font:12px var(--mono)" }, `★ ${r.stargazers_count}  ·  updated ${new Date(r.pushed_at).toLocaleDateString()}`))));
  } catch (err) {
    box.replaceChildren(h("p", { class: "muted" }, `Could not load live repositories (${err.message}). `,
      h("a", { href: `https://github.com/${profile.github}`, target: "_blank", rel: "noopener" }, "Open GitHub instead ↗")));
  }
}

// ---------- demos (lazy: each demo mounts the first time its tab opens) ----------
function mountDemos() {
  const tabs = $("#demoTabs"), body = $("#demoBody"), panels = {};
  function select(id) {
    const d = demos.find(x => x.id === id) || demos[0];
    $$("button", tabs).forEach(b => b.setAttribute("aria-selected", String(b.dataset.id === d.id)));
    if (!panels[d.id]) {
      const panel = h("div", { role: "tabpanel" }, h("p", { class: "demo-blurb" }, d.blurb));
      panels[d.id] = panel;
      try { d.mount(panel); } catch (err) { panel.append(h("p", { class: "result bad" }, "This demo failed to start: " + err.message)); }
    }
    body.replaceChildren(panels[d.id]);
  }
  demos.forEach(d => tabs.append(h("button", { type: "button", role: "tab", "data-id": d.id, "aria-selected": "false", onclick: () => select(d.id) }, d.title)));
  select(demos[0].id);
  return { select };
}

// ---------- polish: reveal, active nav, card glow ----------
function setupMotion() {
  $$("section:not(.hero), .card, .tl-item").forEach(el => el.classList.add("reveal"));
  if (!("IntersectionObserver" in window)) { $$(".reveal").forEach(el => el.classList.add("in")); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
  $$(".reveal").forEach(el => io.observe(el));
  const links = $$(".links a"), map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting && map.has(e.target.id)) { links.forEach(a => a.classList.remove("active")); map.get(e.target.id).classList.add("active"); }
  }), { rootMargin: "-45% 0px -50% 0px" });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
}

// ---------- tab auto-scroll (marquee) with bidirectional manual override ----------
// ---------- tab auto-scroll (marquee) with bidirectional manual override ----------
function setupTabScroller(tabs) {
  if (!tabs) return;

  // Speed in px per second. Lower = slower drift.
  const SPEED = 28;
  // ms of idle after manual interaction before auto-scroll resumes.
  const RESUME_DELAY = 1200;

  // Build a seamless loop with 3 copies so we can scroll in both
  // directions and wrap without ever hitting the 0 or max edge.
  const buttons = [...tabs.querySelectorAll(":scope > button")];
  if (!buttons.length) return;

  const track = document.createElement("div");
  track.className = "tabs-track";

  const groups = [0, 1, 2].map((i) => {
    const g = document.createElement("div");
    g.className = "tabs-group";
    if (i !== 1) g.setAttribute("aria-hidden", "true");
    buttons.forEach((btn) => {
      const clone = btn.cloneNode(true);
      clone.tabIndex = -1;
      clone.addEventListener("click", () => btn.click());
      g.append(clone);
    });
    return g;
  });
  track.append(...groups);
  tabs.replaceChildren(track);

  // Use the middle group as the "real" one.
  const groupMiddle = groups[1];

  // ---- auto-scroll state ----
  let dir = 1;                 // +1 = right, -1 = left
  let paused = false;
  let rafId = 0;
  let last = performance.now();

  const autoAllowed = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  function groupWidth() {
    return groupMiddle.getBoundingClientRect().width;
  }

  // Center the viewport on the middle group once layout is ready.
  function centerOnMiddle() {
    const gw = groupWidth();
    if (gw > 0) {
      // Put the middle group's start at scrollLeft = gw.
      tabs.scrollLeft = gw;
    }
  }

  // Wait a frame so widths are measurable, then center.
  requestAnimationFrame(() => {
    centerOnMiddle();
    lastScrollLeft = tabs.scrollLeft;
  });

  function tick(now) {
    const dt = (now - last) / 1000;
    last = now;

    if (autoAllowed && !paused) {
      const gw = groupWidth();
      if (gw > 0) {
        tabs.scrollLeft += dir * SPEED * dt;

        // Wrap: keep scrollLeft within [gw, 2*gw) so we always have
        // one full group of buffer on both sides.
        // If we drift past 2*gw, subtract gw (jump one group back).
        // If we drift below gw, add gw (jump one group forward).
        if (tabs.scrollLeft >= gw * 2) tabs.scrollLeft -= gw;
        else if (tabs.scrollLeft < gw) tabs.scrollLeft += gw;
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (rafId) return;
    last = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  // ---- manual interaction ----
  let resumeTimer = 0;
  let lastScrollLeft = tabs.scrollLeft;

  function scheduleResume() {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      last = performance.now();
      lastScrollLeft = tabs.scrollLeft;
      paused = false;
    }, RESUME_DELAY);
  }

  function pauseNow() {
    paused = true;
    scheduleResume();
  }

  // Observe scroll to detect direction from manual input.
  tabs.addEventListener("scroll", () => {
    const dx = tabs.scrollLeft - lastScrollLeft;
    lastScrollLeft = tabs.scrollLeft;

    const gw = groupWidth();
    if (gw > 0) {
      // If the user scrolled past the buffer zones, re-center them.
      if (tabs.scrollLeft < gw * 0.5) {
        tabs.scrollLeft += gw;
        lastScrollLeft = tabs.scrollLeft;
      } else if (tabs.scrollLeft > gw * 2.5) {
        tabs.scrollLeft -= gw;
        lastScrollLeft = tabs.scrollLeft;
      }
    }

    if (paused) {
      if (dx > 0.5) dir = 1;
      else if (dx < -0.5) dir = -1;
      scheduleResume();
    }
  }, { passive: true });

  tabs.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      tabs.scrollLeft += e.deltaY;
    }
    pauseNow();
  }, { passive: false });

  tabs.addEventListener("pointerdown", pauseNow, { passive: true });
  tabs.addEventListener("touchstart", pauseNow, { passive: true });

  tabs.addEventListener("pointerenter", () => { paused = true; });
  tabs.addEventListener("pointerleave", () => {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      last = performance.now();
      lastScrollLeft = tabs.scrollLeft;
      paused = false;
    }, 200);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else start();
  });

  // Re-center on resize so the loop stays seamless.
  window.addEventListener("resize", () => {
    centerOnMiddle();
    lastScrollLeft = tabs.scrollLeft;
  });

  start();
}

document.addEventListener("pointermove", e => {
  const card = e.target.closest?.(".card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", e.clientX - r.left + "px"); card.style.setProperty("--my", e.clientY - r.top + "px");
});

// ---------- boot ----------
renderHero(); renderSkills(); renderProjects(); renderTimeline(); renderContact();
const demoUI = mountDemos();
const diagramUI = mountDiagrams($("#diagramRoot"), diagrams, getTheme);
setupTabScroller($("#demoTabs"));
setupTabScroller($("#diagramRoot .tabs"));

function setTheme(t) {
  const apply = () => {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch {}
    diagramUI.refresh();
  };
  if (document.startViewTransition && !reduce) document.startViewTransition(apply); else apply();
}
const toggleTheme = () => setTheme(getTheme() === "dark" ? "light" : "dark");

const SECTIONS = [["top", "Home"], ["about", "Skills"], ["projects", "Projects"], ["demos", "Live demos"], ["architecture", "Architecture"], ["experience", "Experience & education"], ["github", "Live from GitHub"], ["contact", "Contact"]];
const commands = () => [
  ...SECTIONS.map(([id, name]) => ({ label: `Go to ${name}`, hint: "section", keywords: "jump navigate " + id, run: () => go(id) })),
  ...demos.map(d => ({ label: `Open demo: ${d.title}`, hint: "demo", keywords: "live try run", run: () => { demoUI.select(d.id); go("demos"); } })),
  ...diagrams.map(d => ({ label: `Open diagram: ${d.title}`, hint: "diagram", keywords: "architecture flowchart", run: () => { diagramUI.select(d.id); go("architecture"); } })),
  { label: "Toggle light / dark theme", hint: "theme", keywords: "dark light mode", run: toggleTheme },
  { label: "Copy email address", hint: "contact", keywords: "mail", run: copyEmail },
  { label: "Send an email", hint: "contact", keywords: "mailto hire", run: () => { location.href = `mailto:${profile.email}`; } },
  { label: "Open GitHub profile", hint: "link", keywords: "code repos", run: () => window.open(`https://github.com/${profile.github}`, "_blank", "noopener") },
  ...(profile.resume ? [{ label: "Open resume", hint: "link", keywords: "cv pdf", run: () => window.open(profile.resume, "_blank", "noopener") }] : []),
];
const palette = createPalette(commands);
$("#openPalette").addEventListener("click", palette.open);
$("#themeBtn").addEventListener("click", toggleTheme);
$("#kbdHint").textContent = isMac ? "⌘ K" : "Ctrl K";
$$(".kbd-inline").forEach(k => { k.textContent = isMac ? "⌘ K" : "Ctrl K"; });

setupMotion();
typeTerminal();
loadRepos();

// Deep links: #demo-hmac, #demo-paging, #diagram-scraper ...
const hash = location.hash.slice(1);
if (hash.startsWith("demo-")) { demoUI.select(hash.slice(5)); go("demos"); }
else if (hash.startsWith("diagram-")) { diagramUI.select(hash.slice(8)); go("architecture"); }
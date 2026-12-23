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

function projectCard(p) {
  return h("article", { class: "card" },
    h("div", { class: "card-top" }, h("h3", null, p.title), h("span", { class: "tag" }, p.tag)),
    h("p", null, p.desc),
    h("div", { class: "chips" }, p.stack.map(s => h("span", { class: "chip" }, s))),
    h("div", { class: "links-row" }, p.links.map(l => h("a", { href: l.url, target: "_blank", rel: "noopener" }, l.label + " ↗"))));
}

// Derived from projects — every distinct `category` becomes a chip.
function projectCategories() {
  return [...new Set(projects.map(p => p.category).filter(Boolean))].sort();
}

let projectFilters = new Set();
let projectExpanded = false;
const isMobile = () => matchMedia("(max-width: 860px)").matches;
const projectPageSize = () => (isMobile() ? 3 : 6);

function projectMatches(p) {
  if (projectFilters.size === 0) return true;
  return projectFilters.has(p.category);
}

// ---- chip carousel (auto-scrolls only when chips overflow) ----
function setupChipCarousel(tabs) {
  if (!tabs) return;

  const SPEED = 28;
  const RESUME_DELAY = 1200;

  let buttons = [];
  const refreshButtons = () => { buttons = [...tabs.querySelectorAll(":scope > button")]; };

  function rowWidth(scopeEl) {
    const kids = [...scopeEl.children];
    if (!kids.length) return 0;
    const cs = getComputedStyle(scopeEl);
    const gap = parseFloat(cs.columnGap || cs.gap) || 0;
    return kids.reduce((w, el) => w + el.getBoundingClientRect().width, 0)
         + gap * Math.max(0, kids.length - 1);
  }

  function overflows() {
    if (!buttons.length) return false;
    if (active) {
      if (!groupMiddle) return true;
      return rowWidth(groupMiddle) > tabs.clientWidth + 1;
    }
    const tops = buttons.map(b => Math.round(b.getBoundingClientRect().top));
    return new Set(tops).size > 1;
  }

  let active = false;
  let dir = 1;
  let paused = false;
  let rafId = 0;
  let last = 0;
  let lastScrollLeft = 0;
  let wrapping = false;
  let resumeTimer = 0;
  let groupMiddle = null;
  let resizeRaf = 0;

  const autoAllowed = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const groupWidth = () => groupMiddle ? groupMiddle.getBoundingClientRect().width : 0;

  function jumpTo(x) {
    wrapping = true;
    tabs.scrollLeft = x;
    lastScrollLeft = tabs.scrollLeft;
    requestAnimationFrame(() => { wrapping = false; });
  }

  function tick(now) {
    const dt = (now - last) / 1000;
    last = now;
    if (autoAllowed && !paused && !wrapping) {
      const gw = groupWidth();
      if (gw > 0) {
        const next = tabs.scrollLeft + dir * SPEED * dt;
        if (next >= gw * 1.95) jumpTo(next - gw);
        else if (next <= gw * 0.05) jumpTo(next + gw);
        else tabs.scrollLeft = next;
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  function scheduleResume() {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      last = performance.now();
      lastScrollLeft = tabs.scrollLeft;
      paused = false;
    }, RESUME_DELAY);
  }
  const pauseNow = () => { paused = true; scheduleResume(); };

  function buildCarousel() {
    if (active) return;
    active = true;
    refreshButtons();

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
    groupMiddle = groups[1];
    tabs.classList.add("tabs-carousel");

    requestAnimationFrame(() => {
      const gw = groupWidth();
      if (gw > 0) jumpTo(gw);
      last = performance.now();
      start();
    });
  }

  function destroyCarousel() {
    if (!active) return;
    active = false;

    stop();
    clearTimeout(resumeTimer);
    clearTimeout(resizeRaf);

    tabs.classList.remove("tabs-carousel");
    tabs.scrollLeft = 0;

    // Restore the original buttons as direct children.
    if (buttons.length) tabs.replaceChildren(...buttons);
    groupMiddle = null;
  }

  function start() {
    if (rafId) return;
    last = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  function stop() { cancelAnimationFrame(rafId); rafId = 0; }

  tabs.addEventListener("scroll", () => {
    if (!active || wrapping) return;
    const dx = tabs.scrollLeft - lastScrollLeft;
    lastScrollLeft = tabs.scrollLeft;
    if (paused) {
      if (dx > 0.5) dir = 1;
      else if (dx < -0.5) dir = -1;
      scheduleResume();
    }
  }, { passive: true });

  tabs.addEventListener("wheel", (e) => {
    if (!active) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      tabs.scrollLeft += e.deltaY;
    }
    pauseNow();
  }, { passive: false });

  tabs.addEventListener("pointerdown", () => { if (active) pauseNow(); }, { passive: true });
  tabs.addEventListener("touchstart", () => { if (active) pauseNow(); }, { passive: true });

  tabs.addEventListener("pointerenter", () => { if (active) paused = true; });
  tabs.addEventListener("pointerleave", () => {
    if (!active) return;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      last = performance.now();
      lastScrollLeft = tabs.scrollLeft;
      paused = false;
    }, 200);
  });

  document.addEventListener("visibilitychange", () => {
    if (!active) return;
    if (document.hidden) stop(); else start();
  });

  function sync() {
    const hasTrack = !!tabs.querySelector(":scope > .tabs-track");
    if (active && !hasTrack) { active = false; groupMiddle = null; }
    if (!active) refreshButtons();
    const need = overflows();
    if (need && !active) buildCarousel();
    else if (!need && active) destroyCarousel();
    else if (active) {
      const gw = groupWidth();
      if (gw > 0) jumpTo(gw);
    }
  }

  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(sync);
  });

  tabs._syncCarousel = sync;
  requestAnimationFrame(sync);
}

// ---- render ----
function renderProjectFilters() {
  const filtersEl = $("#projectFilters");
  if (!filtersEl) return;

  // Chips shown = categories NOT currently selected.
  const remaining = projectCategories().filter(c => !projectFilters.has(c));

  // Skip rebuild if the strip already shows exactly these tags
  // (keeps the carousel DOM intact across unrelated re-renders).
  const current = [...filtersEl.querySelectorAll(":scope > button")].map(b => b.dataset.tag);
  const same = current.length === remaining.length && current.every((t, i) => t === remaining[i]);
  if (same) return;

  filtersEl.replaceChildren();

  remaining.forEach(tag => {
    const btn = h("button", { class: "chip", type: "button" }, tag);
    btn.dataset.tag = tag;
    btn.addEventListener("click", () => {
      projectFilters.add(tag);
      projectExpanded = false;
      renderProjects();
    });
    filtersEl.append(btn);
  });

  if (typeof filtersEl._syncCarousel === "function") {
    requestAnimationFrame(() => filtersEl._syncCarousel());
  }
}

function renderSelectedFilters() {
  const bar = $("#projectSelected");
  if (!bar) return;
  bar.replaceChildren();

  if (projectFilters.size === 0) { bar.hidden = true; return; }
  bar.hidden = false;

  [...projectFilters].sort().forEach(tag => {
    const pill = h("button", { class: "filter-pill", type: "button", "aria-label": `Remove ${tag} filter` },
      tag, " ", h("span", { "aria-hidden": "true" }, "×"));
    pill.addEventListener("click", () => {
      projectFilters.delete(tag);
      projectExpanded = false;
      renderProjects();
    });
    bar.append(pill);
  });

  const clear = h("button", { class: "filter-clear", type: "button" }, "Clear all");
  clear.addEventListener("click", () => {
    projectFilters.clear();
    projectExpanded = false;
    renderProjects();
  });
  bar.append(clear);
}

function renderProjects() {
  const grid = $("#projectGrid");
  const countEl = $("#projectCount");
  const showMoreWrap = $("#projectShowMore");
  if (!grid) return;

  const list = projects.filter(projectMatches);
  const size = projectPageSize();
  const shown = projectExpanded ? list : list.slice(0, size);

  grid.replaceChildren(...shown.map(projectCard));
  if (list.length === 0) {
    grid.append(h("div", { class: "empty" }, "No projects match the selected tags."));
  }

  if (countEl) {
    countEl.textContent = list.length === 0
      ? ""
      : `Showing ${shown.length} of ${list.length}`;
  }

  if (showMoreWrap) {
    showMoreWrap.replaceChildren();
    if (list.length > size) {
      const btn = h("button", { class: "btn", type: "button" },
        projectExpanded ? "Show fewer" : `Show all ${list.length} projects`);
      btn.addEventListener("click", () => {
        projectExpanded = !projectExpanded;
        renderProjects();
      });
      showMoreWrap.append(btn);
    }
  }

  renderProjectFilters();
  renderSelectedFilters();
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
// ---------- tab auto-scroll (marquee) with bidirectional manual override ----------
// Only activates when tabs overflow their container. On wide viewports where
// every tab fits in a single row, no marquee, no scroll — just a static row.
function setupTabScroller(tabs) {
  if (!tabs) return;

  const SPEED = 28;            // px per second
  const RESUME_DELAY = 1200;   // ms idle before auto-resume

  let buttons = [];
  const refreshButtons = () => { buttons = [...tabs.querySelectorAll(":scope > button")]; };
  refreshButtons();
  if (!buttons.length) return;

    // ---- overflow detection ----
  // Carousel activates when buttons would wrap to a second row.
  // When already active, fall back to width comparison (buttons are now in
  // a nowrap track, so their `top` values are all equal and can't be used).
  function overflows() {
    if (!buttons.length) return false;
    if (active) {
    // Compare ONE group's width to the container — same unit as the
    // inactive wrap test, and immune to the 3x track width.
      const gw = groupWidth();
      if (gw > 0) return gw > tabs.clientWidth + 1;
      return true; // not measured yet → stay active, don't flicker
    }
    const tops = buttons.map(b => Math.round(b.getBoundingClientRect().top));
    return new Set(tops).size > 1;
  }

  // ---- carousel state ----
  let active = false;          // is the carousel currently built & running?
  let dir = 1;
  let paused = false;
  let rafId = 0;
  let last = 0;
  let lastScrollLeft = 0;
  let wrapping = false;
  let resumeTimer = 0;
  let groupMiddle = null;
  let resizeRaf = 0;

  const autoAllowed = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  function groupWidth() {
    return groupMiddle ? groupMiddle.getBoundingClientRect().width : 0;
  }

  function jumpTo(x) {
    wrapping = true;
    tabs.scrollLeft = x;
    lastScrollLeft = tabs.scrollLeft;
    requestAnimationFrame(() => { wrapping = false; });
  }

  function tick(now) {
    const dt = (now - last) / 1000;
    last = now;

    if (autoAllowed && !paused && !wrapping) {
      const gw = groupWidth();
      if (gw > 0) {
        const next = tabs.scrollLeft + dir * SPEED * dt;
        if (next >= gw * 1.95) jumpTo(next - gw);
        else if (next <= gw * 0.05) jumpTo(next + gw);
        else tabs.scrollLeft = next;
      }
    }
    rafId = requestAnimationFrame(tick);
  }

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

  // ---- carousel build / teardown ----
  function buildCarousel() {
    if (active) return;
    active = true;

    // Remove buttons from the container, wrap in 3 groups.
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
    groupMiddle = groups[1];

    // Enable scrolling.
    tabs.classList.add("tabs-carousel");

    // Center on the middle group after layout.
    requestAnimationFrame(() => {
      const gw = groupWidth();
      if (gw > 0) jumpTo(gw);
      last = performance.now();
      start();
    });
  }

  function destroyCarousel() {
    if (!active) return;
    active = false;

    stop();
    clearTimeout(resumeTimer);
    clearTimeout(resizeRaf);

    tabs.classList.remove("tabs-carousel");
    tabs.scrollLeft = 0;

    // Restore the original buttons as direct children.
    const track = tabs.querySelector(".tabs-track");
    if (track) {
      const original = buttons; // these are the real buttons, never cloned
      tabs.replaceChildren(...original);
    }
    groupMiddle = null;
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

  // ---- event listeners (attached once; behavior is gated by `active`) ----
  tabs.addEventListener("scroll", () => {
    if (!active || wrapping) return;
    const dx = tabs.scrollLeft - lastScrollLeft;
    lastScrollLeft = tabs.scrollLeft;
    if (paused) {
      if (dx > 0.5) dir = 1;
      else if (dx < -0.5) dir = -1;
      scheduleResume();
    }
  }, { passive: true });

  tabs.addEventListener("wheel", (e) => {
    if (!active) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      tabs.scrollLeft += e.deltaY;
    }
    pauseNow();
  }, { passive: false });

  tabs.addEventListener("pointerdown", () => { if (active) pauseNow(); }, { passive: true });
  tabs.addEventListener("touchstart", () => { if (active) pauseNow(); }, { passive: true });

  tabs.addEventListener("pointerenter", () => { if (active) paused = true; });
  tabs.addEventListener("pointerleave", () => {
    if (!active) return;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      last = performance.now();
      lastScrollLeft = tabs.scrollLeft;
      paused = false;
    }, 200);
  });

  document.addEventListener("visibilitychange", () => {
    if (!active) return;
    if (document.hidden) stop(); else start();
  });

  // ---- resize: switch between static row and carousel as needed ----
  let syncing = false;
  function sync() {
    if (syncing) return;
    syncing = true;
    try {
    // If the track vanished (DOM rebuilt by mountDemos/mountDiagrams),
    // reset state so overflows() uses the wrap test on real buttons.
      const hasTrack = !!tabs.querySelector(":scope > .tabs-track");
      if (active && !hasTrack) { active = false; groupMiddle = null; }

    // Re-query real buttons whenever inactive — mountDemos/mountDiagrams
    // rebuild tab DOM after the first rAF, so the captured `buttons`
    // array goes stale (detached nodes → zero rects → wrong overflows()).
      if (!active) refreshButtons();

      const need = overflows();
      if (need && !active) buildCarousel();
      else if (!need && active) destroyCarousel();
      else if (active) {
        const gw = groupWidth();
        if (gw > 0) jumpTo(gw);
      }
    } finally {
      requestAnimationFrame(() => { syncing = false; });
    }
  }

    let resizeTimer = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(sync);
  });

  // Initial sync: wait a frame so fonts/layout are ready.
  requestAnimationFrame(sync);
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
$("#theme-toggle").addEventListener("click", toggleTheme);
$("#kbdHint").textContent = isMac ? "⌘ K" : "Ctrl K";
$$(".kbd-inline").forEach(k => { k.textContent = isMac ? "⌘ K" : "Ctrl K"; });

setupMotion();
typeTerminal();
loadRepos();

// Mobile: tap a project card to expand/collapse its details.
$("#projectGrid")?.addEventListener("click", (e) => {
  if (!isMobile()) return;
  if (e.target.closest("a")) return;
  const card = e.target.closest(".card");
  if (!card) return;
  card.classList.toggle("expanded");
});

// Re-render projects when crossing the mobile breakpoint so the default
// count switches 3 ↔ 6 and "show all" resets.
let wasMobile = isMobile();
window.addEventListener("resize", () => {
  const now = isMobile();
  if (now !== wasMobile) {
    wasMobile = now;
    projectExpanded = false;
    renderProjects();
  }
});

// Deep links: #demo-hmac, #demo-paging, #diagram-scraper ...
const hash = location.hash.slice(1);
if (hash.startsWith("demo-")) { demoUI.select(hash.slice(5)); go("demos"); }
else if (hash.startsWith("diagram-")) { diagramUI.select(hash.slice(8)); go("architecture"); }

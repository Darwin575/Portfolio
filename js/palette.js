import { h, $ } from "./dom.js";

// Small fuzzy matcher: letters must appear in order. Higher score = better match.
export function fuzzy(query, text) {
  query = query.toLowerCase(); text = text.toLowerCase();
  if (!query) return 0;
  let qi = 0, score = 0, last = -2;
  for (let i = 0; i < text.length && qi < query.length; i++) {
    if (text[i] === query[qi]) {
      score += i === last + 1 ? 5 : 1;                       // consecutive letters score more
      if (i === 0 || " -/·:".includes(text[i - 1])) score += 3; // start of a word scores more
      last = i; qi++;
    }
  }
  return qi === query.length ? score : -1;
}

export function rank(commands, query) {
  return commands
    .map(c => ({ c, s: fuzzy(query, `${c.label} ${c.keywords || ""}`) }))
    .filter(x => x.s >= 0)
    .sort((a, b) => b.s - a.s)
    .map(x => x.c);
}

export function createPalette(getCommands) {
  const root = $("#palette"), input = $("#paletteInput"), list = $("#paletteList");
  let items = [], active = 0, lastFocus = null;

  const isOpen = () => !root.hidden;

  function render() {
    const q = input.value.trim();
    items = q ? rank(getCommands(), q) : getCommands();
    active = Math.min(active, Math.max(items.length - 1, 0));
    list.replaceChildren(...items.map((c, i) => h("li", {
      role: "option", id: "cmd-" + i, class: "cmd" + (i === active ? " active" : ""), "aria-selected": String(i === active),
      onmouseenter: () => { active = i; mark(); },
      onclick: () => run(c),
    }, h("span", null, c.label), c.hint ? h("span", { class: "cmd-hint" }, c.hint) : null)));
    if (!items.length) list.append(h("li", { class: "cmd empty" }, "No matching command"));
    input.setAttribute("aria-activedescendant", items.length ? "cmd-" + active : "");
  }

  function mark() {
    [...list.children].forEach((el, i) => {
      const on = i === active;
      el.classList.toggle("active", on);
      el.setAttribute("aria-selected", String(on));
      if (on && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
    });
    input.setAttribute("aria-activedescendant", "cmd-" + active);
  }

  function open() {
    lastFocus = document.activeElement;
    root.hidden = false; document.body.classList.add("no-scroll");
    input.value = ""; active = 0; render(); input.focus();
  }
  function close() {
    root.hidden = true; document.body.classList.remove("no-scroll");
    input.blur(); // make sure typing "/" works again right after closing
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function run(command) {
    if (!command) return;
    close();
    requestAnimationFrame(() => command.run());
  }

  input.addEventListener("input", () => { active = 0; render(); });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); if (items.length) { active = (active + 1) % items.length; mark(); } }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (items.length) { active = (active - 1 + items.length) % items.length; mark(); } }
    else if (e.key === "Enter") { e.preventDefault(); run(items[active]); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") e.preventDefault(); // keep focus inside the dialog
  });
  root.addEventListener("click", e => { if (e.target.hasAttribute("data-close")) close(); });

  document.addEventListener("keydown", e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); isOpen() ? close() : open(); }
    else if (e.key === "/" && !typing && !isOpen()) { e.preventDefault(); open(); }
    else if (e.key === "Escape" && isOpen()) close();
  });

  return { open, close, isOpen };
}

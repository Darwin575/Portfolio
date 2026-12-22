# Portfolio

Plain HTML, CSS, and JavaScript. No build step, no frameworks to install. Push it to GitHub and turn on Pages.

## Deploy to GitHub Pages
1. Create a repository. Name it `Darwin575.github.io` for the address `https://darwin575.github.io`, or any name for `https://darwin575.github.io/<repo-name>/`.
2. Upload everything in this folder to the repository root (keep the folders and the hidden `.nojekyll` file).
3. On GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save**.
4. Wait a minute or two, then open the address.

All paths in the project are relative, so it works at both kinds of address.

## Run it on your computer
ES modules and `fetch` need a web server, so do not double-click `index.html`. In this folder run one of:

    npx serve
    python -m http.server 8000

then open the address it prints.

## Where to edit
| What | File |
|---|---|
| Your name, bio, links, projects, skills, experience | `js/content.js` |
| Add or change a diagram | `diagrams/index.js` (+ the file in `diagrams/`) |
| Add a live demo | `js/demos/` (+ one line in `js/demos/index.js`) |
| Colors, spacing, animations | `css/style.css` (top of the file has the color tokens) |

## Add a diagram
1. Save it in `diagrams/` as `name.mmd` (Mermaid) or `name.svg`.
2. Add an entry to `diagrams/index.js`: `{ id, title, type: "mermaid" | "svg", file, caption, notes }`.

Hover notes: for Mermaid flowcharts the key in `notes` is the node id (`A` in `A["Label"]`). For SVG files, put `data-id="myid"` on a `<g>` and use `myid` as the key. See `diagrams/helmet-training.svg`.

`dts.mmd`, `emc.mmd`, and `chatsky.mmd` are starter files. Replace them with your own diagrams and update the `notes` ids to match your node ids.

## Add a demo
Create `js/demos/mything.js`:

    import { h } from "../dom.js";
    export function mount(root) { root.append(h("p", null, "Hello")); }

Then in `js/demos/index.js` import it and add `{ id: "mything", title: "My thing", blurb: "One sentence.", mount: mything.mount }`.

## Notes
- Mermaid is loaded from the jsDelivr CDN when a Mermaid diagram opens. If it cannot load, the page shows the diagram source instead. Hand-made SVGs need no library.
- "Live from GitHub" calls the public GitHub API from the visitor's browser. It shows public, non-fork repositories only and is rate limited per visitor.
- Keep your phone number and home address out of `content.js`.
- Do not publish diagrams of your employer's internal systems. The diagrams here are your own projects.
- Press `Ctrl K` (`⌘ K` on Mac) or `/` to open the command palette.

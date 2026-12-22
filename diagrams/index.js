// ============================================================================
// DIAGRAM MANIFEST. To add a diagram:
//   1. Put the file in /diagrams  (.mmd for Mermaid, .svg for a hand-made SVG)
//   2. Add one object below. "file" is relative to index.html.
// notes: text shown when someone hovers or taps a box.
//   Mermaid flowcharts: the key is the node id (the A in  A["Label"]).
//   SVG files: the key is the data-id attribute on a <g> element.
// Only flowcharts get hover notes; other Mermaid types (sequence, ER) still draw fine.
// ============================================================================
export const diagrams = [
  {
    id: "dts", title: "Document Tracking", type: "mermaid", file: "diagrams/dts.mmd",
    caption: "Document Tracking System (thesis): how a document moves from entry to approval.",
    notes: {
      U: "Staff create or upload the document and fill in its details.",
      Q: "A QR code and a printed routing sheet follow the physical document.",
      S: "The state machine only allows the next approval step in order, so no step can be skipped.",
      A: "Every action is written to the audit trail: who, what, and when.",
      D: "MySQL stores documents, steps, users, and the daily, weekly, and monthly summary figures.",
    },
  },
  {
    id: "emc", title: "Expense Tracker", type: "mermaid", file: "diagrams/emc.mmd",
    caption: "Expense Tracker EMC: React frontend, Django REST API, and a database, all in Docker.",
    notes: {
      R: "React screens for budgets, expenses, and alerts.",
      API: "Django REST Framework endpoints for transactions, budgets, and usage.",
      DB: "The database. Docker service names let the app find it the same way on every machine.",
      CL: "Looks at transaction history and keywords to spot bills that repeat every month.",
    },
  },
  {
    id: "chatsky", title: "Chatsky", type: "mermaid", file: "diagrams/chatsky.mmd",
    caption: "Chatsky: a browser client and a NestJS server joined by a WebSocket.",
    notes: {
      C: "Next.js client: chat view, reply threads, image attachments, browser notifications.",
      WS: "Socket.io keeps one connection open in both directions, so messages arrive instantly.",
      S: "NestJS gateway: receives messages, broadcasts them, and tracks who is online.",
    },
  },
  {
    id: "scraper", title: "AI Scraper", type: "mermaid", file: "diagrams/scraper-pipeline.mmd",
    caption: "AI-Powered Intelligence Scraper: from a URL list to schema-checked JSON.",
    notes: {
      PW: "Playwright loads the page like a real browser, so JavaScript content and infinite scroll work.",
      MD: "HTML becomes Markdown first. Fewer tokens means lower cost and cleaner input for the model.",
      LLM: "Gemini 2.5 Flash reads the Markdown and returns the fields as JSON.",
      V: "Pydantic checks every result against a fixed schema.",
      OK: "Only records that pass are saved.",
      R: "Failures are logged and rejected instead of slipping through.",
    },
  },
  {
    id: "helmet", title: "Helmet Detection", type: "mermaid", file: "diagrams/helmet-training.mmd",
    caption: "Helmet Detection: how the YOLO model was trained and tested (hand-made SVG).",
    notes: {
      data: "Public Roboflow dataset in YOLO format: riders, helmets, riders without helmets, number plates.",
      aug: "Albumentations makes extra copies of the training images (3,900 training images in total).",
      train: "A pretrained YOLO11n model is fine-tuned for 50 epochs on a Colab GPU.",
      eval: "Tested on 188 separate images: 88.4% mAP50, 83.9% precision, 84.6% recall.",
      app: "An upload box in the notebook runs the model on new photos.",
    },
  },
];

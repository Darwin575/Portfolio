// Register demos here. To add one: create js/demos/yourdemo.js that exports mount(root), then add a line below.
import * as hmac from "./hmac.js";
import * as pagination from "./pagination.js";
import * as validator from "./validator.js";
import * as dtsAuth from "./dts-auth.js";
import * as emcDashboard from "./emc-dashboard.js";
import * as chatsky from "./chatsky.js";

export const demos = [
  { id: "hmac", title: "Signed requests", blurb: "Service-to-service authentication with HMAC: sign a request, then tamper with it or replay it late and watch the receiver reject it.", mount: hmac.mount },
  { id: "paging", title: "Paging past 10,000", blurb: "Elasticsearch stops from + size paging at 10,000 results. This shows why search_after gets you everything, with a safety limit.", mount: pagination.mount },
  { id: "validate", title: "Schema check", blurb: "Messy scraped or AI-generated records go in; only the ones that pass the schema come out.", mount: validator.mount },
  { id: "dts-auth", title: "DTS login API", blurb: "Walk through the DTS login and OTP endpoints with a browser-only simulation—no connection to the live system.", mount: dtsAuth.mount },
  { id: "emc-dashboard", title: "EMC dashboard API", blurb: "Explore a budget-aware expense dashboard built from the EMC summary API response.", mount: emcDashboard.mount },
  { id: "chatsky", title: "Chatsky live chat", blurb: "Try a local simulation of Chatsky's anonymous chat, replies, and Socket.IO events.", mount: chatsky.mount },
];

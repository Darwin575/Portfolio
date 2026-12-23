// Browser-only simulation of Chatsky's anonymous Socket.IO chat flow.
import { h } from "../dom.js";

const INITIAL_MESSAGES = [
  { id: "m1", sender: "Mika", message: "Anyone building something fun this week?", time: "10:32" },
  { id: "m2", sender: "Kai", message: "A small expense dashboard. Trying to make charts feel less boring.", time: "10:33", replyTo: "m1" },
  { id: "m3", sender: "Mika", message: "That sounds useful. What are you using for the charts?", time: "10:34", replyTo: "m2" },
];
const DEMO_USERS = ["You", "Mika", "Kai", "Sam"];
const REPLIES = [
  "Nice! I like seeing what everyone is working on.",
  "That makes sense. Are you using Socket.IO for the live updates?",
  "Cool idea — thanks for sharing it here!",
];

export function mount(root) {
  root.classList.add("chatsky-demo");
  let messages = INITIAL_MESSAGES.map(message => ({ ...message }));
  let replyingTo = null;
  let replyNumber = 0;
  const username = h("input", { id: "chatsky-name", value: "You", maxlength: "20", autocomplete: "off" });
  const composer = h("textarea", { id: "chatsky-message", rows: "2", maxlength: "240", placeholder: "Say something to the room…" });
  const messageList = h("div", { class: "chatsky-messages", role: "log", "aria-live": "polite", "aria-label": "Chat messages" });
  const presence = h("div", { class: "chatsky-presence" });
  const replyBar = h("div", { class: "chatsky-reply", hidden: true });
  const eventLog = h("pre", { class: "code" }, "Connect → GET /chat/messages → listen for activeUsers and msgToClient");
  const sendButton = h("button", { class: "btn primary", type: "button" }, "Send message");
  const replyText = h("span");
  const cancelReply = h("button", { class: "icon-btn", type: "button", "aria-label": "Cancel reply", style: "width:30px;height:30px" }, "×");

  function recordEvent(event, payload) {
    eventLog.textContent = `${event}\n${JSON.stringify(payload, null, 2)}\n\n${eventLog.textContent}`;
  }

  function scrollToLatest() {
    messageList.scrollTop = messageList.scrollHeight;
  }

  function renderPresence() {
    presence.replaceChildren(
      h("h3", null, `Active in The Void · ${DEMO_USERS.length}`),
      ...DEMO_USERS.map(name => h("span", { class: "chip" }, name === "You" ? `${username.value.trim() || "You"} (you)` : name)),
    );
    recordEvent("activeUsers", { count: DEMO_USERS.length, users: DEMO_USERS.map(name => name === "You" ? username.value.trim() || "You" : name) });
  }

  function renderMessages() {
    messageList.replaceChildren(...messages.map(message => {
      const original = message.replyTo && messages.find(item => item.id === message.replyTo);
      return h("article", { class: `chatsky-message${message.isMine ? " is-mine" : ""}` },
        original ? h("div", { class: "chatsky-quoted" }, `${original.sender}: ${original.message}`) : null,
        h("div", { class: "chatsky-message-head" },
          h("strong", null, message.sender),
          h("time", null, message.time)),
        h("p", null, message.message),
        h("button", { class: "chatsky-reply-btn", type: "button", "data-reply-id": message.id }, "Reply"));
    }));
    scrollToLatest();
  }

  function setReply(message) {
    replyingTo = message;
    replyText.textContent = `Replying to ${message.sender}: ${message.message}`;
    replyBar.hidden = false;
    composer.focus();
  }

  function sendMessage() {
    const text = composer.value.trim();
    const sender = username.value.trim().slice(0, 20) || "You";
    if (!text) {
      composer.focus();
      return;
    }

    const replyTo = replyingTo;
    const message = {
      id: `local-${Date.now()}`,
      sender,
      message: text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isMine: true,
      replyTo: replyTo?.id,
    };
    const payload = {
      sender,
      message: text,
      ...(replyTo ? { replyTo: { id: replyTo.id, sender: replyTo.sender, message: replyTo.message } } : {}),
    };

    messages = [...messages, message];
    composer.value = "";
    replyingTo = null;
    replyBar.hidden = true;
    renderMessages();
    recordEvent("msgToServer", payload);

    window.setTimeout(() => {
      const response = {
        id: `guest-${Date.now()}`,
        sender: "Mika",
        message: REPLIES[replyNumber++ % REPLIES.length],
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        replyTo: message.id,
      };
      messages = [...messages, response];
      renderMessages();
      recordEvent("msgToClient", response);
    }, 850);
  }

  messageList.addEventListener("click", event => {
    const button = event.target.closest("[data-reply-id]");
    if (!button) return;
    const message = messages.find(item => item.id === button.dataset.replyId);
    if (message) setReply(message);
  });
  sendButton.addEventListener("click", sendMessage);
  composer.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });
  username.addEventListener("input", renderPresence);
  cancelReply.addEventListener("click", () => {
    replyingTo = null;
    replyBar.hidden = true;
  });

  replyBar.append(replyText, cancelReply);
  root.append(
    h("div", { class: "panel" },
      h("div", { class: "card-top" },
        h("div", null, h("h3", null, "Chatsky · The Void"),
          h("p", { class: "muted", style: "margin:4px 0 0" }, "Anonymous real-time room")),
        h("span", { class: "tag" }, "Local simulation")),
      h("p", { class: "note" }, "Try sending a message or replying to one. This demo simulates Chatsky's Socket.IO flow in your browser; it does not connect to a live server or save messages.")),
    h("div", { class: "chatsky-layout" },
      h("section", { class: "panel chatsky-room", "aria-label": "Chat room" },
        h("div", { class: "chatsky-room-head" },
          h("div", null, h("strong", null, "The Void"), h("span", { class: "chatsky-status" }, "● connected")),
          h("span", { class: "muted", style: "font:12px var(--mono)" }, "Socket.IO demo")),
        messageList,
        replyBar,
        h("div", { class: "chatsky-compose" },
          h("div", { class: "chatsky-name-field" }, h("label", { for: username.id }, "Display name"), username),
          h("div", { class: "chatsky-input-row" }, composer, sendButton))),
      h("aside", { class: "panel chatsky-side" },
        presence,
        h("details", { class: "src" }, h("summary", null, "Socket event log"), eventLog))),
    h("p", { class: "note" }, "In Chatsky, POST /auth/anonymous issues a guest JWT, GET /chat/messages loads history, and msgToServer / msgToClient carry new messages. This portfolio version is a simulation."));

  renderPresence();
  renderMessages();
}

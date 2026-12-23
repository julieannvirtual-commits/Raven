// Raven — personal AI assistant portal. All data lives in this browser (localStorage + IndexedDB for files).
import { initFiles, refresh as refreshFiles } from "./files.js";
import { createEditor, textToHtml, htmlToText, emailHtml, escapeHtml, draftToHtml, fileToImage } from "./editor.js";
import { initWhatsApp, render as renderWhatsApp, latestForAssistant } from "./whatsapp.js";
import * as gmail from "./gmail.js";
import * as sync from "./sync.js";

const STORE_KEY = "raven.v1";
const MODEL = "claude-opus-5-5";
const BOOKING_URL = "https://calendly.com/team-frontervirtual/30min";

const WORKSPACES = [
  {
    id: "personal",
    name: "Personal",
    sub: "Bible · Exercise · Sleep · Reading",
    colors: { a: "#f4f4f2", b: "#8a8d91", ink: "#2b2d31" },
    badge: { avatar: true },
    habits: true,
    context:
      "This is the user's Personal workspace. They track a daily rhythm: Bible reading and devotion, exercise and steps, sleep, and reading one chapter of a book a day. Be warm and encouraging; faith is important to them.",
    suggestions: [
      "Give me a short devotion for today",
      "Plan a 20-minute workout I can do at home",
      "How did my week go?",
      "Help me wind down for better sleep",
    ],
    links: [
      { icon: "📖", label: "Bible Gateway", url: "https://www.biblegateway.com/" },
      { icon: "🙏", label: "YouVersion", url: "https://www.bible.com/" },
      { icon: "📅", label: "Google Calendar", url: "https://calendar.google.com/" },
    ],
  },
  {
    id: "dhb",
    name: "Dispute Hub Blue",
    sub: "Credit repair",
    colors: { a: "#1e5bd8", b: "#bcd5ff", ink: "#ffffff" },
    badge: { text: "D", bg: "#14213d", fg: "#f7f1e3" },
    inboxes: ["team@frontervirtual.com", "disputehubblue@frontervirtual.com"],
    crm: true,
    context:
      "This is Dispute Hub Blue, the user's own credit repair business. Help with client follow-ups, dispute letter drafts (FCRA-based, factual, never advising false statements), bureau processes, and business admin. Never invent account details.",
    suggestions: [
      "Who should I follow up with today?",
      "Draft a 609 information request letter template",
      "Write a client onboarding checklist",
      "Explain the 30-day bureau investigation timeline",
    ],
    links: [
      { icon: "📞", label: "Book a call", url: BOOKING_URL },
      { icon: "🔎", label: "Annual Credit Report", url: "https://www.annualcreditreport.com/" },
      { icon: "🟦", label: "Experian disputes", url: "https://www.experian.com/disputes/main.html" },
      { icon: "🟥", label: "Equifax disputes", url: "https://www.equifax.com/personal/credit-report-services/credit-dispute/" },
      { icon: "🟩", label: "TransUnion disputes", url: "https://www.transunion.com/credit-disputes/dispute-your-credit" },
      { icon: "⚖️", label: "CFPB complaints", url: "https://www.consumerfinance.gov/complaint/" },
    ],
  },
  {
    id: "cqc",
    name: "CantquitChris",
    sub: "with Chris Townsend",
    colors: { a: "#0e0e0e", b: "#d4af37", ink: "#d4af37" },
    badge: { text: "CQC", bg: "#14213d", fg: "#f7f1e3" },
    inboxes: ["admin@cantquitchris.com"],
    whatsapp: true,
    context:
      "This is the CantquitChris workspace, where the user works with Chris Townsend. Chris's system is A Vision of Home (avisionofhome.com). The user keeps up with Chris and with A Vision of Home on WhatsApp; Raven writes a WhatsApp update every day covering 12 PM to 12 PM Philippine time. Help with emails, scheduling, task tracking, replies to Chris and anything related to Chris's system. Keep a professional, polished tone.",
    suggestions: [
      "What did Chris ask me to do today?",
      "Draft a WhatsApp reply to Chris",
      "Draft an end-of-day update for Chris",
      "Turn my notes into a task list",
      "Write a polite follow-up email",
      "What should I prioritize today?",
    ],
    links: [
      { icon: "🏆", label: "Chris's system", url: "https://avisionofhome.com/dashboard" },
    ],
  },
  {
    id: "pennstate",
    name: "Pennstate LLC",
    sub: "Credit repair",
    colors: { a: "#7a1e3a", b: "#0d0d0d", ink: "#f7f1e3", btnInk: "#f7f1e3", end: "#0d0d0d" },
    badge: { text: "PS", bg: "#7a1e3a", fg: "#f7f1e3" },
    inboxes: [],
    context:
      "This is the Pennstate LLC workspace. Pennstate LLC is a credit repair business, separate from Dispute Hub Blue: never mix their clients, numbers or tools. It has a PH dispute team (processors who post an END OF THE DAY table in the Slack channel #ph-ph-dispute-team-ph-ph) and customer support credit coaches (who post EODs in the Slack conversation V2 Credit Coaches Dept). Dispute work is done in DisputeFox and the company's own system, Dispute Engine. The CRM is GHL (Go High Level), including the Data Command Center and the Customer Support opportunities pipeline. The Team Reports link shows the previous workday's EOD summaries and the Weekly EOD Audit (week totals, daily summary, 0 deletions, week by week; target 15 completed per shift), live from Slack. The RG Pennstar Mastersheets is the team's Google Sheet. Help with team follow-ups, reading EOD numbers the user pastes in, client issue patterns (POA, ID, SSC, CM billing), and business admin. Keep a professional tone.",
    suggestions: [
      "Summarize the EOD I paste in and flag issues",
      "Draft a message to the dispute team about missing POAs",
      "Write a weekly update for the coaches",
      "What should I prioritize today?",
    ],
    links: [
      { icon: "📊", label: "Team Reports (EODs and weekly audit)", url: "https://claude.ai/artifact/7tksA8wUuweZdBgUe3sHb6" },
      { icon: "🦊", label: "DisputeFox", url: "https://pulse.disputeprocess.com/jsp/client/login.jsp?previousURL=http://pulse.disputeprocess.com/jsp/admin/customer_dashboard.jsp&isStatus=false" },
      { icon: "⚙️", label: "Dispute Engine", url: "https://app.pennstarconsulting.com/clients" },
      { icon: "📗", label: "RG Pennstar Mastersheets", url: "https://docs.google.com/spreadsheets/d/1F9GYz7EQeZLUpOExowvc1lojYlFMl7Jwo6w_bZ1axWQ/edit?gid=0#gid=0" },
      { icon: "🧭", label: "GHL Data Command Center", url: "https://app.reconnectedrevenue.com/v2/location/ISiUf5ux0jlGHX59BEu0/custom-menu-link/3044659a-ac62-4bd6-93a8-8cfb5cd3f14a" },
      { icon: "🎯", label: "GHL Opportunities (Customer Support)", url: "https://app.reconnectedrevenue.com/v2/location/ISiUf5ux0jlGHX59BEu0/opportunities" },
      { icon: "💬", label: "Slack: Dispute team", url: "https://app.slack.com/client/T02L4QHLRGT/C0CEA659ZCL" },
      { icon: "💬", label: "Slack: V2 Credit Coaches Dept", url: "https://app.slack.com/client/T02L4QHLRGT/C0CQG4GTHHA" },
      { icon: "📅", label: "Google Calendar", url: "https://calendar.google.com/" },
      { icon: "📁", label: "Google Drive", url: "https://drive.google.com/" },
    ],
  },
];

const wsById = Object.fromEntries(WORKSPACES.map((w) => [w.id, w]));

// ---------- State ----------
function defaultState() {
  const workspaces = {};
  for (const w of WORKSPACES) {
    workspaces[w.id] = { links: w.links.map((l) => ({ ...l })), tasks: [], chat: [], notes: "" };
  }
  return {
    settings: { name: "", theme: "day", apiKey: "", stepGoal: 8000, sleepGoal: 8, personalEmail: "", mailProvider: "google", address: "" },
    active: "personal",
    workspaces,
    time: { sessions: [], running: null },
    habits: {},
    crm: { contacts: [], campaigns: [] },
    whatsapp: { chats: {}, summaries: {} },
    migrations: ["book-call-1"], // new saves already have the tile, so removing it sticks
  };
}

const BOOKING_RE =
  /https?:\/\/(?:www\.)?(?:calendly\.com|cal\.com|tidycal\.com|savvycal\.com|zcal\.co|youcanbook\.me|[\w-]+\.youcanbook\.me|(?:app|[\w-]+)\.acuityscheduling\.com|meetings\.hubspot\.com|go\.oncehub\.com|calendar\.app\.google|calendar\.google\.com\/calendar\/(?:appointments|u\/\d+\/appointments))[^\s"'<>)\]]*|https?:\/\/[^\s"'<>)\]]*\/widget\/bookings?\/[^\s"'<>)\]]*/gi;
let bookingMoved = 0;
function replaceBookingLinks(root) {
  const SKIP = new Set(["activity", "sent", "history", "messages", "log", "migrations"]);
  let n = 0;
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    for (const k of Object.keys(o)) {
      if (SKIP.has(k)) continue;
      const v = o[k];
      if (typeof v === "string") {
        const nv = v.replace(BOOKING_RE, (m) => {
          const tail = m.match(/[.,;:!?]+$/)?.[0] || ""; // a full stop after the link stays
          return m.startsWith(BOOKING_URL) ? m : (n++, BOOKING_URL + tail);
        });
        if (nv !== v) o[k] = nv;
      } else walk(v);
    }
  };
  walk(root);
  return n;
}

let loadFailed = false;
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const base = defaultState();
    // merge in any newly added workspaces
    for (const id of Object.keys(base.workspaces)) {
      if (!s.workspaces?.[id]) (s.workspaces ||= {})[id] = base.workspaces[id];
    }
    // the inbox is now shown automatically, so drop the old placeholder link
    const cqc = s.workspaces.cqc;
    cqc.links = (cqc.links || []).filter((l) => !(l.label === "Work email" && l.url === "https://mail.google.com/"));
    // one-time: add the Pennstate team links to workspaces saved before they existed
    s.migrations ||= [];
    if (!s.migrations.includes("pennstate-links-1")) {
      const ps = s.workspaces.pennstate;
      const have = new Set((ps.links ||= []).map((l) => l.url));
      ps.links.unshift(...wsById.pennstate.links.filter((l) => !have.has(l.url)).map((l) => ({ ...l })));
      s.migrations.push("pennstate-links-1");
    }
    // one-time: DisputeFox, Dispute Engine, Mastersheets, and the real address for Chris's system
    if (!s.migrations.includes("links-2")) {
      const ps = s.workspaces.pennstate;
      const have = new Set(ps.links.map((l) => l.url));
      const add = wsById.pennstate.links.slice(1, 4).filter((l) => !have.has(l.url)).map((l) => ({ ...l }));
      ps.links.splice(1, 0, ...add);
      for (const l of s.workspaces.cqc.links || []) {
        if (l.label === "Chris's system" && l.url === "https://example.com/") l.url = "https://avisionofhome.com/dashboard";
      }
      s.migrations.push("links-2");
    }
    // one-time: every saved booking link (Calendly, Cal.com, GHL booking widgets and the like) now points to the team's Calendly.
    // What was already sent (activity, campaign send lists, WhatsApp history) is left as it was.
    if (!s.migrations.includes("booking-link-1")) {
      bookingMoved = replaceBookingLinks(s);
      s.migrations.push("booking-link-1");
    }
    // one-time: add the "Book a call" tile to Dispute Hub Blue, unless a link to the team's Calendly is already there
    if (!s.migrations.includes("book-call-1")) {
      const links = (s.workspaces.dhb.links ||= []);
      if (!links.some((l) => l.url?.startsWith(BOOKING_URL))) links.unshift({ ...wsById.dhb.links[0] });
      s.migrations.push("book-call-1");
    }
    // one-time: Julie's to-dos for turning on sync and retiring Netlify (fixed ids, so synced copies don't double them)
    if (!s.migrations.includes("sync-todo-1")) {
      const todo = [
        ["sync-todo-api", "Google Cloud: enable Google Drive API (APIs & Services → Library)"],
        ["sync-todo-origin", "Google Cloud: add https://julieannvirtual-commits.github.io to Authorized JavaScript origins"],
        ["sync-todo-on", "Raven on MacBook: ☁ Sync devices → paste Google client ID → Turn on sync"],
        ["sync-todo-devices", "Turn on sync on the iMac and phone (same Google account)"],
        ["sync-todo-netlify", "Retire Netlify: drag the Raven-retired-netlify folder into Netlify → Deploys"],
      ];
      for (const id of ["dhb", "personal"]) {
        const tasks = (s.workspaces[id].tasks ||= []);
        for (const [tid, text] of todo.slice().reverse()) if (!tasks.some((t) => t.id === tid)) tasks.unshift({ id: tid, text, done: false });
      }
      s.migrations.push("sync-todo-1");
    }
    if (!s.migrations.includes("crm-activity-1")) {
      for (const c of s.crm?.contacts || []) {
        if (c.notes && c.notes.trim()) (c.activity ||= []).push({ id: Math.random().toString(36).slice(2, 10), t: c.created || Date.now(), k: "note", x: c.notes.trim() });
        delete c.notes;
      }
      s.migrations.push("crm-activity-1");
    }
    return { ...base, ...s, settings: { ...base.settings, ...s.settings }, crm: { ...base.crm, ...s.crm }, whatsapp: { ...base.whatsapp, ...s.whatsapp } };
  } catch (e) {
    // Never save over data we couldn't read: keep a copy first, so leads and everything else can be recovered.
    if (raw) {
      try { localStorage.setItem(`${STORE_KEY}.backup-${Date.now()}`, raw); } catch {}
      loadFailed = true;
      console.error("Raven could not read its saved data; a backup was kept", e);
    }
    return defaultState();
  }
}

let state = load();
let warnedFull = false;
let syncQuiet = false; // true while Raven saves a copy it just loaded from Google Drive
const save = () => {
  if (loadFailed) return false; // keep the unreadable data untouched until it is recovered
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    warnedFull = false;
    if (!syncQuiet) sync.changed();
    return true;
  } catch (e) {
    // the browser's storage is full (pictures take the most room)
    if (!warnedFull) toast("Raven's storage in this browser is full, so the last change wasn't saved. Remove some pictures or old campaigns.");
    warnedFull = true;
    return false;
  }
};
setTimeout(() => {
  if (loadFailed) toast("Raven couldn't open your saved data, so it kept it safe and isn't saving changes. Send Claude a screenshot of this before doing anything else.");
  if (!bookingMoved) return;
  save();
  toast(`Updated ${bookingMoved} booking ${bookingMoved === 1 ? "link" : "links"} to ${BOOKING_URL.replace("https://", "")}`);
}, 1200);
const FULL_MSG = "Raven's storage in this browser is full, so that change wasn't saved. Remove some pictures or old campaigns, then try again.";

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 10);
const dayKey = (d = new Date()) => {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
const fmtHM = (ms) => {
  const m = Math.round(ms / 60000);
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};
const fmtHMS = (ms) => {
  const s = Math.floor(ms / 1000);
  const z = (n) => String(n).padStart(2, "0");
  return `${z(Math.floor(s / 3600))}:${z(Math.floor((s % 3600) / 60))}:${z(s % 60)}`;
};
const fmtTime = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const fmtDate = (t) => new Date(t).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const startOfWeek = () => {
  const d = new Date();
  return startOfDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()));
};
const cur = () => wsById[state.active];
const curData = () => state.workspaces[state.active];

function toast(msg, undo) {
  const t = $("toast");
  const hide = () => {
    t.classList.remove("show", "has-action");
    t.querySelector(".toast-undo")?.remove(); // a hidden Undo must never be clickable
  };
  t.replaceChildren(msg);
  if (undo) {
    let used = false;
    t.append(
      el("button", { class: "toast-undo", type: "button", onclick: () => { if (used) return; used = true; hide(); undo(); } }, "Undo"),
    );
  }
  t.classList.toggle("has-action", !!undo);
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(hide, undo ? 6000 : 2400);
}

function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "style") Object.assign(n.style, v);
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) n.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) n.append(c);
  return n;
}

function safeUrl(u) {
  try {
    const p = new URL(u);
    return p.protocol === "https:" || p.protocol === "http:" || p.protocol === "mailto:" ? p.href : null;
  } catch {
    return null;
  }
}

// ---------- Time tracking ----------
function sessionsFor(wsId, from = 0) {
  const list = state.time.sessions.filter((s) => (!wsId || s.ws === wsId) && s.end > from);
  let total = list.reduce((a, s) => a + (s.end - Math.max(s.start, from)), 0);
  const r = state.time.running;
  if (r && (!wsId || r.ws === wsId)) total += Date.now() - Math.max(r.start, from);
  return { list, total };
}

function clockToggle() {
  const r = state.time.running;
  if (r && r.ws === state.active) {
    state.time.sessions.push({ id: uid(), ws: r.ws, start: r.start, end: Date.now(), note: "" });
    state.time.running = null;
    toast(`Clocked out of ${cur().name} · ${fmtHM(Date.now() - r.start)}`);
  } else {
    if (r) {
      state.time.sessions.push({ id: uid(), ws: r.ws, start: r.start, end: Date.now(), note: "" });
      toast(`Clocked out of ${wsById[r.ws].name}, into ${cur().name}`);
    } else toast(`Clocked in to ${cur().name}`);
    state.time.running = { ws: state.active, start: Date.now() };
  }
  save();
  renderAll();
}

function tick() {
  const r = state.time.running;
  const here = r && r.ws === state.active;
  $("clockTimer").textContent = here ? fmtHMS(Date.now() - r.start) : fmtHMS(sessionsFor(state.active, startOfDay()).total);
  $("clockSub").textContent = here
    ? `Clocked in since ${fmtTime(r.start)}`
    : r
      ? `Today's total · clocked in to ${wsById[r.ws].name}`
      : "Today's total · not clocked in";
  $("clockBtn").textContent = here ? "Clock out" : "Clock in";
  $("clockBtn").classList.toggle("running", !!here);
  $("sideRunning").textContent = r ? wsById[r.ws].name : "—";
  $("sideToday").textContent = fmtHM(sessionsFor(null, startOfDay()).total);
}

// ---------- Rendering ----------
function applyTheme() {
  document.documentElement.dataset.theme = state.settings.theme;
  const day = state.settings.theme === "day";
  $("themeBtn").replaceChildren(el("span", { "aria-hidden": "true" }, day ? "🌙" : "☀️"), el("span", { class: "btn-label" }, day ? " Night mode" : " Day mode"));
  $("themeBtn").setAttribute("aria-label", day ? "Night mode" : "Day mode");
}

// Woman with glasses, drawn in the Personal workspace's white and gray.
const AVATAR_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <rect width="40" height="40" fill="#e4e5e7"/>
  <path d="M8 40c1-8 6-12 12-12s11 4 12 12z" fill="#8a8d91"/>
  <path d="M10 22c-1-9 3-15 10-15s11 6 10 15c-1 4-2 7-3 9H13c-1-2-2-5-3-9z" fill="#3b2f2a"/>
  <rect x="17" y="24" width="6" height="6" fill="#e8c4a8"/>
  <ellipse cx="20" cy="19" rx="7" ry="8" fill="#f1d3bb"/>
  <path d="M13 17c1-5 4-7 7-7s6 2 7 7c-3-2-6-3-9-3-2 0-4 1-5 3z" fill="#3b2f2a"/>
  <g fill="none" stroke="#2b2d31" stroke-width="1.2">
    <circle cx="16.8" cy="19.5" r="2.6"/><circle cx="23.2" cy="19.5" r="2.6"/>
    <path d="M19.4 19.3h1.2M14.2 19l-1.3-.6M25.8 19l1.3-.6"/>
  </g>
  <path d="M18.3 24.2q1.7 1.1 3.4 0" fill="none" stroke="#b5735a" stroke-width="1" stroke-linecap="round"/>
</svg>`;

function wsBadge(w) {
  const b = w.badge || {};
  if (b.avatar) {
    const s = el("span", { class: "ws-badge ws-avatar" });
    s.innerHTML = AVATAR_SVG; // fixed markup from this file, never user data
    return s;
  }
  if (b.text) {
    return el("span", { class: `ws-badge${b.text.length > 2 ? " small" : ""}`, style: { background: b.bg, color: b.fg } }, b.text);
  }
  return el("span", { class: "ws-swatch", style: { background: w.colors.a, borderColor: w.colors.b } });
}

function renderNav() {
  const nav = $("wsNav");
  nav.replaceChildren(
    ...WORKSPACES.map((w) =>
      el(
        "button",
        {
          class: `ws-item${w.id === state.active ? " active" : ""}`,
          onclick: () => switchWs(w.id),
          title: w.name,
          "aria-label": w.name,
          "aria-current": w.id === state.active ? "page" : null,
        },
        wsBadge(w),
        state.time.running?.ws === w.id ? el("span", { class: "ws-live", title: "Clocked in" }) : null,
      ),
    ),
  );
}

function renderBanner() {
  const w = cur();
  const root = document.documentElement.style;
  root.setProperty("--ws-a", w.colors.a);
  root.setProperty("--ws-b", w.colors.b);
  root.setProperty("--ws-ink", w.colors.ink);
  root.setProperty("--ws-btn-ink", w.colors.btnInk || w.colors.a);
  if (w.colors.end) root.setProperty("--ws-end", w.colors.end);
  else root.removeProperty("--ws-end");
  $("wsKicker").textContent = w.sub;
  $("wsTitle").textContent = w.name;
  $("todayDate").textContent = new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  $("greeting").textContent = state.settings.name ? `${part}, ${state.settings.name}` : part;
}

function todayHabits() {
  return (state.habits[dayKey()] ||= { devotion: false, verse: "", chapter: false, book: "", steps: "", exercise: "", sleep: "" });
}

function renderHabits() {
  const show = !!cur().habits;
  $("habitsCard").hidden = !show;
  if (!show) return;
  const h = todayHabits();
  $("hDevotion").checked = h.devotion;
  $("hVerse").value = h.verse;
  $("hChapter").checked = h.chapter;
  $("hBook").value = h.book;
  $("hSteps").value = h.steps;
  $("hExercise").value = h.exercise;
  $("hSleep").value = h.sleep;
  updateHabitBars();
  renderWeek();
}

function habitDone(h) {
  if (!h) return [false, false, false, false];
  return [
    !!h.devotion,
    !!h.chapter,
    Number(h.steps) >= state.settings.stepGoal || Number(h.exercise) > 0,
    Number(h.sleep) >= state.settings.sleepGoal - 0.5,
  ];
}

function updateHabitBars() {
  const h = todayHabits();
  const sg = state.settings.stepGoal, sl = state.settings.sleepGoal;
  $("stepsBar").style.width = `${Math.min(100, (Number(h.steps) / sg) * 100 || 0)}%`;
  $("stepsLabel").textContent = `${Number(h.steps || 0).toLocaleString()} / ${sg.toLocaleString()} steps · ${h.exercise || 0} min exercise`;
  $("sleepBar").style.width = `${Math.min(100, (Number(h.sleep) / sl) * 100 || 0)}%`;
  $("sleepLabel").textContent = `${h.sleep || 0} / ${sl} hours`;
  const done = habitDone(h).filter(Boolean).length;
  $("habitScore").textContent = `${done} of 4 done today`;
}

function renderWeek() {
  const strip = $("weekStrip");
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const flags = habitDone(state.habits[dayKey(d)]);
    days.push(
      el(
        "div",
        { class: `day${i === 0 ? " today" : ""}`, title: "Devotion · Chapter · Exercise · Sleep" },
        d.toLocaleDateString([], { weekday: "short" }),
        el("div", { class: "day-dots" }, ...flags.map((f) => el("span", { class: `dot${f ? " on" : ""}` }))),
      ),
    );
  }
  strip.replaceChildren(...days);
}

function renderTasks() {
  const tasks = curData().tasks;
  $("taskCount").textContent = tasks.length ? `${tasks.filter((t) => !t.done).length} open` : "";
  $("taskList").replaceChildren(
    ...tasks.map((t) =>
      el(
        "li",
        { class: t.done ? "done" : "" },
        el("input", {
          type: "checkbox",
          ...(t.done ? { checked: "" } : {}),
          onchange: () => {
            t.done = !t.done;
            save();
            renderTasks();
          },
        }),
        el("span", {}, t.text),
        el("button", {
          class: "x",
          title: "Delete",
          onclick: () => {
            curData().tasks = tasks.filter((x) => x !== t);
            save();
            renderTasks();
          },
        }, "✕"),
      ),
    ),
  );
}

function renderLinks() {
  const links = curData().links;
  $("toolsWs").textContent = cur().name;
  const inboxLinks = inboxesFor(state.active).map((e) =>
    el("a", { class: "qlink inbox", href: inboxUrl(e), target: "_blank", rel: "noopener noreferrer", title: `Open ${e}` }, `✉️ ${e}`),
  );
  const toolLinks = links.map((l) =>
    el("a", { class: "qlink", href: safeUrl(l.url) || "#", target: "_blank", rel: "noopener noreferrer" }, `${l.icon || "🔗"} ${l.label}`),
  );
  $("quickLinks").replaceChildren(
    ...(inboxLinks.length || toolLinks.length
      ? [...inboxLinks, ...toolLinks]
      : [el("p", { class: "muted" }, "No links yet — add your tools in Tools & links.")]),
  );
  $("linkList").replaceChildren(
    ...links.map((l, i) =>
      el(
        "li",
        {},
        el("span", {}, l.icon || "🔗"),
        el("a", { href: safeUrl(l.url) || "#", target: "_blank", rel: "noopener noreferrer" }, l.label),
        el("span", { class: "url" }, l.url),
        el("button", {
          class: "link-btn",
          onclick: () => {
            const url = prompt(`Edit link for “${l.label}”`, l.url);
            if (url === null) return;
            if (!safeUrl(url)) return toast("That doesn't look like a valid link");
            l.url = url;
            save();
            renderLinks();
          },
        }, "Edit"),
        el("button", {
          class: "x",
          title: "Remove",
          onclick: () => {
            links.splice(i, 1);
            save();
            renderLinks();
          },
        }, "✕"),
      ),
    ),
  );
}

function renderStats() {
  const today = sessionsFor(state.active, startOfDay());
  const week = sessionsFor(state.active, startOfWeek());
  $("statToday").textContent = fmtHM(today.total);
  $("statWeek").textContent = fmtHM(week.total);
  $("statSessions").textContent = week.list.length + (state.time.running?.ws === state.active ? 1 : 0);
}

function renderLog() {
  const all = $("timeFilter").value === "all";
  const rows = state.time.sessions
    .filter((s) => all || s.ws === state.active)
    .sort((a, b) => b.start - a.start);
  $("logEmpty").hidden = rows.length > 0;
  $("logBody").replaceChildren(
    ...rows.map((s) => {
      const w = wsById[s.ws] || { name: s.ws, colors: { a: "#ccc", b: "#999" } };
      return el(
        "tr",
        {},
        el("td", {}, el("span", { class: "tag" }, el("i", { style: { background: w.colors.a, borderColor: w.colors.b } }), w.name)),
        el("td", {}, fmtDate(s.start)),
        el("td", {}, fmtTime(s.start)),
        el("td", {}, fmtTime(s.end)),
        el("td", {}, fmtHM(s.end - s.start)),
        el("td", {}, el("input", {
          value: s.note || "",
          placeholder: "Add note",
          onchange: (e) => {
            s.note = e.target.value;
            save();
          },
        })),
        el("td", {}, el("button", {
          class: "x",
          title: "Delete entry",
          onclick: () => {
            if (!confirm("Delete this time entry?")) return;
            state.time.sessions = state.time.sessions.filter((x) => x !== s);
            save();
            renderAll();
          },
        }, "✕")),
      );
    }),
  );
}

function renderChat() {
  const chat = curData().chat;
  $("chatWs").textContent = `· ${cur().name}`;
  const box = $("chat");
  if (!chat.length) {
    box.replaceChildren(
      el("div", { class: "chat-empty" },
        el("div", { class: "big" }, "🪶"),
        el("p", {}, `Hi${state.settings.name ? " " + state.settings.name : ""}, I'm Raven. I know you're in ${cur().name} right now — ask me anything.`)),
    );
  } else {
    box.replaceChildren(...chat.map((m) => el("div", { class: `msg ${m.role}` }, m.content)));
  }
  box.scrollTop = box.scrollHeight;
  $("suggestions").replaceChildren(
    ...cur().suggestions.map((s) => el("button", { class: "chip", type: "button", onclick: () => sendChat(s) }, s)),
  );
  $("chatNotice").textContent = state.settings.apiKey
    ? "Raven uses Claude. Conversations stay in this browser; each workspace has its own."
    : "Add your Anthropic API key in ⚙ Settings to turn Raven on.";
}

function renderAll() {
  applyTheme();
  renderNav();
  renderBanner();
  renderHabits();
  renderTasks();
  renderLinks();
  renderStats();
  renderLog();
  renderChat();
  renderCrm();
  renderWhatsApp();
  if (!cur().whatsapp && $("tab-whatsapp").classList.contains("active")) showTab("dash");
  refreshFiles();
  $("notes").value = curData().notes;
  tick();
}

function showTab(name) {
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${name}`));
  if (name === "assistant") $("chatInput").focus();
}

// ---------- Email ----------
function inboxesFor(wsId) {
  if (wsId === "personal") return state.settings.personalEmail ? [state.settings.personalEmail] : [];
  return wsById[wsId].inboxes || [];
}

function inboxUrl(email) {
  if (state.settings.mailProvider === "outlook") return "https://outlook.office.com/mail/";
  return `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}`;
}

function composeUrl(from, to, subject, body) {
  const e = encodeURIComponent;
  const p = state.settings.mailProvider;
  if (p === "outlook") return `https://outlook.office.com/mail/deeplink/compose?to=${e(to)}&subject=${e(subject)}&body=${e(body)}`;
  if (p === "mailto") return `mailto:${to}?subject=${e(subject)}&body=${e(body)}`;
  return `https://mail.google.com/mail/?authuser=${e(from)}&view=cm&fs=1&to=${e(to)}&su=${e(subject)}&body=${e(body)}`;
}

function toCsv(rows) {
  return rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
}

function parseCsv(text) {
  const rows = [];
  let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') { f += '"'; i++; } else q = false;
      } else f += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(f); f = ""; }
    else if (ch === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
    else if (ch !== "\r") f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

// ---------- CRM (Dispute Hub Blue) ----------
const STAGES = [
  { id: "new", name: "New lead" },
  { id: "contacted", name: "Contacted" },
  { id: "consult", name: "Consultation booked" },
  { id: "proposal", name: "Proposal sent" },
  { id: "won", name: "Signed client", won: true },
  { id: "active", name: "Disputes in progress", won: true },
  { id: "done", name: "Completed", won: true },
  { id: "lost", name: "Lost" },
];
const stageById = Object.fromEntries(STAGES.map((s) => [s.id, s]));
const money = (n) => Number(n || 0).toLocaleString([], { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const firstName = (n) => (n || "").trim().split(/\s+/)[0] || "there";
const crm = () => state.crm;
const isOpen = (c) => !stageById[c.stage]?.won && c.stage !== "lost";
let crmView = "pipeline";
let editingLead = null; // the lead open in the record window (a new one isn't in the list until Save)
let leadIsNew = false;
let actTab = "all";
let actPreset = null;
const selectedLeads = new Set();
const LEAD_TYPES = { direct: "Direct client", referral: "Partner referral", partner: "Partner" };
const STATUSES = { lead: "Lead", active: "Active client", paused: "Paused", nonpay: "Non-payment" };
const CONV_KINDS = { call: "📞 Call", email: "✉️ Email", text: "💬 Text", whatsapp: "🟢 WhatsApp", meeting: "🤝 Meeting", other: "• Other" };
const ACT_ICON = { call: "📞", email: "✉️", text: "💬", whatsapp: "🟢", meeting: "🤝", other: "•", note: "📝", task: "☑️", sys: "•" };
// a lead in a won stage with no status set counts as an active client
const statusOf = (c) => c.status || (stageById[c.stage]?.won ? "active" : "lead");
const isConv = (a) => a.k in CONV_KINDS;
const openTasks = (c) => (c.tasks || []).filter((t) => !t.done);
const lastAct = (c) => (c.activity || []).reduce((m, a) => (a.k !== "sys" && (!m || a.t > m.t) ? a : m), null);
const shortDate = (t) => new Date(t).toLocaleDateString([], { month: "short", day: "numeric" });
const stamp = (t) => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const initials = (n) => (n || "").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

function logAct(c, k, x, extra = {}) {
  (c.activity ||= []).push({ ...(k === "sys" ? {} : { id: uid() }), t: Date.now(), k, x, ...extra });
}

// everyone who has been assigned a lead or logged something, plus you
function reps() {
  const set = new Set();
  if (state.settings.name) set.add(state.settings.name.trim());
  for (const c of crm().contacts) {
    if (c.rep) set.add(c.rep);
    for (const t of c.tasks || []) if (t.rep) set.add(t.rep);
  }
  set.delete("");
  return [...set].sort((a, b) => a.localeCompare(b));
}

function setConsent(list, on) {
  const before = list.map((c) => [c, c.consent, (c.activity || []).length]);
  const changed = list.filter((c) => !!c.consent !== on);
  changed.forEach((c) => {
    c.consent = on;
    logAct(c, "sys", on ? "Opted in to marketing emails" : "Opted out of marketing emails");
  });
  const undo = () => before.forEach(([c, v, n]) => ((c.consent = v), c.activity && (c.activity.length = n)));
  if (!save()) {
    undo();
    renderCrm();
    return toast(FULL_MSG);
  }
  renderCrm();
  const n = list.length;
  if (!n) return;
  toast(n === 1 ? `${list[0].name} ${on ? "opted in" : "opted out"}` : `${n} leads ${on ? "opted in" : "opted out"}`, () => {
    undo();
    save();
    renderCrm();
  });
}
// two-button Opt in / Opt out switch for one lead
const optSwitch = (c) =>
  el(
    "span",
    { class: "opt-switch", role: "group", "aria-label": `Emails for ${c.name}`, onclick: (e) => e.stopPropagation(), onmousedown: (e) => e.stopPropagation() },
    el("button", { type: "button", class: c.consent ? "on in" : "", "aria-pressed": String(!!c.consent), onclick: () => !c.consent && setConsent([c], true) }, "Opt in"),
    el("button", { type: "button", class: c.consent ? "" : "on out", "aria-pressed": String(!c.consent), onclick: () => c.consent && setConsent([c], false) }, "Opt out"),
  );
const typeTag = (c) => (LEAD_TYPES[c.type] ? el("span", { class: `tag-pill ${c.type}` }, LEAD_TYPES[c.type]) : null);
const statusTag = (c, always) => {
  const s = statusOf(c);
  return s === "lead" && !always ? null : el("span", { class: `status-pill ${s}` }, STATUSES[s]);
};
const repChip = (c) => (c.rep ? el("span", { class: "rep-chip", title: `Assigned to ${c.rep}` }, initials(c.rep)) : null);
const selBox = (c) =>
  el("input", {
    type: "checkbox",
    class: "sel-box",
    checked: selectedLeads.has(c.id) ? "" : null,
    "aria-label": `Select ${c.name}`,
    onclick: (e) => e.stopPropagation(),
    onchange: (e) => {
      e.target.checked ? selectedLeads.add(c.id) : selectedLeads.delete(c.id);
      renderKanban();
      renderLeads();
      renderBulk();
    },
  });
let currentCampaign = null;

function renderCrm() {
  const on = !!cur().crm;
  $("crmTabBtn").hidden = !on;
  if (!on) {
    if ($("tab-crm").classList.contains("active")) showTab("dash");
    return;
  }
  document.querySelectorAll("#crmTabs [data-crm]").forEach((b) => b.classList.toggle("active", b.dataset.crm === crmView));
  document.querySelectorAll(".crm-view").forEach((v) => v.classList.toggle("active", v.id === `crm-${crmView}`));
  const ids = new Set(crm().contacts.map((c) => c.id));
  for (const id of selectedLeads) if (!ids.has(id)) selectedLeads.delete(id);
  fillRepSelects();
  renderKanban();
  renderLeads();
  renderBulk();
  renderSales();
  renderEmail();
}

function fillRepSelects() {
  const list = reps();
  const key = list.join("|");
  if (fillRepSelects.key === key) return;
  fillRepSelects.key = key;
  const keep = $("leadRep").value;
  $("leadRep").replaceChildren(el("option", { value: "" }, "All reps"), el("option", { value: "none" }, "No one assigned"), ...list.map((r) => el("option", { value: r }, r)));
  $("leadRep").value = keep;
  $("bulkRep").replaceChildren(el("option", { value: "" }, "Assign…"), ...list.map((r) => el("option", { value: r }, r)), el("option", { value: "-" }, "No one"));
  $("repList").replaceChildren(...list.map((r) => el("option", { value: r })));
}

// the filtered list on the Leads tab
function filteredLeads() {
  const q = $("leadSearch").value.trim().toLowerCase();
  const sf = $("leadStage").value;
  const tf = $("leadType").value;
  const st = $("leadStatus").value;
  const rf = $("leadRep").value;
  return crm().contacts.filter(
    (c) =>
      (!sf || c.stage === sf) &&
      (!tf || (tf === "none" ? !LEAD_TYPES[c.type] : c.type === tf)) &&
      (!st || statusOf(c) === st) &&
      (!rf || (rf === "none" ? !c.rep : c.rep === rf)) &&
      matchQ(c, q),
  );
}
function matchQ(c, q) {
  return !q || [c.name, c.email, c.phone, c.source, c.rep, c.refBy, LEAD_TYPES[c.type] || "", stageById[c.stage]?.name || ""].join(" ").toLowerCase().includes(q);
}
const searchQ = () => $("leadSearch").value.trim().toLowerCase();

// leads shown in the current view: all of them on the pipeline, the filtered list on the Leads tab
const visibleLeads = () => (crmView === "leads" ? filteredLeads() : crm().contacts.filter((c) => matchQ(c, searchQ())));

function renderBulk() {
  const bar = $("bulkBar");
  bar.hidden = !(crmView === "pipeline" || crmView === "leads") || !crm().contacts.length;
  const n = selectedLeads.size;
  const shown = visibleLeads();
  const allOn = shown.length > 0 && shown.every((c) => selectedLeads.has(c.id));
  $("bulkAll").textContent = allOn ? "Unselect all" : `Select all${shown.length !== crm().contacts.length ? " shown" : ""} (${shown.length})`;
  $("bulkCount").textContent = n ? `${n} selected` : "";
  $("bulkActions").hidden = !n;
  bar.classList.toggle("has-sel", n > 0);
}

function bulkApply(fn, msg) {
  const list = crm().contacts.filter((c) => selectedLeads.has(c.id));
  if (!list.length) return;
  const before = list.map((c) => [{ ...c }, (c.activity || []).length]);
  list.forEach(fn);
  if (!save()) {
    list.forEach((c, i) => {
      Object.assign(c, before[i][0]);
      if (c.activity) c.activity.length = before[i][1];
    });
    renderCrm();
    return toast(FULL_MSG);
  }
  renderCrm();
  toast(msg(list.length));
}

function moveStage(c, stage) {
  if (c.stage === stage) return;
  c.stage = stage;
  logAct(c, "sys", `Stage → ${stageById[stage].name}`);
  if (stageById[stage].won && !c.signed) c.signed = dayKey();
  if (stageById[stage].won && (!c.status || c.status === "lead")) c.status = "active";
}
function setStatus(c, s) {
  if (statusOf(c) === s && c.status) return;
  c.status = s;
  logAct(c, "sys", `Status → ${STATUSES[s]}`);
}
function setRep(c, r) {
  if ((c.rep || "") === r) return;
  c.rep = r;
  logAct(c, "sys", r ? `Assigned to ${r}` : "No longer assigned");
}

function setStage(c, stage) {
  if (c.stage === stage) return;
  moveStage(c, stage);
  save();
  renderCrm();
  toast(`${c.name} → ${stageById[stage].name}`);
}

function renderKanban() {
  const today = dayKey();
  $("kanban").replaceChildren(
    ...STAGES.map((st) => {
      const q = searchQ();
      const items = crm().contacts.filter((c) => c.stage === st.id && matchQ(c, q));
      const total = items.reduce((a, c) => a + Number(c.value || 0), 0);
      const colAll = items.length > 0 && items.every((c) => selectedLeads.has(c.id));
      const col = el(
        "div",
        { class: `kcol${st.won ? " won" : ""}${st.id === "lost" ? " lost" : ""}` },
        el(
          "div",
          { class: "khead" },
          el(
            "label",
            { class: "khead-sel" },
            items.length
              ? el("input", {
                  type: "checkbox",
                  class: "sel-box",
                  checked: colAll ? "" : null,
                  "aria-label": `Select everyone in ${st.name}`,
                  onchange: (e) => {
                    items.forEach((c) => (e.target.checked ? selectedLeads.add(c.id) : selectedLeads.delete(c.id)));
                    renderKanban();
                    renderLeads();
                    renderBulk();
                  },
                })
              : null,
            el("strong", {}, st.name),
          ),
          el("span", { class: "muted" }, `${items.length}${total ? ` · ${money(total)}` : ""}`),
        ),
        ...items.map((c) => {
          const due = c.followUp && isOpen(c) ? c.followUp : "";
          const tasks = openTasks(c);
          const lateTask = tasks.some((t) => t.due && t.due < today);
          return el(
            "div",
            {
              class: `kcard${selectedLeads.has(c.id) ? " selected" : ""}`,
              draggable: "true",
              ondragstart: (e) => e.dataTransfer.setData("text/plain", c.id),
              onclick: () => openLead(c),
            },
            el("div", { class: "ktop" }, selBox(c), el("div", { class: "kname" }, c.name), repChip(c)),
            el(
              "div",
              { class: "kmeta" },
              typeTag(c),
              statusTag(c),
              tasks.length ? el("span", { class: `task-badge${lateTask ? " late" : ""}`, title: "Open tasks" }, `☑ ${tasks.length}`) : null,
              optSwitch(c),
            ),
            c.value ? el("div", { class: "muted small" }, money(c.value)) : null,
            due
              ? el("div", { class: `kdue${due < today ? " late" : due === today ? " today" : ""}` },
                  `Follow up ${due === today ? "today" : fmtDate(`${due}T12:00`)}`)
              : null,
          );
        }),
      );
      col.addEventListener("dragover", (e) => {
        e.preventDefault();
        col.classList.add("over");
      });
      col.addEventListener("dragleave", () => col.classList.remove("over"));
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("over");
        const id = e.dataTransfer.getData("text/plain");
        const c = crm().contacts.find((x) => x.id === id);
        // dragging one of several selected cards moves them all
        if (c && selectedLeads.has(id) && selectedLeads.size > 1)
          bulkApply((x) => moveStage(x, st.id), (n) => `${n} leads → ${st.name}`);
        else if (c) setStage(c, st.id);
      });
      return col;
    }),
  );
}

function renderLeads() {
  const today = dayKey();
  const rows = filteredLeads().sort((a, b) => (b.created || 0) - (a.created || 0));
  const all = $("leadAll");
  const on = rows.filter((c) => selectedLeads.has(c.id)).length;
  all.checked = rows.length > 0 && on === rows.length;
  all.indeterminate = on > 0 && on < rows.length;
  $("leadEmpty").hidden = crm().contacts.length > 0;
  $("leadBody").replaceChildren(
    ...rows.map((c) => {
      const last = lastAct(c);
      const tasks = openTasks(c).length;
      return el(
        "tr",
        { class: `clickable${selectedLeads.has(c.id) ? " selected" : ""}`, onclick: () => openLead(c) },
        el("td", { class: "sel-col", onclick: (e) => e.stopPropagation() }, selBox(c)),
        el("td", {}, el("strong", {}, c.name)),
        el("td", {}, typeTag(c)),
        el("td", {}, statusTag(c, true)),
        el("td", {}, c.rep || ""),
        el("td", {}, c.email || "", c.email && c.phone ? el("br") : null, c.phone ? el("span", { class: "muted" }, c.phone) : null),
        el("td", {}, el("span", { class: `pill ${c.stage}` }, stageById[c.stage]?.name || c.stage)),
        el(
          "td",
          { class: "muted small" },
          last ? `${shortDate(last.t)} · ${last.k === "note" ? "Note" : last.k === "task" ? "Task" : (CONV_KINDS[last.k] || "").replace(/^\S+\s/, "")}${last.d === "in" ? " (reply)" : ""}` : "",
          tasks ? el("div", {}, `${tasks} open task${tasks === 1 ? "" : "s"}`) : null,
        ),
        el("td", { class: c.followUp && isOpen(c) && c.followUp < today ? "late" : "" }, c.followUp || ""),
        el("td", {}, optSwitch(c)),
      );
    }),
  );
}

// ---- task times and reminders ----
const REMIND_MIN = 10;
const taskWhen = (t) => new Date(`${t.due}T${t.time}`).getTime();
const reminderAt = (t) => taskWhen(t) - REMIND_MIN * 60000;

function askNotifyPermission() {
  if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
}
async function notify(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return false;
  try {
    // phones only show notifications through the service worker
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg) await reg.showNotification(title, { body, icon: "icons/icon-192.png", tag: title + body });
    else new Notification(title, { body, icon: "icons/icon-192.png" });
    return true;
  } catch {
    return false;
  }
}
function checkTaskReminders() {
  const now = Date.now();
  let changed = false;
  for (const c of crm().contacts) {
    for (const t of c.tasks || []) {
      if (t.done || !t.time || !t.due || t.reminded) continue;
      const when = taskWhen(t);
      if (now < when - REMIND_MIN * 60000) continue;
      t.reminded = true;
      changed = true;
      if (now > when + 60 * 60000) continue; // more than an hour past: no reminder
      const mins = Math.max(0, Math.round((when - now) / 60000));
      const head = `Task ${mins ? `in ${mins} min` : "now"} · ${c.name}`;
      const body = `${t.x} at ${fmtTime(when)}${t.rep ? ` (${t.rep})` : ""}`;
      notify(head, body);
      toast(`🔔 ${head}: ${body}`);
      try {
        const a = new AudioContext(), o = a.createOscillator(), g = a.createGain();
        o.connect(g).connect(a.destination);
        g.gain.value = 0.08;
        o.start();
        o.stop(a.currentTime + 0.35);
      } catch {}
    }
  }
  if (changed) save();
}

// ---- lead record ----

function openLead(c, opts = {}) {
  leadIsNew = !c;
  editingLead = c || { id: uid(), created: Date.now(), activity: [], tasks: [] };
  actTab = opts.tab || "all";
  actPreset = opts.preset || null;
  const l = editingLead;
  $("leadDlgTitle").textContent = c ? c.name : "New lead";
  $("lName").value = l.name || "";
  $("lPhone").value = l.phone || "";
  $("lEmail").value = l.email || "";
  $("lStageSel").value = l.stage || "new";
  $("lStatus").value = c ? statusOf(l) : "lead";
  $("lType").value = l.type || "";
  $("lRefBy").value = l.refBy || "";
  $("lRep").value = l.rep || "";
  $("lValue").value = l.value || "";
  $("lSource").value = l.source || "";
  $("lFollow").value = l.followUp || "";
  $("lConsent").checked = !!l.consent;
  $("lDelete").hidden = !c;
  $("lEmailBtn").hidden = !l.email;
  fillRepSelects.key = null;
  fillRepSelects();
  $("partnerList").replaceChildren(...crm().contacts.filter((x) => x.type === "partner").map((x) => el("option", { value: x.name })));
  renderLeadHead();
  renderActivity();
  leadSnapAtOpen = leadSnap();
  $("leadDlg").returnValue = "";
  $("leadDlg").showModal();
  if (state.settings.googleClientId) gmail.preload();
  if (opts.preset) $("actText")?.focus();
}

// what the form holds, to tell whether anything changed since it opened
let leadSnapAtOpen = "";
const LEAD_FIELDS = ["lName", "lPhone", "lEmail", "lStageSel", "lStatus", "lType", "lRefBy", "lRep", "lValue", "lSource", "lFollow"];
const leadSnap = () => JSON.stringify([...LEAD_FIELDS.map((id) => $(id).value), $("lConsent").checked]);

function renderLeadHead() {
  const stage = $("lStageSel").value;
  const idx = STAGES.findIndex((s) => s.id === stage);
  $("lStages").replaceChildren(
    ...STAGES.map((s, i) =>
      el(
        "button",
        {
          type: "button",
          class: `stage-step${s.id === stage ? " on" : ""}${i < idx && s.id !== "lost" && stage !== "lost" ? " past" : ""}${s.won ? " won" : ""}${s.id === "lost" ? " lost" : ""}`,
          "aria-pressed": String(s.id === stage),
          onclick: () => {
            $("lStageSel").value = s.id;
            if (s.won && $("lStatus").value === "lead") $("lStatus").value = "active";
            renderLeadHead();
          },
        },
        s.name,
      ),
    ),
  );
  $("lRefWrap").hidden = $("lType").value !== "referral";
  const on = $("lConsent").checked;
  $("lOpt").replaceChildren(
    el(
      "span",
      { class: "opt-switch", role: "group", "aria-label": "Marketing emails" },
      el("button", { type: "button", class: on ? "on in" : "", "aria-pressed": String(on), onclick: () => (($("lConsent").checked = true), renderLeadHead()) }, "Opt in"),
      el("button", { type: "button", class: on ? "" : "on out", "aria-pressed": String(!on), onclick: () => (($("lConsent").checked = false), renderLeadHead()) }, "Opt out"),
    ),
  );
  const l = { stage, status: $("lStatus").value, type: $("lType").value };
  $("lPills").replaceChildren(...[typeTag(l), statusTag(l, true)].filter(Boolean));
}

// changes in the activity panel are kept at once for a saved lead; a new lead keeps them until Save
function commitActivity(msg) {
  if (!leadIsNew) {
    if (!save()) return toast(FULL_MSG), false;
    renderCrm();
  }
  renderActivity();
  if (msg) toast(msg);
  return true;
}

function byInput() {
  return el("input", { id: "actBy", list: "repList", placeholder: "By", value: crm().lastBy || state.settings.name || "", "aria-label": "Logged by" });
}
function rememberBy() {
  const by = $("actBy")?.value.trim() || "";
  crm().lastBy = by;
  return by;
}
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

function renderActivity() {
  const c = editingLead;
  document.querySelectorAll("#actTabs [data-act]").forEach((b) => {
    b.classList.toggle("active", b.dataset.act === actTab);
    b.setAttribute("aria-selected", String(b.dataset.act === actTab));
  });
  const counts = { conv: (c.activity || []).filter(isConv).length, tasks: openTasks(c).length, notes: (c.activity || []).filter((a) => a.k === "note").length };
  document.querySelectorAll("#actTabs [data-act]").forEach((b) => {
    const n = counts[b.dataset.act];
    b.dataset.count = n ? String(n) : "";
  });
  const form = $("actForm");
  const list = $("actList");

  if (actTab === "conv") {
    const p = actPreset || {};
    actPreset = null;
    const kind = el("select", { id: "actKind", "aria-label": "Type" }, ...Object.entries(CONV_KINDS).map(([k, v]) => el("option", { value: k }, v)));
    kind.value = p.kind || "call";
    const dir = el("select", { id: "actDir", "aria-label": "Direction" }, el("option", { value: "out" }, "We reached out"), el("option", { value: "in" }, "They replied / reached us"));
    dir.value = p.dir || "out";
    const when = el("input", { id: "actWhen", type: "datetime-local", value: nowLocal(), "aria-label": "When" });
    const text = el("textarea", { id: "actText", rows: "3", placeholder: p.dir === "in" ? "Paste or sum up their reply…" : "What was said, what's next…" });
    const subject = el("input", { id: "actSubject", placeholder: "Subject", "aria-label": "Subject" });
    const sendBtn = el("button", { type: "button", class: "btn accent", id: "actSend", onclick: sendLeadEmail }, "Send with Gmail");
    const addBtn = el("button", { type: "button", class: "btn accent", id: "actAdd", onclick: addConversation }, "Add");
    const sync = () => {
      const emailOut = kind.value === "email" && dir.value === "out" && !!$("lEmail").value.trim();
      subject.hidden = !emailOut;
      sendBtn.hidden = !emailOut;
      addBtn.textContent = emailOut ? "Log only" : "Add";
      addBtn.className = emailOut ? "btn ghost" : "btn accent";
      when.hidden = emailOut;
      text.placeholder = emailOut ? "Write your email…" : dir.value === "in" ? "Paste or sum up their reply…" : "What was said, what's next…";
    };
    kind.onchange = sync;
    dir.onchange = sync;
    form.replaceChildren(el("div", { class: "act-row" }, kind, dir), subject, text, el("div", { class: "act-row" }, when, byInput(), addBtn, sendBtn));
    sync();
    if (p.camp) form.dataset.camp = p.camp;
    else delete form.dataset.camp;
  } else if (actTab === "tasks") {
    form.replaceChildren(
      el("input", { id: "actText", placeholder: "New task, e.g. Send the agreement", onkeydown: (e) => e.key === "Enter" && (e.preventDefault(), addTask()) }),
      el(
        "div",
        { class: "act-row" },
        el("input", { id: "actDue", type: "date", "aria-label": "Due date" }),
        el("input", { id: "actTime", type: "time", class: "task-time", "aria-label": "Time", title: "Time (you get a reminder 10 minutes before)" }),
        el("input", { id: "actBy", list: "repList", placeholder: "For who", value: c.rep || crm().lastBy || state.settings.name || "", "aria-label": "Task for" }),
        el("button", { type: "button", class: "btn accent", onclick: addTask }, "Add task"),
      ),
    );
  } else if (actTab === "notes") {
    form.replaceChildren(
      el("textarea", { id: "actText", rows: "3", placeholder: "Write a note…" }),
      el("div", { class: "act-row" }, byInput(), el("button", { type: "button", class: "btn accent", onclick: addNote }, "Add note")),
    );
  } else form.replaceChildren();

  if (actTab === "tasks") {
    const tasks = [...(c.tasks || [])].sort((a, b) => a.done - b.done || `${a.due || "9"} ${a.time || "99"}`.localeCompare(`${b.due || "9"} ${b.time || "99"}`));
    const today = dayKey();
    list.replaceChildren(
      ...(tasks.length
        ? tasks.map((t) =>
            el(
              "li",
              { class: `task-item${t.done ? " done" : ""}` },
              el("input", { type: "checkbox", class: "sel-box", checked: t.done ? "" : null, "aria-label": `Done: ${t.x}`, onchange: (e) => toggleTask(t, e.target.checked) }),
              el(
                "div",
                { class: "act-body" },
                el("div", {}, t.x),
                el(
                  "div",
                  { class: "act-meta" },
                  t.due ? el("span", { class: !t.done && (t.time ? taskWhen(t) < Date.now() : t.due < today) ? "late" : !t.done && t.due === today ? "today" : "" }, `Due ${t.due === today ? "today" : fmtDate(`${t.due}T12:00`)}${t.time ? ` at ${fmtTime(taskWhen(t))}` : ""}`) : null,
                  t.time && !t.done ? el("span", { title: "Reminder 10 minutes before" }, `🔔 ${fmtTime(reminderAt(t))}`) : null,
                  t.rep ? el("span", {}, t.rep) : null,
                  t.done && t.doneAt ? el("span", {}, `Done ${shortDate(t.doneAt)}`) : null,
                ),
              ),
              el("button", { type: "button", class: "x", title: "Delete task", onclick: () => removeTask(t) }, "✕"),
            ),
          )
        : [el("li", { class: "muted small empty" }, "No tasks yet.")]),
    );
    return;
  }

  const items = [...(c.activity || [])]
    .filter((a) => (actTab === "conv" ? isConv(a) : actTab === "notes" ? a.k === "note" : true))
    .sort((a, b) => b.t - a.t);
  list.replaceChildren(
    ...(items.length
      ? items.map((a) =>
          el(
            "li",
            { class: `act-item k-${a.k}${a.d === "in" ? " in" : ""}` },
            el("span", { class: "act-icon", "aria-hidden": "true" }, ACT_ICON[a.k] || "•"),
            el(
              "div",
              { class: "act-body" },
              el(
                "div",
                { class: "act-meta" },
                el("strong", {}, a.k === "note" ? "Note" : a.k === "sys" ? "Update" : a.k === "task" ? "Task" : CONV_KINDS[a.k].replace(/^\S+\s/, "")),
                isConv(a) ? el("span", { class: `dir ${a.d === "in" ? "in" : "out"}` }, a.d === "in" ? "Replied" : "Sent") : null,
                el("span", {}, stamp(a.t)),
                a.by ? el("span", {}, a.by) : null,
              ),
              a.x ? el("div", { class: "act-text" }, a.x) : null,
              a.th ? el("a", { class: "small", href: `https://mail.google.com/mail/u/0/#all/${a.th}`, target: "_blank", rel: "noopener" }, "Open in Gmail") : null,
            ),
            a.id && a.k !== "task" ? el("button", { type: "button", class: "x", title: "Delete", onclick: () => removeAct(a) }, "✕") : null,
          ),
        )
      : [el("li", { class: "muted small empty" }, actTab === "conv" ? "No conversations yet." : actTab === "notes" ? "No notes yet." : "Nothing yet.")]),
  );
}

function addConversation() {
  const x = $("actText").value.trim();
  if (!x) return $("actText").focus();
  const when = $("actWhen").value ? new Date($("actWhen").value).getTime() : Date.now();
  const camp = $("actForm").dataset.camp;
  logAct(editingLead, $("actKind").value, x, { d: $("actDir").value, by: rememberBy(), t: when, ...(camp ? { camp } : {}) });
  if (camp) renderCampaigns();
  commitActivity($("actDir").value === "in" ? "Reply saved" : "Conversation saved");
}
async function sendLeadEmail() {
  const to = $("lEmail").value.trim();
  const subject = $("actSubject").value.trim();
  const x = $("actText").value.trim();
  if (!subject) return $("actSubject").focus();
  if (!x) return $("actText").focus();
  const btn = $("actSend");
  const showErr = (msg) => {
    let p = $("actErr");
    if (!p) {
      p = el("p", { id: "actErr", class: "act-err", role: "alert" });
      $("actForm").append(p);
    }
    p.textContent = msg;
  };
  $("actErr")?.remove();
  if (!(await ensureGmail(showErr))) return;
  btn.disabled = true;
  btn.textContent = "Sending…";
  try {
    const html = emailHtml(textToHtml(x), "");
    const r = await gmail.send({ to, subject, html, text: x });
    logAct(editingLead, "email", `${subject}\n\n${x}`, { d: "out", by: rememberBy(), th: r.threadId, gm: r.id });
    commitActivity(`Email sent to ${firstName($("lName").value)}`);
  } catch (err) {
    showErr(gmail.explain(err));
    btn.disabled = false;
    btn.textContent = "Send with Gmail";
  }
}

function addNote() {
  const x = $("actText").value.trim();
  if (!x) return $("actText").focus();
  logAct(editingLead, "note", x, { by: rememberBy() });
  commitActivity("Note saved");
}
function addTask() {
  const x = $("actText").value.trim();
  if (!x) return $("actText").focus();
  let due = $("actDue").value;
  const time = $("actTime").value;
  if (time && !due) due = dayKey();
  (editingLead.tasks ||= []).push({ id: uid(), t: Date.now(), x, due, time, rep: $("actBy").value.trim(), done: false });
  if (time) askNotifyPermission();
  commitActivity(time ? `Task added. Reminder at ${fmtTime(reminderAt({ due, time }))}` : "Task added");
}
function toggleTask(t, done) {
  t.done = done;
  t.doneAt = done ? Date.now() : null;
  if (done) logAct(editingLead, "task", `Done: ${t.x}`, t.rep ? { by: t.rep } : {});
  commitActivity();
}
function removeTask(t) {
  editingLead.tasks = editingLead.tasks.filter((x) => x !== t);
  commitActivity("Task deleted");
}
function removeAct(a) {
  editingLead.activity = editingLead.activity.filter((x) => x !== a);
  commitActivity("Deleted");
}

function saveLeadFromDialog() {
  const l = editingLead;
  const name = $("lName").value.trim();
  if (!name || !l) return;
  Object.assign(l, {
    name,
    phone: $("lPhone").value.trim(),
    email: $("lEmail").value.trim(),
    type: $("lType").value,
    refBy: $("lType").value === "referral" ? $("lRefBy").value.trim() : "",
    value: $("lValue").value ? Number($("lValue").value) : "",
    source: $("lSource").value.trim(),
    followUp: $("lFollow").value,
  });
  if (leadIsNew) {
    l.stage = $("lStageSel").value;
    l.status = $("lStatus").value;
    l.rep = $("lRep").value.trim();
    l.consent = $("lConsent").checked;
    l.signed = stageById[l.stage].won ? dayKey() : "";
    logAct(l, "sys", "Lead added");
    crm().contacts.push(l);
  } else {
    moveStage(l, $("lStageSel").value);
    setStatus(l, $("lStatus").value);
    setRep(l, $("lRep").value.trim());
    if (!!l.consent !== $("lConsent").checked) {
      l.consent = $("lConsent").checked;
      logAct(l, "sys", l.consent ? "Opted in to marketing emails" : "Opted out of marketing emails");
    }
  }
  if (!save()) return toast(FULL_MSG);
  renderCrm();
  toast(`Saved ${name}`);
}

function renderSales() {
  const all = crm().contacts;
  const won = all.filter((c) => stageById[c.stage]?.won);
  const open = all.filter(isOpen);
  const lost = all.filter((c) => c.stage === "lost");
  const month = dayKey().slice(0, 7);
  const year = dayKey().slice(0, 4);
  const sum = (a) => a.reduce((t, c) => t + Number(c.value || 0), 0);
  const thisMonth = won.filter((c) => (c.signed || "").startsWith(month));
  const thisYear = won.filter((c) => (c.signed || "").startsWith(year));
  const decided = won.length + lost.length;
  const tiles = [
    [money(sum(thisMonth)), `Sales this month · ${thisMonth.length} client${thisMonth.length === 1 ? "" : "s"}`],
    [money(sum(thisYear)), `Sales this year · ${thisYear.length} client${thisYear.length === 1 ? "" : "s"}`],
    [money(sum(open)), `Open pipeline · ${open.length} lead${open.length === 1 ? "" : "s"}`],
    [decided ? `${Math.round((won.length / decided) * 100)}%` : "—", "Close rate (signed vs. lost)"],
  ];
  $("salesStats").replaceChildren(
    ...tiles.map(([n, l]) => el("div", { class: "card tile" }, el("div", { class: "stat-num" }, n), el("div", { class: "muted small" }, l))),
  );
  const rows = [...won].sort((a, b) => (b.signed || "").localeCompare(a.signed || ""));
  $("salesEmpty").hidden = rows.length > 0;
  $("salesBody").replaceChildren(
    ...rows.map((c) =>
      el(
        "tr",
        { class: "clickable", onclick: () => openLead(c) },
        el("td", {}, el("strong", {}, c.name)),
        el("td", {}, c.signed ? fmtDate(`${c.signed}T12:00`) : ""),
        el("td", {}, el("span", { class: `pill ${c.stage}` }, stageById[c.stage].name)),
        el("td", {}, c.value ? money(c.value) : ""),
      ),
    ),
  );
}

// Email marketing
// everyone with an email in the chosen stage and tag (before the opt-in check)
const matchType = (c, t) => !t || (t === "clients" ? c.type === "direct" || c.type === "referral" : c.type === t);
const AUDIENCE_NAMES = { clients: ["client", "clients"], direct: ["direct client", "direct clients"], referral: ["partner referral", "partner referrals"], partner: ["partner", "partners"] };
function inAudienceGroup(c) {
  const a = $("cAudience").value || "all";
  const st = $("cStatus").value;
  return c.email && (a === "all" || c.stage === a) && matchType(c, $("cType").value) && (!st || statusOf(c) === st);
}

function audience() {
  return crm().contacts.filter((c) => c.consent && inAudienceGroup(c));
}
const mergeText = (t, c) => t.replaceAll("{first_name}", firstName(c?.name)).replaceAll("{name}", c?.name || "there");
const mergeHtml = (h, c) => h.replaceAll("{first_name}", escapeHtml(firstName(c?.name))).replaceAll("{name}", escapeHtml(c?.name || "there"));
let bodyEditor; // the formatted message editor, made in init
let draftImages = []; // pictures given to Raven for the draft: { src, alt, width }

function renderDraftImages() {
  $("cDraftImgHint").hidden = !draftImages.length;
  $("cDraftImgs").replaceChildren(
    ...draftImages.map((im, i) => {
      const alt = el("input", { value: im.alt || "", placeholder: "What is this picture? e.g. our logo", "aria-label": `Description of picture ${i + 1}` });
      alt.oninput = () => (im.alt = alt.value);
      return el("li", {},
        el("img", { src: im.src, alt: "" }),
        el("span", { class: "muted small" }, `${i + 1}`),
        alt,
        el("button", { class: "btn ghost", type: "button", title: "Put this picture in the message where the cursor is", onclick: () => bodyEditor.insertImage(im) }, "Insert"),
        el("button", { class: "x", type: "button", title: "Remove picture", onclick: () => { draftImages.splice(i, 1); renderDraftImages(); } }, "✕"));
    }),
  );
}

// Puts a formatted email on the clipboard (with a plain text copy for apps that can't take formatting)
async function copyRich(html) {
  const text = htmlToText(html);
  if (window.ClipboardItem && navigator.clipboard?.write) {
    await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
    return true;
  }
  // older browsers: copy a selection of the rendered email
  const box = el("div", { style: { position: "fixed", left: "-9999px", top: "0" } });
  box.innerHTML = html;
  document.body.append(box);
  const r = document.createRange();
  r.selectNodeContents(box);
  const sel = getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
  const ok = document.execCommand("copy");
  sel.removeAllRanges();
  box.remove();
  return ok;
}

function defaultFooter() {
  return `—\nDispute Hub Blue\n${state.settings.address || "[Add your business mailing address in Gmail setup]"}\nDon't want these emails? Reply UNSUBSCRIBE and we'll take you off the list.`;
}

function updateCount() {
  const a = $("cAudience").value || "all";
  const t = $("cType").value;
  const st = $("cStatus").value;
  const inGroup = crm().contacts.filter(inAudienceGroup).length;
  const n = audience().length;
  const untagged = t ? crm().contacts.filter((c) => c.email && c.consent && (a === "all" || c.stage === a) && (!st || statusOf(c) === st) && !LEAD_TYPES[c.type]).length : 0;
  const leftOut = crm().contacts.filter((c) => inAudienceGroup(c) && !c.consent);
  const fix = $("cOptInAll");
  fix.hidden = !leftOut.length;
  fix.textContent = `✓ Opt in these ${leftOut.length}`;
  fix.onclick = () => setConsent(leftOut, true);
  $("cCount").textContent =
    `${n} ${(AUDIENCE_NAMES[t] || ["recipient", "recipients"])[n === 1 ? 0 : 1]} who opted in` +
    (inGroup > n ? ` · ${inGroup - n} without opt-in left out` : "") +
    (untagged ? ` · ${untagged} untagged lead${untagged === 1 ? "" : "s"} not included (tag them in Leads)` : "");
}

function renderEmail() {
  renderGmailBar();
  if (gmail.isConnected() && Date.now() - (crm().gmailChecked || 0) > 10 * 60_000) checkReplies(true);
  const inboxes = inboxesFor("dhb");
  const fromSel = $("cFrom");
  if (fromSel.options.length !== inboxes.length) {
    const keep = fromSel.value;
    fromSel.replaceChildren(...inboxes.map((e) => el("option", { value: e }, e)));
    if (inboxes.includes(keep)) fromSel.value = keep;
  }
  if (!$("cFooter").value) $("cFooter").value = defaultFooter();
  updateCount();
  renderCampaigns();
}

// ---- Gmail ----
// report: where to show a problem (the contact window shows it inside the window, where it can be read)
async function ensureGmail(report = toast) {
  if (gmail.isConnected()) return true;
  if (!state.settings.googleClientId) {
    $("gmailSetup").open = true;
    report("Add your Google client ID first: Dispute Hub Blue → CRM → Email marketing → Gmail setup, then Save.");
    return false;
  }
  try {
    const who = await gmail.connect(state.settings.googleClientId);
    crm().gmailAccount = who;
    save();
    renderGmailBar();
    toast(`Gmail connected: ${who}`);
    checkReplies(true);
    return true;
  } catch (err) {
    report(gmail.explain(err));
    return false;
  }
}

function renderGmailBar() {
  const bar = $("gmailBar");
  if (!bar) return;
  if (gmail.isConnected())
    bar.replaceChildren(
      el("span", { class: "gmail-on" }, `✓ Gmail: ${gmail.address()}`),
      el("button", { type: "button", class: "btn ghost", onclick: () => checkReplies(false) }, "Check replies"),
      el("button", { type: "button", class: "link-btn", onclick: () => (gmail.disconnect(), renderGmailBar(), toast("Gmail disconnected")) }, "Disconnect"),
    );
  else bar.replaceChildren(...[el("button", { type: "button", class: "btn gmail-btn", onclick: ensureGmail }, "Connect Gmail"), crm().gmailAccount ? el("span", { class: "muted small" }, crm().gmailAccount) : null].filter(Boolean));
}

let checking = false;
async function checkReplies(quiet) {
  if (!gmail.isConnected()) return quiet ? null : ensureGmail();
  if (checking) return;
  checking = true;
  try {
    const since = (crm().gmailChecked || Date.now() - 14 * 864e5) - 5 * 60_000;
    const msgs = await gmail.inboxSince(since);
    const byEmail = new Map();
    const seen = new Set();
    const threadCamp = new Map();
    for (const c of crm().contacts) {
      if (c.email && !byEmail.has(c.email.toLowerCase())) byEmail.set(c.email.toLowerCase(), c);
      for (const a of c.activity || []) {
        if (a.gm) seen.add(a.gm);
        if (a.th && a.camp) threadCamp.set(a.th, a.camp);
      }
    }
    let n = 0, out = 0;
    for (const m of msgs) {
      const c = byEmail.get(gmail.emailOf(m.from));
      if (!c || seen.has(m.id)) continue;
      const camp = threadCamp.get(m.threadId);
      logAct(c, "email", [m.subject, m.snippet].filter(Boolean).join("\n"), { d: "in", gm: m.id, th: m.threadId, t: m.t, ...(camp ? { camp } : {}) });
      seen.add(m.id);
      n++;
      if (c.consent && /\bunsubscribe\b|\bremove me\b|\bopt[ -]?out\b/i.test(`${m.subject} ${m.snippet}`)) {
        c.consent = false;
        logAct(c, "sys", "Opted out of marketing emails (asked by email)");
        out++;
      }
    }
    crm().gmailChecked = Date.now();
    if (!save()) return toast(FULL_MSG);
    renderCrm();
    renderCampaigns();
    if (n || !quiet) toast(n ? `${n} new repl${n === 1 ? "y" : "ies"} saved to your leads${out ? ` · ${out} asked to unsubscribe and ${out === 1 ? "was" : "were"} opted out` : ""}` : "No new replies from your leads");
  } catch (err) {
    if (!quiet) toast(err.message);
  } finally {
    checking = false;
  }
}

let campaignRun = null; // { stop: boolean } while a campaign is going out
async function sendCampaign(camp, list, report) {
  if (!(await ensureGmail())) return;
  const todo = list.filter((c) => !camp.sent.includes(c.id));
  if (!todo.length) return toast("Everyone in this list already got it");
  campaignRun = { stop: false };
  let done = 0;
  try {
    for (const c of todo) {
      if (campaignRun.stop) break;
      const html = emailHtml(mergeHtml(camp.bodyHtml || textToHtml(camp.body), c), camp.footer);
      const r = await gmail.send({ to: c.email, subject: mergeText(camp.subject, c), html, text: htmlToText(html) });
      camp.sent.push(c.id);
      logAct(c, "email", `Campaign email: "${mergeText(camp.subject, c)}"`, { d: "out", camp: camp.id, th: r.threadId, gm: r.id });
      done++;
      report(done, todo.length, c);
      if (done % 10 === 0) save();
      await new Promise((ok) => setTimeout(ok, 1100)); // about 50 a minute, gentle on Gmail's limits
    }
    toast(campaignRun.stop ? `Stopped after ${done}. Click Send again to continue.` : `Sent to ${done} ${done === 1 ? "person" : "people"}`);
  } catch (err) {
    toast(`${err.message}${done ? ` (${done} sent before that)` : ""}`);
  } finally {
    campaignRun = null;
    save();
    renderCampaigns();
    renderLeads();
    report(done, todo.length, null, true);
  }
}

const repliesTo = (camp) => crm().contacts.filter((c) => (c.activity || []).some((a) => a.camp === camp.id && a.d === "in")).length;

function renderCampaigns() {
  const list = crm().campaigns;
  $("campaignEmpty").hidden = list.length > 0;
  $("campaignList").replaceChildren(
    ...list.map((c) =>
      el(
        "li",
        {},
        el("span", { class: "url" }, el("strong", {}, c.name), el("br"), el("small", { class: "muted" }, `${c.sent.length} sent${repliesTo(c) ? ` · ${repliesTo(c)} replied` : ""} · updated ${fmtDate(c.updated)}`)),
        el("button", { class: "link-btn", type: "button", onclick: () => loadCampaign(c) }, "Open"),
        el("button", {
          class: "x",
          type: "button",
          title: "Delete campaign",
          onclick: () => {
            if (!confirm(`Delete the campaign “${c.name}”?`)) return;
            crm().campaigns = list.filter((x) => x !== c);
            if (currentCampaign === c.id) loadCampaign(null);
            save();
            renderCampaigns();
          },
        }, "✕"),
      ),
    ),
  );
}

function loadCampaign(c) {
  currentCampaign = c?.id || null;
  $("cTitle").textContent = c ? c.name : "New campaign";
  $("cName").value = c?.name || "";
  if (c?.from) $("cFrom").value = c.from;
  $("cAudience").value = c?.audience || "all";
  $("cType").value = c?.type || "";
  $("cStatus").value = c?.status || "";
  $("cSubject").value = c?.subject || "";
  bodyEditor.setHtml(c?.bodyHtml || textToHtml(c?.body || ""));
  draftImages = (c?.images || []).map((im) => ({ ...im }));
  renderDraftImages();
  $("cFooter").value = c?.footer || defaultFooter();
  $("cDraftPrompt").value = "";
  $("sendList").replaceChildren();
  updateCount();
}

function saveCampaign(quiet) {
  let c = crm().campaigns.find((x) => x.id === currentCampaign);
  if (!c) {
    c = { id: uid(), created: Date.now(), sent: [] };
    crm().campaigns.unshift(c);
    currentCampaign = c.id;
  }
  Object.assign(c, {
    name: $("cName").value.trim() || $("cSubject").value.trim() || "Untitled campaign",
    from: $("cFrom").value,
    audience: $("cAudience").value,
    type: $("cType").value,
    status: $("cStatus").value,
    subject: $("cSubject").value,
    bodyHtml: bodyEditor.getHtml(),
    images: draftImages.map((im) => ({ ...im })),
    body: htmlToText(bodyEditor.getHtml()),
    footer: $("cFooter").value,
    updated: Date.now(),
  });
  $("cTitle").textContent = c.name;
  save();
  renderCampaigns();
  if (!quiet) toast("Campaign saved");
  return c;
}

function prepareSend() {
  if (!$("cSubject").value.trim() || bodyEditor.isEmpty()) return toast("Add a subject and message first");
  const list = audience();
  if (!list.length) return toast("No one in this group has opted in to emails yet");
  const camp = saveCampaign(true);
  if (gmail.isConnected() || state.settings.googleClientId) return prepareGmailSend(camp, list);
  $("sendList").replaceChildren(
    el("li", { class: "muted small" }, "Click Open email for each person. Raven copies their formatted, personalized email and opens a new email to them: click in the message area, paste (Ctrl+V, or ⌘V on a Mac), check it, then press Send."),
    ...list.map((c) => {
      const done = camp.sent.includes(c.id);
      const btn = el("button", { class: "btn ghost", type: "button" }, done ? "Opened ✓" : "Open email");
      const replied = () => (c.activity || []).some((a) => a.camp === camp.id && a.d === "in");
      const reply = el(
        "button",
        { class: "link-btn", type: "button", onclick: () => openLead(c, { tab: "conv", preset: { kind: "email", dir: "in", camp: camp.id } }) },
        replied() ? "Replied ✓" : "Log reply",
      );
      const li = el("li", { class: done ? "done" : "" }, el("span", {}, `${c.name} · ${c.email}`), reply, btn);
      btn.onclick = async () => {
        const html = emailHtml(mergeHtml(camp.bodyHtml || textToHtml(camp.body), c), camp.footer);
        let copied = false;
        try { copied = await copyRich(html); } catch {}
        // with the formatted email on the clipboard, open a blank message to paste it into;
        // if copying isn't allowed, fall back to the plain text version in the email itself
        const body = copied ? "" : `${htmlToText(html)}`;
        window.open(composeUrl(camp.from, c.email, mergeText(camp.subject, c), body), "_blank", "noopener");
        toast(copied ? `Formatted email for ${firstName(c.name)} copied. Paste it into the message.` : "Couldn't copy the formatting, so the email opened as plain text.");
        if (!camp.sent.includes(c.id)) {
          camp.sent.push(c.id);
          logAct(c, "email", `Campaign email: "${mergeText(camp.subject, c)}"`, { d: "out", camp: camp.id });
        }
        save();
        li.classList.add("done");
        btn.textContent = "Opened ✓";
        renderCampaigns();
      };
      return li;
    }),
  );
}

function prepareGmailSend(camp, list) {
  const left = () => list.filter((c) => !camp.sent.includes(c.id)).length;
  const status = el("span", { class: "send-status", "aria-live": "polite" });
  const go = el("button", { type: "button", class: "btn accent" });
  const stop = el("button", { type: "button", class: "btn ghost", hidden: "", onclick: () => campaignRun && (campaignRun.stop = true) }, "Stop");
  const bar = el("div", { class: "send-progress" }, el("i"));
  const label = () => {
    const n = left();
    go.textContent = n ? `Send to ${n === list.length ? "all " : ""}${n}` : "All sent ✓";
    go.disabled = !n;
    status.textContent = `${list.length - n} of ${list.length} sent`;
    bar.firstChild.style.width = `${((list.length - n) / list.length) * 100}%`;
  };
  go.onclick = () => {
    if (campaignRun) return;
    go.disabled = true;
    stop.hidden = false;
    sendCampaign(camp, list, (done, total, c, end) => {
      label();
      if (c) status.textContent = `${list.length - left()} of ${list.length} sent · last: ${c.name}`;
      if (end) stop.hidden = true;
    });
  };
  label();
  const preview = list.slice(0, 50).map((c) =>
    el("li", { class: camp.sent.includes(c.id) ? "done" : "" }, el("span", {}, `${c.name} · ${c.email}`),
      el("button", { class: "link-btn", type: "button", onclick: () => openLead(c, { tab: "conv" }) }, "Record")),
  );
  $("sendList").replaceChildren(
    el("li", { class: "send-all" }, go, stop, status, bar),
    ...(gmail.address() && $("cFrom").value && $("cFrom").value.toLowerCase() !== gmail.address().toLowerCase()
      ? [el("li", { class: "muted small" }, `These go out from ${gmail.address()}, the Gmail you connected. To send from ${$("cFrom").value}, disconnect and connect with that account.`)]
      : []),
    ...(list.length > 400 ? [el("li", { class: "muted small" }, `Gmail sends about 2,000 a day from a Google Workspace address (500 from a personal Gmail). Raven sends about 50 a minute and remembers who already got it, so you can continue another day.`)] : []),
    ...preview,
    ...(list.length > 50 ? [el("li", { class: "muted small" }, `…and ${list.length - 50} more`)] : []),
  );
}

async function draftCampaign() {
  const about = $("cDraftPrompt").value.trim();
  if (!about) return toast("Tell Raven what the email is about first");
  if (!state.settings.apiKey) return toast("Add your Anthropic API key in Settings to use Raven");
  const btn = $("cDraftBtn");
  btn.disabled = true;
  btn.textContent = "Drafting…";
  try {
    const system = [
      "You write marketing emails for Dispute Hub Blue, a credit repair business.",
      "Follow the Credit Repair Organizations Act and FTC rules: never promise to remove accurate negative information, never guarantee a credit score increase or a timeline, never suggest a new credit identity or disputing accurate items.",
      "Warm, clear and short (under 180 words), with one clear call to action. Greet the reader with {first_name}.",
      ...({
        direct: ["This email goes to direct clients: people working on their own credit who came to Dispute Hub Blue themselves."],
        referral: ["This email goes to partner referrals: people working on their own credit who were referred to Dispute Hub Blue by one of its partners."],
        clients: ["This email goes to clients and leads working on their own credit (some came directly, some were referred by partners)."],
        partner: ["This email goes to partners: businesses and professionals who work with Dispute Hub Blue or refer clients to it, not consumers fixing their own credit. Speak to them as business partners."],
      }[$("cType").value] || []),
      ...({
        lead: ["The readers are leads who have not signed up yet."],
        active: ["The readers are current, active clients."],
        paused: ["The readers are clients whose service is paused; invite them back warmly, without pressure."],
        nonpay: ["The readers are clients with a missed payment; be polite and helpful, never threatening, and point them to how to update their payment."],
      }[$("cStatus").value] || []),
      "Do not write a footer, signature address or unsubscribe line; those are added automatically.",
      "You may format the body: **bold**, *italic*, [link text](https://address) for links, lines starting with \"- \" for bullets. Only use web addresses the user gave you.",
      ...(draftImages.length
        ? [
            "The user gave you these pictures to use in the email:",
            ...draftImages.map((im, i) => `${i + 1}. ${im.alt || "(no description)"}`),
            "Place a picture by writing {{image:N}} alone on its own line, with blank lines around it, where it fits best (for example a logo at the top, a photo next to what it shows). Follow the user's instructions about pictures; if they say nothing, use each picture once where it fits.",
          ]
        : []),
      "Reply in exactly this format:\nSUBJECT: <subject line>\n\n<email body>",
    ].join("\n");
    const text = await askClaude(system, [{ role: "user", content: about }]);
    if (!text) return toast("Raven couldn't draft that one. Try rewording it.");
    const m = text.match(/^\s*SUBJECT:\s*(.+)\n+([\s\S]*)$/i);
    if (m) $("cSubject").value = m[1].trim();
    bodyEditor.setHtml(draftToHtml((m ? m[2] : text).trim(), draftImages));
    if (!$("cName").value) $("cName").value = about.slice(0, 50);
    toast("Draft ready. Read it over before sending.");
  } catch (err) {
    toast(errorMessage(err));
  } finally {
    btn.disabled = false;
    btn.textContent = "✨ Draft with Raven";
  }
}

function leadTypeFrom(v) {
  return /referr|referred/i.test(v) ? "referral" : /partner|affiliate|b2b/i.test(v) ? "partner" : /direct|client|consumer|customer/i.test(v) ? "direct" : "";
}

function importLeads(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) return toast("That file has no rows to import");
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (...names) => head.findIndex((h) => names.includes(h));
  const ix = {
    name: col("name", "full name", "fullname", "client", "contact"),
    first: col("first name", "first_name", "firstname"),
    last: col("last name", "last_name", "lastname"),
    email: col("email", "email address", "e-mail"),
    phone: col("phone", "phone number", "mobile", "cell"),
    source: col("source", "lead source"),
    stage: col("stage", "pipeline stage", "opportunity stage"),
    status: col("status", "client status", "account status"),
    rep: col("assigned to", "assigned rep", "rep", "sales rep", "owner", "assigned"),
    refBy: col("referred by", "referrer", "referral partner"),
    value: col("value", "deal value", "amount", "price"),
    notes: col("notes", "note"),
    consent: col("opt-in", "opt in", "optin", "consent", "emails ok", "marketing"),
    type: col("type", "tag", "tags", "client type", "lead type", "category"),
  };
  const get = (r, k) => (ix[k] >= 0 ? (r[ix[k]] || "").trim() : "");
  const existing = new Set(crm().contacts.map((c) => (c.email || "").toLowerCase()).filter(Boolean));
  let added = 0, skipped = 0;
  for (const r of rows.slice(1)) {
    const name = get(r, "name") || `${get(r, "first")} ${get(r, "last")}`.trim();
    const email = get(r, "email");
    if (!name && !email) continue;
    if (email && existing.has(email.toLowerCase())) { skipped++; continue; }
    const stv = get(r, "stage").toLowerCase();
    const sv = get(r, "status").toLowerCase();
    const findStage = (v) => STAGES.find((s) => s.id === v || s.name.toLowerCase() === v)?.id;
    // older files used "Status" for the pipeline stage
    const stage = findStage(stv) || findStage(sv) || "new";
    const status = /non.?pay|past due|late/.test(sv) ? "nonpay" : /pause|hold/.test(sv) ? "paused" : /active|client/.test(sv) ? "active" : /lead|prospect/.test(sv) ? "lead" : "";
    crm().contacts.push({
      id: uid(), created: Date.now(), name: name || email, email, phone: get(r, "phone"), source: get(r, "source"),
      stage, value: Number(get(r, "value").replace(/[^0-9.]/g, "")) || "", followUp: "",
      ...(status ? { status } : {}), rep: get(r, "rep"), refBy: get(r, "refBy"),
      activity: get(r, "notes") ? [{ id: uid(), t: Date.now(), k: "note", x: get(r, "notes") }] : [], tasks: [],
      consent: /^(y|yes|true|1|x)$/i.test(get(r, "consent")), type: leadTypeFrom(get(r, "type")), signed: stageById[stage].won ? dayKey() : "",
    });
    if (email) existing.add(email.toLowerCase());
    added++;
  }
  save();
  renderCrm();
  toast(`Imported ${added} lead${added === 1 ? "" : "s"}${skipped ? ` · ${skipped} already in your list` : ""}`);
}

function bindCrm() {
  const stageOpts = () => STAGES.map((s) => el("option", { value: s.id }, s.name));
  $("lStageSel").replaceChildren(...stageOpts());
  $("lType").onchange = renderLeadHead;
  $("lStatus").onchange = renderLeadHead;
  document.querySelectorAll("#actTabs [data-act]").forEach((b) => (b.onclick = () => ((actTab = b.dataset.act), renderActivity())));
  $("leadStage").append(...stageOpts());
  $("cAudience").replaceChildren(el("option", { value: "all" }, "Everyone who opted in"), ...STAGES.map((s) => el("option", { value: s.id }, `Opted in · ${s.name}`)));

  document.querySelectorAll("#crmTabs [data-crm]").forEach(
    (b) => (b.onclick = () => {
      crmView = b.dataset.crm;
      renderCrm();
    }),
  );
  $("newLead").onclick = () => openLead(null);
  $("lClose").onclick = () => $("leadDlg").close("close");
  $("leadDlg").addEventListener("close", () => {
    const rv = $("leadDlg").returnValue;
    if (rv === "save") return saveLeadFromDialog();
    // closed with ✕ or Esc with changes not saved yet: offer to keep them
    if (rv !== "cancel" && rv !== "deleted" && editingLead && leadSnap() !== leadSnapAtOpen && $("lName").value.trim()) {
      if (confirm(`Save your changes to ${$("lName").value.trim()}?\n\nOK = Save    Cancel = Don't save`)) saveLeadFromDialog();
    }
  });
  $("lDelete").onclick = () => {
    if (!editingLead || !confirm(`Delete ${editingLead.name}?`)) return;
    crm().contacts = crm().contacts.filter((c) => c !== editingLead);
    save();
    $("leadDlg").close("deleted");
    renderCrm();
    toast("Lead deleted");
  };
  $("lEmailBtn").onclick = () => {
    const to = $("lEmail").value.trim();
    if (!to) return;
    if (gmail.isConnected() || state.settings.googleClientId) {
      actTab = "conv";
      actPreset = { kind: "email", dir: "out" };
      renderActivity();
      $("actSubject")?.focus();
      return;
    }
    window.open(composeUrl(inboxesFor("dhb")[0], to, "", `Hi ${firstName($("lName").value)},\n\n`), "_blank", "noopener");
  };
  // one search for Pipeline and Leads: typing in either fills the other
  const onSearch = (e) => {
    $("leadSearch").value = $("pipeSearch").value = e.target.value;
    renderKanban();
    renderLeads();
    renderBulk();
  };
  $("leadSearch").oninput = onSearch;
  $("pipeSearch").oninput = onSearch;
  $("leadStage").onchange = () => (renderLeads(), renderBulk());
  $("leadType").onchange = () => (renderLeads(), renderBulk());
  $("leadStatus").onchange = () => (renderLeads(), renderBulk());
  $("leadRep").onchange = () => (renderLeads(), renderBulk());
  $("bulkStatus").onchange = (e) => {
    const v = e.target.value;
    e.target.value = "";
    if (v) bulkApply((c) => setStatus(c, v), (n) => `${n} lead${n === 1 ? "" : "s"} → ${STATUSES[v]}`);
  };
  $("bulkRep").onchange = (e) => {
    const v = e.target.value;
    e.target.value = "";
    if (v) bulkApply((c) => setRep(c, v === "-" ? "" : v), (n) => (v === "-" ? `Unassigned ${n} lead${n === 1 ? "" : "s"}` : `Assigned ${n} lead${n === 1 ? "" : "s"} to ${v}`));
  };
  $("leadAll").onchange = (e) => {
    filteredLeads().forEach((c) => (e.target.checked ? selectedLeads.add(c.id) : selectedLeads.delete(c.id)));
    renderCrm();
  };
  $("bulkStage").append(...stageOpts());
  $("bulkAll").onclick = () => {
    const shown = visibleLeads();
    const allOn = shown.length > 0 && shown.every((c) => selectedLeads.has(c.id));
    shown.forEach((c) => (allOn ? selectedLeads.delete(c.id) : selectedLeads.add(c.id)));
    renderCrm();
  };
  $("bulkClear").onclick = () => {
    selectedLeads.clear();
    renderCrm();
  };
  const selected = () => crm().contacts.filter((c) => selectedLeads.has(c.id));
  $("bulkOptIn").onclick = () => setConsent(selected(), true);
  $("bulkOptOut").onclick = () => setConsent(selected(), false);
  $("bulkType").onchange = (e) => {
    const v = e.target.value;
    e.target.value = "";
    if (!v) return;
    const t = v === "none" ? "" : v;
    bulkApply(
      (c) => (c.type = t),
      (n) => (t ? `Tagged ${n} lead${n === 1 ? "" : "s"} as ${LEAD_TYPES[t]}` : `Removed the tag from ${n} lead${n === 1 ? "" : "s"}`),
    );
  };
  $("bulkStage").onchange = (e) => {
    const st = e.target.value;
    e.target.value = "";
    if (st) bulkApply((c) => moveStage(c, st), (n) => `${n} lead${n === 1 ? "" : "s"} → ${stageById[st].name}`);
  };
  $("bulkDelete").onclick = () => {
    const n = selectedLeads.size;
    if (!n || !confirm(`Delete ${n} selected lead${n === 1 ? "" : "s"}? This can't be undone.`)) return;
    crm().contacts = crm().contacts.filter((c) => !selectedLeads.has(c.id));
    selectedLeads.clear();
    save();
    renderCrm();
    toast(`Deleted ${n} lead${n === 1 ? "" : "s"}`);
  };
  $("leadCsv").onclick = () => {
    const rows = [["Name", "Type", "Referred by", "Status", "Assigned to", "Email", "Phone", "Source", "Stage", "Value", "Follow-up", "Opt-in", "Signed", "Open tasks", "Last activity", "Notes"]];
    crm().contacts.forEach((c) => {
      const last = lastAct(c);
      const notes = (c.activity || []).filter((a) => a.k === "note").map((a) => a.x).join(" | ");
      rows.push([c.name, LEAD_TYPES[c.type] || "", c.refBy || "", STATUSES[statusOf(c)], c.rep || "", c.email, c.phone, c.source, stageById[c.stage]?.name, c.value, c.followUp,
        c.consent ? "yes" : "no", c.signed, openTasks(c).map((t) => t.x + (t.due ? ` (${t.due})` : "")).join(" | "), last ? dayKey(new Date(last.t)) : "", notes]);
    });
    download(`dispute-hub-blue-leads-${dayKey()}.csv`, toCsv(rows), "text/csv");
  };
  $("leadImport").onchange = async (e) => {
    const f = e.target.files[0];
    if (f) importLeads(await f.text());
    e.target.value = "";
  };

  $("cAudience").onchange = updateCount;
  $("cType").onchange = updateCount;
  $("cStatus").onchange = updateCount;
  $("cNew").onclick = () => loadCampaign(null);
  $("cSave").onclick = () => saveCampaign(false);
  $("cPrepare").onclick = prepareSend;
  $("cDraftBtn").onclick = draftCampaign;
  $("cBcc").onclick = async () => {
    const emails = audience().map((c) => c.email);
    if (!emails.length) return toast("No one in this group has opted in yet");
    try {
      await navigator.clipboard.writeText(emails.join(", "));
      toast(`Copied ${emails.length} address${emails.length === 1 ? "" : "es"}. Paste them into BCC.`);
    } catch {
      prompt("Copy these addresses:", emails.join(", "));
    }
  };
  $("cExport").onclick = () => {
    const rows = [["Email", "First name", "Full name", "Stage", "Type"]];
    audience().forEach((c) => rows.push([c.email, firstName(c.name), c.name, stageById[c.stage]?.name, LEAD_TYPES[c.type] || ""]));
    download(`email-list-${dayKey()}.csv`, toCsv(rows), "text/csv");
  };
}

function switchWs(id) {
  state.active = id;
  save();
  renderAll();
}

// ---------- Raven (Claude) ----------
let anthropicMod;
async function getClient() {
  anthropicMod ||= await import("https://esm.sh/@anthropic-ai/sdk");
  const Anthropic = anthropicMod.default;
  return new Anthropic({ apiKey: state.settings.apiKey, dangerouslyAllowBrowser: true });
}

function buildSystem() {
  const w = cur();
  const d = curData();
  const r = state.time.running;
  const lines = [
    `You are Raven, the personal AI assistant of ${state.settings.name || "the user"}. You help with both work and personal life, across separate workspaces.`,
    `Current workspace: ${w.name} (${w.sub}). ${w.context}`,
    `Today is ${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}, local time ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`,
    `Time clocked in this workspace today: ${fmtHM(sessionsFor(w.id, startOfDay()).total)}; this week: ${fmtHM(sessionsFor(w.id, startOfWeek()).total)}. ${r ? `Currently clocked in to ${wsById[r.ws].name}.` : "Not clocked in."}`,
  ];
  const inboxes = inboxesFor(w.id);
  if (inboxes.length) lines.push(`Email address${inboxes.length > 1 ? "es" : ""} for this workspace: ${inboxes.join(", ")}.`);
  if (w.crm && crm().contacts.length) {
    const cs = crm().contacts;
    const counts = STAGES.map((s) => `${s.name}: ${cs.filter((c) => c.stage === s.id).length}`).join(", ");
    const due = cs
      .filter((c) => isOpen(c) && c.followUp && c.followUp <= dayKey())
      .map((c) => `- ${c.name} (${stageById[c.stage].name}, follow-up ${c.followUp}${c.rep ? `, rep ${c.rep}` : ""})`);
    lines.push(`CRM pipeline: ${counts}.`);
    lines.push(`Lead tags: ${Object.entries(LEAD_TYPES).map(([k, v]) => `${cs.filter((c) => c.type === k).length} ${v.toLowerCase()}s`).join(", ")}, ${cs.filter((c) => !LEAD_TYPES[c.type]).length} untagged.`);
    lines.push(`Statuses: ${Object.entries(STATUSES).map(([k, v]) => `${v}: ${cs.filter((c) => statusOf(c) === k).length}`).join(", ")}.`);
    const tasksDue = cs.flatMap((c) => openTasks(c).filter((t) => t.due && t.due <= dayKey()).map((t) => `- ${c.name}: ${t.x} (due ${t.due}${t.rep ? `, for ${t.rep}` : ""})`));
    if (tasksDue.length) lines.push(`Lead tasks due today or overdue:\n${tasksDue.slice(0, 40).join("\n")}`);
    const weekAgo = Date.now() - 7 * 864e5;
    const replies = cs.flatMap((c) => (c.activity || []).filter((a) => a.d === "in" && a.t >= weekAgo).map((a) => `- ${c.name} (${stamp(a.t)}): ${a.x.slice(0, 200)}`));
    if (replies.length) lines.push(`Replies and incoming messages from leads in the last 7 days:\n${replies.slice(0, 30).join("\n")}`);
    lines.push(due.length ? `Follow-ups due today or overdue:\n${due.join("\n")}` : "No CRM follow-ups are due today.");
  }
  if (w.whatsapp) {
    const wa = latestForAssistant();
    if (wa) lines.push(wa);
  }
  const open = d.tasks.filter((t) => !t.done).map((t) => `- ${t.text}`);
  if (open.length) lines.push(`Open tasks:\n${open.join("\n")}`);
  if (d.notes.trim()) lines.push(`Workspace notes:\n${d.notes.trim().slice(0, 4000)}`);
  if (w.habits) {
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const h = state.habits[dayKey(dt)];
      if (h) week.push(`${dayKey(dt)}: devotion ${h.devotion ? "yes" : "no"}${h.verse ? ` ("${h.verse}")` : ""}, chapter ${h.chapter ? "yes" : "no"}${h.book ? ` (${h.book})` : ""}, steps ${h.steps || 0}, exercise ${h.exercise || 0} min, sleep ${h.sleep || 0} h`);
    }
    lines.push(`Goals: ${state.settings.stepGoal} steps/day, ${state.settings.sleepGoal} h sleep.`);
    if (week.length) lines.push(`Last 7 days of habits:\n${week.join("\n")}`);
  }
  lines.push("Be concise, practical and kind. Use plain text with short lists where helpful (no markdown headings). You cannot click links or send emails yourself; draft the text for the user to send.");
  return lines.join("\n\n");
}

// Returns the reply text, or null if Claude declined the request.
async function askClaude(system, messages) {
  const client = await getClient();
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages,
  });
  if (response.stop_reason === "refusal") return null;
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
}

function errorMessage(err) {
  const status = err?.status;
  if (status === 401) return "That API key was rejected. Check it in Settings.";
  if (status === 429) return "Rate limited — wait a moment and try again.";
  return `Couldn't reach Raven: ${err?.message || err}`;
}

let sending = false;
async function sendChat(text) {
  text = text.trim();
  if (!text || sending) return;
  if (!state.settings.apiKey) {
    toast("Add your Anthropic API key in Settings first");
    $("settings").showModal();
    return;
  }
  const wsId = state.active;
  const chat = state.workspaces[wsId].chat;
  chat.push({ role: "user", content: text });
  save();
  renderChat();
  $("chatInput").value = "";

  sending = true;
  $("chatSend").disabled = true;
  const typing = el("div", { class: "msg assistant typing" }, "Raven is thinking…");
  $("chat").append(typing);
  $("chat").scrollTop = $("chat").scrollHeight;

  try {
    const answer = await askClaude(buildSystem(), chat.slice(-40).map((m) => ({ role: m.role, content: m.content })));
    const reply = answer === null ? "I can't help with that one. Could you rephrase or ask something else?" : answer || "(no reply)";
    state.workspaces[wsId].chat.push({ role: "assistant", content: reply });
    save();
  } catch (err) {
    chat.pop(); // let the user retry the same message
    save();
    $("chatInput").value = text;
    toast(errorMessage(err));
  } finally {
    sending = false;
    $("chatSend").disabled = false;
    if (state.active === wsId) renderChat();
  }
}

// ---------- Events ----------
function bind() {
  $("themeBtn").onclick = () => {
    state.settings.theme = state.settings.theme === "day" ? "night" : "day";
    save();
    applyTheme();
  };
  $("clockBtn").onclick = clockToggle;

  // tabs
  bindCrm();
  document.querySelectorAll("#tabs button").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  document.querySelectorAll("[data-goto]").forEach((b) => (b.onclick = () => showTab(b.dataset.goto)));

  // habits
  const bindHabit = (id, key, kind = "value") =>
    $(id).addEventListener(kind === "checked" ? "change" : "input", (e) => {
      todayHabits()[key] = kind === "checked" ? e.target.checked : e.target.value;
      save();
      updateHabitBars();
      renderWeek();
    });
  bindHabit("hDevotion", "devotion", "checked");
  bindHabit("hChapter", "chapter", "checked");
  bindHabit("hVerse", "verse");
  bindHabit("hBook", "book");
  bindHabit("hSteps", "steps");
  bindHabit("hExercise", "exercise");
  bindHabit("hSleep", "sleep");

  // tasks
  $("taskForm").onsubmit = (e) => {
    e.preventDefault();
    const v = $("taskInput").value.trim();
    if (!v) return;
    curData().tasks.unshift({ id: uid(), text: v, done: false });
    $("taskInput").value = "";
    save();
    renderTasks();
  };

  // notes
  let noteT;
  $("notes").oninput = (e) => {
    curData().notes = e.target.value;
    clearTimeout(noteT);
    noteT = setTimeout(() => {
      save();
      $("notesSaved").textContent = "Saved";
      setTimeout(() => ($("notesSaved").textContent = ""), 1200);
    }, 400);
  };

  // links
  $("linkForm").onsubmit = (e) => {
    e.preventDefault();
    const url = $("linkUrl").value.trim();
    if (!safeUrl(url)) return toast("Please enter a full link starting with https://");
    curData().links.push({ icon: $("linkIcon").value.trim() || "🔗", label: $("linkLabel").value.trim(), url });
    e.target.reset();
    save();
    renderLinks();
    toast("Link added");
  };

  // time log
  $("timeFilter").onchange = renderLog;
  $("mDate").value = dayKey();
  $("manualForm").onsubmit = (e) => {
    e.preventDefault();
    const start = new Date(`${$("mDate").value}T${$("mStart").value}`).getTime();
    const end = new Date(`${$("mDate").value}T${$("mEnd").value}`).getTime();
    if (!(end > start)) return toast("End time must be after start time");
    state.time.sessions.push({ id: uid(), ws: state.active, start, end, note: $("mNote").value.trim() });
    $("mStart").value = $("mEnd").value = $("mNote").value = "";
    save();
    renderAll();
    toast("Entry added");
  };
  $("exportCsv").onclick = () => {
    const all = $("timeFilter").value === "all";
    const rows = [["Workspace", "Date", "Clock in", "Clock out", "Hours", "Note"]];
    state.time.sessions
      .filter((s) => all || s.ws === state.active)
      .sort((a, b) => a.start - b.start)
      .forEach((s) =>
        rows.push([wsById[s.ws]?.name || s.ws, dayKey(new Date(s.start)), fmtTime(s.start), fmtTime(s.end), ((s.end - s.start) / 3600000).toFixed(2), s.note || ""]),
      );
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    download(`timesheet-${all ? "all" : state.active}-${dayKey()}.csv`, csv, "text/csv");
  };

  // chat
  $("chatForm").onsubmit = (e) => {
    e.preventDefault();
    sendChat($("chatInput").value);
  };
  $("chatInput").onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendChat($("chatInput").value);
    }
  };
  $("clearChat").onclick = () => {
    if (!curData().chat.length || !confirm(`Clear Raven's conversation in ${cur().name}?`)) return;
    curData().chat = [];
    save();
    renderChat();
  };

  // settings
  $("settingsBtn").onclick = () => {
    $("sName").value = state.settings.name;
    $("sKey").value = state.settings.apiKey;
    $("sSteps").value = state.settings.stepGoal;
    $("sSleep").value = state.settings.sleepGoal;
    $("sPersonalEmail").value = state.settings.personalEmail;
    $("sMail").value = state.settings.mailProvider;
    $("settings").returnValue = "";
    $("settings").showModal();
  };
  $("settings").addEventListener("close", () => {
    if ($("settings").returnValue !== "save") return;
    state.settings.name = $("sName").value.trim();
    state.settings.apiKey = $("sKey").value.trim();
    state.settings.stepGoal = Number($("sSteps").value) || 8000;
    state.settings.sleepGoal = Number($("sSleep").value) || 8;
    state.settings.personalEmail = $("sPersonalEmail").value.trim();
    state.settings.mailProvider = $("sMail").value;
    save();
    renderAll();
    toast("Settings saved");
  });
  // Gmail setup lives in Dispute Hub Blue → CRM → Email marketing
  $("gOrigin").textContent = location.origin;
  const fillGmailSetup = () => {
    $("gGoogleId").value = state.settings.googleClientId || "";
    $("gAddress").value = state.settings.address || "";
    if (!state.settings.googleClientId) $("gmailSetup").open = true;
  };
  fillGmailSetup();
  $("gSave").onclick = () => {
    const oldFooter = defaultFooter();
    const typed = $("gGoogleId").value.trim();
    const id = cleanClientId(typed);
    if (typed && !id) return toast(CLIENT_ID_HELP);
    $("gGoogleId").value = id;
    if (id !== (state.settings.googleClientId || "") && gmail.isConnected()) gmail.disconnect();
    state.settings.googleClientId = id;
    if (id) gmail.preload();
    state.settings.address = $("gAddress").value.trim();
    if ($("cFooter").value === oldFooter) $("cFooter").value = defaultFooter();
    save();
    renderGmailBar();
    if (id) $("gmailSetup").open = false;
    toast("Gmail setup saved");
  };
  $("exportJson").onclick = () => {
    const { apiKey, ...settings } = state.settings; // never export the key
    download(`raven-backup-${dayKey()}.json`, JSON.stringify({ ...state, settings }, null, 2), "application/json");
  };
  $("importJson").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data.workspaces || !data.time) throw new Error("bad file");
      const key = state.settings.apiKey;
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
      loadFailed = false; // a restored backup replaces data that couldn't be read
      state = load();
      state.settings.apiKey = key;
      save();
      renderAll();
      $("settings").close();
      toast("Backup restored");
    } catch {
      toast("That file isn't a Raven backup");
    }
  };
}

function download(name, text, type) {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a);
  a.click();
  a.remove();
}

initFiles({
  getWs: () => state.active,
  wsName: () => cur().name,
  el,
  toast,
  // in Dispute Hub Blue, suggest client names as folders
  folderSuggestions: () => (cur().crm ? crm().contacts.map((c) => c.name) : []),
});
bodyEditor = createEditor({
  toolbar: $("cToolbar"),
  area: $("cBody"),
  el,
  toast,
  mergeFields: [["First name", "{first_name}"], ["Full name", "{name}"]],
});
$("cDraftImgFile").onchange = async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  for (const f of files) {
    try {
      draftImages.push(await fileToImage(f));
    } catch (err) {
      toast(err.message || `Couldn't open ${f.name}`);
    }
  }
  renderDraftImages();
};
$("cDraftImgUrl").onclick = () => {
  const url = prompt("Picture's web address (must start with https://):", "https://");
  if (!url || !/^https:\/\/\S+$/.test(url.trim())) return url && toast("The address must start with https://");
  const alt = prompt("What is this picture? (e.g. our logo)", "") || "";
  draftImages.push({ src: url.trim(), alt });
  renderDraftImages();
};
$("cCopyHtml").onclick = async () => {
  if (bodyEditor.isEmpty()) return toast("Write the message first");
  try {
    await copyRich(emailHtml(bodyEditor.getHtml(), $("cFooter").value));
    toast("Formatted email copied. {first_name} stays as it is, for your email service to fill in.");
  } catch {
    toast("This browser wouldn't copy it. Try Download HTML instead.");
  }
};
$("cHtml").onclick = () => {
  if (bodyEditor.isEmpty()) return toast("Write the message first");
  const subject = $("cSubject").value.trim() || "Email";
  const page = `<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head><body>${emailHtml(bodyEditor.getHtml(), $("cFooter").value)}</body></html>`;
  download(`${subject.replace(/[^\w -]+/g, "").slice(0, 60) || "email"}.html`, page, "text/html");
};
initWhatsApp({
  state: () => state,
  save,
  el,
  toast,
  isActiveWs: () => !!cur().whatsapp,
  hasKey: () => !!state.settings.apiKey,
  userName: () => state.settings.name,
  askClaude,
  errorMessage,
});
// A Google client ID looks like 123456789012-abc123def456.apps.googleusercontent.com.
// Pull it out of whatever was pasted (spaces, quotes, "Client ID:" labels, a whole line from Google's page).
const CLIENT_ID_RE = /\d{6,}-[a-z0-9]+\.apps\.googleusercontent\.com/i;
const CLIENT_ID_HELP =
  "That isn't a Google client ID. It looks like 123456789012-abc123….apps.googleusercontent.com. In Google Cloud Console, open APIs & Services → Credentials, find your OAuth 2.0 Client ID (type Web application) and click the copy icon next to its Client ID. Don't use the Client secret or the project ID.";
const cleanClientId = (v) => (String(v || "").match(CLIENT_ID_RE) || [""])[0];

// ---------- Google Drive sync ----------
const leadCount = (d) => d?.crm?.contacts?.length || 0;
const hasContent = (d = state) =>
  leadCount(d) > 0 ||
  (d?.crm?.campaigns?.length || 0) > 0 ||
  (d?.time?.sessions?.length || 0) > 0 ||
  Object.values(d?.workspaces || {}).some((w) => w.tasks?.length || w.chat?.length || (w.notes || "").trim());
function syncData() {
  const { apiKey, ...settings } = state.settings; // the Anthropic key never leaves this browser
  return JSON.parse(JSON.stringify({ ...state, settings }));
}
function applySynced(data) {
  // keep this browser's copy first, so nothing is lost if the other copy was the wrong one
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) {
    try {
      const old = Object.keys(localStorage).filter((k) => k.startsWith(`${STORE_KEY}.before-sync-`)).sort();
      for (const k of old.slice(0, Math.max(0, old.length - 2))) localStorage.removeItem(k);
      localStorage.setItem(`${STORE_KEY}.before-sync-${Date.now()}`, raw);
    } catch {}
  }
  const key = state.settings.apiKey;
  const clientId = state.settings.googleClientId;
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
  loadFailed = false;
  state = load();
  state.settings.apiKey = key;
  if (!state.settings.googleClientId) state.settings.googleClientId = clientId;
  syncQuiet = true;
  save();
  syncQuiet = false;
  renderAll();
}
// Both copies changed: keep everything from this browser, and add what only Google Drive's copy has
function mergeCopies(drive) {
  const here = syncData();
  const byId = (a = [], b = []) => {
    const seen = new Set(a.map((x) => x?.id).filter(Boolean));
    return [...a, ...b.filter((x) => x?.id && !seen.has(x.id))];
  };
  const out = JSON.parse(JSON.stringify(here));
  out.crm = { ...drive.crm, ...here.crm };
  out.crm.contacts = byId(here.crm?.contacts, drive.crm?.contacts);
  out.crm.campaigns = byId(here.crm?.campaigns, drive.crm?.campaigns);
  for (const [id, w] of Object.entries(drive.workspaces || {})) {
    const h = (out.workspaces[id] ||= w);
    if (h === w) continue;
    h.tasks = byId(h.tasks, w.tasks);
    h.links = [...(h.links || []), ...(w.links || []).filter((l) => !(h.links || []).some((x) => x.url === l.url))];
    if (!(h.notes || "").trim()) h.notes = w.notes || "";
    else if ((w.notes || "").trim() && !h.notes.includes(w.notes.trim())) h.notes += `\n\n${w.notes}`;
  }
  if (out.time && drive.time) out.time.sessions = byId(out.time.sessions, drive.time.sessions);
  out.habits = { ...(drive.habits || {}), ...(here.habits || {}) };
  return out;
}
function chooseCopy(info) {
  const dlg = $("syncChoice");
  const leads = (n) => `${n} ${n === 1 ? "lead" : "leads"}`;
  $("syncChoiceBoth").innerHTML = `<strong>Combine both (recommended)</strong><span>Keeps every lead, task and campaign from both copies. If one copy deleted something, it comes back.</span>`;
  $("syncChoiceDrive").innerHTML = `<strong>Google Drive's copy</strong><span>${leads(info.driveLeads)} · saved ${escapeHtml(info.driveWhen)} on ${escapeHtml(info.driveDevice)}</span>`;
  $("syncChoiceHere").innerHTML = `<strong>This browser's copy</strong><span>${leads(info.hereLeads)} · on ${escapeHtml(navigator.userAgent.includes("Mac") ? "this Mac" : "this device")}</span>`;
  return new Promise((ok) => {
    const done = (v) => {
      dlg.close();
      ok(v);
    };
    $("syncChoiceBoth").onclick = () => done("both");
    $("syncChoiceDrive").onclick = () => done("drive");
    $("syncChoiceHere").onclick = () => done("here");
    dlg.oncancel = (e) => e.preventDefault(); // a choice is needed: closing would leave the copies apart
    dlg.showModal();
  });
}
function renderSync(st = sync.getStatus()) {
  const on = sync.isOn();
  const btn = $("syncBtn");
  btn.classList.toggle("sync-warn", on && (st.kind === "paused" || st.kind === "error"));
  btn.querySelector(".btn-label").textContent = !on ? " Sync devices" : st.kind === "ok" ? " Synced" : st.kind === "busy" ? " Syncing…" : st.kind === "paused" ? " Sync paused" : " Sync problem";
  btn.title = on ? st.text : "Keep Raven the same on every device, through your Google Drive";
  const bar = $("syncBar");
  bar.hidden = on && !(st.kind === "paused" || st.kind === "error");
  $("syncBarText").textContent = !on
    ? "Turn on sync so your leads and work are the same on every device, and safe if this browser is cleared."
    : st.kind === "error"
      ? st.text
      : "Raven sync is paused. Connect Google Drive to load your latest leads and save today's changes everywhere.";
  $("syncBarBtn").textContent = !on ? "Turn on sync" : st.kind === "error" ? "Try again" : "Connect Google Drive";
  if (st.kind === "error" && $("syncDlg").open) {
    $("syncErr").textContent = st.text;
    $("syncErr").hidden = false;
  }
  if ($("syncDlg").open) fillSyncDlg();
}
function fillSyncDlg() {
  const on = sync.isOn();
  const st = sync.getStatus();
  const m = sync.meta();
  $("syncState").textContent = !on
    ? "Sync is off. Your data is only in this browser."
    : st.kind === "ok"
      ? `On · ${st.text}`
      : st.kind === "error"
        ? "On, but the last sync didn't work (see below)."
        : st.text;
  $("syncGo").textContent = !on ? "Turn on sync" : sync.isConnected() ? "Sync now" : "Reconnect Google Drive";
  $("syncOff").hidden = !on;
  $("syncId").value = state.settings.googleClientId || "";
  $("syncIdRow").hidden = on && !!cleanClientId(state.settings.googleClientId) && st.kind !== "error";
  const here = leadCount(state);
  const d = m.drive;
  $("syncAccount").innerHTML =
    (m.account ? `Google account: <strong>${escapeHtml(m.account)}</strong>. Use this same account on every device.` : "Use the same Google account on every device.") +
    (on ? `<br>This browser: <strong>${here} ${here === 1 ? "lead" : "leads"}</strong>` : "") +
    (on && d ? ` · Google Drive copy: <strong>${d.leads} ${d.leads === 1 ? "lead" : "leads"}</strong>, saved ${escapeHtml(sync.when(d.savedAt))}${d.device ? ` on ${escapeHtml(d.device)}` : ""}` : on && m.lastSync ? " · No copy in Google Drive yet" : "");
}
async function syncGo() {
  const err = $("syncErr");
  err.hidden = true;
  const typed = $("syncId").value.trim();
  const id = cleanClientId(typed);
  if (typed && !id) {
    err.textContent = CLIENT_ID_HELP;
    err.hidden = false;
    return;
  }
  if (!id && !cleanClientId(state.settings.googleClientId)) {
    err.textContent = "Paste your Google client ID first. " + CLIENT_ID_HELP.replace("That isn't a Google client ID. ", "");
    err.hidden = false;
    return;
  }
  if (id) $("syncId").value = id;
  if (id && id !== state.settings.googleClientId) {
    state.settings.googleClientId = id;
    save();
  }
  try {
    if (sync.isOn() && sync.isConnected()) await sync.syncNow();
    else await sync.connect(state.settings.googleClientId);
    const st = sync.getStatus();
    if (st.kind === "error") throw new Error(st.text);
    fillSyncDlg();
  } catch (e) {
    err.textContent = sync.explain(e);
    err.hidden = false;
  }
}
function bindSync() {
  $("syncBtn").onclick = () => {
    $("syncErr").hidden = true;
    fillSyncDlg();
    $("syncDlg").showModal();
  };
  $("syncGo").onclick = syncGo;
  $("syncBarBtn").onclick = async () => {
    if (!sync.isOn() || !state.settings.googleClientId) return $("syncBtn").click();
    try {
      if (sync.isConnected()) await sync.syncNow();
      else await sync.connect(state.settings.googleClientId);
    } catch (e) {
      $("syncBtn").click();
      $("syncErr").textContent = sync.explain(e);
      $("syncErr").hidden = false;
    }
  };
  $("syncOff").onclick = () => {
    if (!confirm("Turn off sync in this browser? Your data stays here and in Google Drive, but changes made here will no longer reach your other devices.")) return;
    sync.turnOff();
    fillSyncDlg();
  };
  if (state.settings.googleClientId) gmail.preload();
  let lastTry = 0;
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!sync.isOn() || sync.isConnected() || !state.settings.googleClientId) return;
      if (e.target.closest("#syncBar, #syncDlg, #syncChoice") || Date.now() - lastTry < 5 * 60_000) return;
      lastTry = Date.now();
      sync.connect(state.settings.googleClientId).catch(() => {}); // a click lets Google's window open; it closes by itself
    },
    true,
  );
  sync.init({ getData: syncData, applyRemote: applySynced, merge: mergeCopies, leadCount, hasContent, choose: chooseCopy, toast, onStatus: renderSync });
  renderSync();
}

bind();
renderAll();
bindSync();
setInterval(tick, 1000);

// ---- task reminders: 10 minutes before a task's time (while Raven is open in a tab or installed app) ----
setInterval(checkTaskReminders, 20000);
checkTaskReminders();
// refresh habit card when the day rolls over
let lastDay = dayKey();
setInterval(() => {
  if (dayKey() !== lastDay) {
    lastDay = dayKey();
    renderAll();
  }
}, 60000);

// Installable on a phone's home screen, and opens offline (needs https or localhost)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

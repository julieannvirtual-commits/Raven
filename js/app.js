// Raven — personal AI assistant portal. All data lives in this browser (localStorage).

const STORE_KEY = "raven.v1";
const MODEL = "claude-opus-5-5";

const WORKSPACES = [
  {
    id: "personal",
    name: "Personal",
    sub: "Bible · Exercise · Sleep · Reading",
    colors: { a: "#f4f4f2", b: "#8a8d91", ink: "#2b2d31" },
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
    context:
      "This is Dispute Hub Blue, the user's own credit repair business. Help with client follow-ups, dispute letter drafts (FCRA-based, factual, never advising false statements), bureau processes, and business admin. Never invent account details.",
    suggestions: [
      "Draft a 609 information request letter template",
      "Write a client onboarding checklist",
      "Explain the 30-day bureau investigation timeline",
      "Draft a follow-up email to a client",
    ],
    links: [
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
    context:
      "This is the CantquitChris workspace, where the user works with Chris Townsend. Help with emails, scheduling, task tracking and anything related to Chris's system. Keep a professional, polished tone.",
    suggestions: [
      "Draft an end-of-day update for Chris",
      "Turn my notes into a task list",
      "Write a polite follow-up email",
      "What should I prioritize today?",
    ],
    links: [
      { icon: "✉️", label: "Work email", url: "https://mail.google.com/" },
      { icon: "🏆", label: "Chris's system", url: "https://example.com/" },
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
    settings: { name: "", theme: "day", apiKey: "", stepGoal: 8000, sleepGoal: 8 },
    active: "personal",
    workspaces,
    time: { sessions: [], running: null },
    habits: {},
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const base = defaultState();
    // merge in any newly added workspaces
    for (const id of Object.keys(base.workspaces)) {
      if (!s.workspaces?.[id]) (s.workspaces ||= {})[id] = base.workspaces[id];
    }
    return { ...base, ...s, settings: { ...base.settings, ...s.settings } };
  } catch {
    return defaultState();
  }
}

let state = load();
const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));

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

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2400);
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
  $("themeBtn").textContent = state.settings.theme === "day" ? "🌙 Night mode" : "☀️ Day mode";
}

function renderNav() {
  const nav = $("wsNav");
  nav.replaceChildren(
    ...WORKSPACES.map((w) =>
      el(
        "button",
        { class: `ws-item${w.id === state.active ? " active" : ""}`, onclick: () => switchWs(w.id) },
        el("span", { class: "ws-swatch", style: { background: w.colors.a, borderColor: w.colors.b } }),
        el("span", {}, w.name, el("small", {}, w.sub)),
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
  $("quickLinks").replaceChildren(
    ...(links.length
      ? links.map((l) => el("a", { class: "qlink", href: safeUrl(l.url) || "#", target: "_blank", rel: "noopener noreferrer" }, `${l.icon || "🔗"} ${l.label}`))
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
  $("notes").value = curData().notes;
  tick();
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
    const client = await getClient();
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: buildSystem(),
      messages: chat.slice(-40).map((m) => ({ role: m.role, content: m.content })),
    });
    let reply;
    if (response.stop_reason === "refusal") {
      reply = "I can't help with that one. Could you rephrase or ask something else?";
    } else {
      reply = response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim() || "(no reply)";
    }
    state.workspaces[wsId].chat.push({ role: "assistant", content: reply });
    save();
  } catch (err) {
    chat.pop(); // let the user retry the same message
    save();
    const status = err?.status;
    const msg =
      status === 401 ? "That API key was rejected. Check it in Settings."
      : status === 429 ? "Rate limited — wait a moment and try again."
      : `Couldn't reach Raven: ${err?.message || err}`;
    $("chatInput").value = text;
    toast(msg);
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
  const showTab = (name) => {
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${name}`));
    if (name === "assistant") $("chatInput").focus();
  };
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
    $("settings").showModal();
  };
  $("settings").addEventListener("close", () => {
    if ($("settings").returnValue !== "save") return;
    state.settings.name = $("sName").value.trim();
    state.settings.apiKey = $("sKey").value.trim();
    state.settings.stepGoal = Number($("sSteps").value) || 8000;
    state.settings.sleepGoal = Number($("sSleep").value) || 8;
    save();
    renderAll();
    toast("Settings saved");
  });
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

bind();
renderAll();
setInterval(tick, 1000);
// refresh habit card when the day rolls over
let lastDay = dayKey();
setInterval(() => {
  if (dayKey() !== lastDay) {
    lastDay = dayKey();
    renderAll();
  }
}, 60000);

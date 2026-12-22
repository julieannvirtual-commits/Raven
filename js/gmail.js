// Gmail for Raven: send email and read replies from inside Raven, with Google's own sign-in.
// The sign-in key (access token) lasts about an hour and is kept in memory only, never saved.

const SCOPES = "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly";
const API = "https://gmail.googleapis.com/gmail/v1/users/me";

let token = null;
let expires = 0;
let account = "";
let client = null;
let clientId = "";

export const isConnected = () => !!token && Date.now() < expires - 60_000;
export const address = () => account;

// Google's sign-in script, loaded ahead of the click so the Google window isn't blocked as a pop-up
export const preload = () => loadScript().catch(() => {});

// Google's own error codes, in plain words with the fix
export function explain(err) {
  const m = `${err?.code || ""} ${err?.message || err || ""}`;
  if (/accessNotConfigured|has not been used in project|SERVICE_DISABLED|is disabled/i.test(m))
    return "The Gmail API isn't turned on for your Google Cloud project yet. In Google Cloud Console, open APIs & Services → Library, search Gmail API, click Enable, wait a minute, then try again.";
  if (/access_denied|not completed the Google verification|has not completed/i.test(m))
    return "Google blocked the sign-in. Your Google app is still in Testing: in Google Cloud Console, open Google Auth Platform → Audience (or OAuth consent screen), add your Gmail address under Test users, Save, then try again.";
  if (/origin_mismatch|redirect_uri_mismatch|idpiframe_initialization_failed|not a valid origin/i.test(m))
    return `Google doesn't recognise this site. In Google Cloud Console → Credentials, open your OAuth client and add ${location.origin} to Authorized JavaScript origins, Save, wait a few minutes, then try again.`;
  if (/invalid_client|deleted_client|unauthorized_client/i.test(m))
    return "Google doesn't recognise the Google client ID. Copy the Client ID again from Google Cloud Console → Credentials and paste it in Gmail setup (Dispute Hub Blue → CRM → Email marketing).";
  if (/popup_failed_to_open|popup.*block/i.test(m))
    return "Your browser blocked the Google sign-in window. Allow pop-ups for this site (the icon at the right of the address bar), then click Send with Gmail again.";
  if (/insufficient|scope|Insufficient Permission/i.test(m))
    return "Gmail didn't get permission to send. Click Send with Gmail again and tick both boxes (send email and view email) in the Google window.";
  return err?.message || String(err || "Gmail didn't work.");
}

export { loadScript as loadGoogle };

function loadScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => fail(new Error("Couldn't load Google sign-in. Check your internet connection."));
    document.head.append(s);
  });
}

// Must be called from a click: Google opens its sign-in window
export async function connect(id, { quiet = false } = {}) {
  if (!id) throw new Error("Add your Google client ID in Settings first.");
  await loadScript();
  if (!client || clientId !== id) {
    clientId = id;
    client = null;
  }
  const resp = await new Promise((ok, fail) => {
    client ||= window.google.accounts.oauth2.initTokenClient({ client_id: id, scope: SCOPES, callback: () => {} });
    client.callback = (r) => (r.error ? fail(new Error(r.error_description || r.error)) : ok(r));
    client.error_callback = (e) =>
      fail(new Error(e?.type === "popup_closed" ? "The Google window was closed before you finished." : e?.type === "popup_failed_to_open" ? "popup_failed_to_open" : e?.message || "Google sign-in didn't finish."));
    client.requestAccessToken({ prompt: quiet ? "" : account ? "" : "consent" });
  });
  if (!window.google.accounts.oauth2.hasGrantedAllScopes(resp, ...SCOPES.split(" "))) {
    throw new Error("Raven needs both boxes ticked (send email and view email) to send and pick up replies.");
  }
  token = resp.access_token;
  expires = Date.now() + Number(resp.expires_in || 3600) * 1000;
  const me = await call("/profile");
  account = me.emailAddress || "";
  return account;
}

export function disconnect() {
  if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token, () => {});
  token = null;
  expires = 0;
  account = "";
}

async function call(path, opts = {}) {
  if (!isConnected()) throw Object.assign(new Error("Gmail isn't connected. Click Connect Gmail."), { code: "auth" });
  const res = await fetch(API + path, {
    ...opts,
    headers: { Authorization: `Bearer ${token}`, ...(opts.body ? { "Content-Type": "application/json" } : {}), ...opts.headers },
  });
  if (res.ok) return res.json();
  let detail = {};
  try {
    detail = (await res.json()).error || {};
  } catch {}
  const reason = detail.errors?.[0]?.reason || detail.status || "";
  if (res.status === 401) {
    token = null;
    throw Object.assign(new Error("Your Gmail sign-in expired. Click Connect Gmail again."), { code: "auth" });
  }
  if (res.status === 429 || /rateLimit|dailyLimit|userRateLimit|quota/i.test(reason)) {
    throw Object.assign(new Error("Gmail's sending limit was reached. Wait a while (or until tomorrow) and continue; Raven remembers who already got it."), { code: "limit" });
  }
  throw Object.assign(new Error(detail.message || `Gmail said no (${res.status}).`), { code: reason });
}

// ---- building the email ----

const utf8b64 = (str) => {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const wrap = (b64) => b64.replace(/.{1,76}/g, "$&\r\n").trimEnd();
const encWord = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${utf8b64(s)}?=`);
const toUrlSafe = (b64) => b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// pictures kept inside the email (data: addresses) become attached inline pictures, which email apps show reliably
export function buildMessage({ to, subject, html, text, replyTo, unsubscribe, inReplyTo, references }) {
  const images = [];
  html = html.replace(/src="data:(image\/(?:png|jpeg|gif|webp));base64,([^"]+)"/g, (_, type, data) => {
    const cid = `img${images.length + 1}.${Math.random().toString(36).slice(2, 8)}@raven`;
    images.push({ type, data, cid });
    return `src="cid:${cid}"`;
  });
  const R = `rel_${Math.random().toString(36).slice(2)}`;
  const A = `alt_${Math.random().toString(36).slice(2)}`;
  const head = [
    `To: ${to}`,
    `Subject: ${encWord(subject)}`,
    "MIME-Version: 1.0",
    ...(replyTo ? [`Reply-To: ${replyTo}`] : []),
    ...(unsubscribe ? [`List-Unsubscribe: <mailto:${unsubscribe}?subject=unsubscribe>`] : []),
    ...(inReplyTo ? [`In-Reply-To: ${inReplyTo}`, `References: ${references || inReplyTo}`] : []),
  ];
  const alt = [
    `--${A}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap(utf8b64(text)),
    `--${A}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap(utf8b64(html)),
    `--${A}--`,
  ];
  const body = images.length
    ? [
        `Content-Type: multipart/related; boundary="${R}"`,
        "",
        `--${R}`,
        `Content-Type: multipart/alternative; boundary="${A}"`,
        "",
        ...alt,
        ...images.flatMap((im) => [
          `--${R}`,
          `Content-Type: ${im.type}`,
          "Content-Transfer-Encoding: base64",
          `Content-ID: <${im.cid}>`,
          "Content-Disposition: inline",
          "",
          wrap(im.data),
        ]),
        `--${R}--`,
      ]
    : [`Content-Type: multipart/alternative; boundary="${A}"`, "", ...alt];
  return [...head, ...body].join("\r\n");
}

export async function send(msg) {
  const raw = toUrlSafe(utf8b64(buildMessage({ unsubscribe: account, ...msg })));
  const r = await call("/messages/send", { method: "POST", body: JSON.stringify({ raw, ...(msg.threadId ? { threadId: msg.threadId } : {}) }) });
  return { id: r.id, threadId: r.threadId };
}

// ---- replies ----

const header = (m, name) => m.payload?.headers?.find((h) => h.name.toLowerCase() === name)?.value || "";
export const emailOf = (from) => (from.match(/<([^>]+)>/)?.[1] || from).trim().toLowerCase();

// messages that arrived in the inbox since `since` (ms), newest first, up to `max`
export async function inboxSince(since, max = 500) {
  const q = `in:inbox -from:me after:${Math.floor(since / 1000)}`;
  const ids = [];
  let page = "";
  while (ids.length < max) {
    const r = await call(`/messages?maxResults=100&q=${encodeURIComponent(q)}${page ? `&pageToken=${page}` : ""}`);
    ids.push(...(r.messages || []));
    if (!r.nextPageToken) break;
    page = r.nextPageToken;
  }
  const out = [];
  for (let i = 0; i < ids.length && i < max; i += 8) {
    const batch = await Promise.all(
      ids.slice(i, i + 8).map((m) => call(`/messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Message-ID`)),
    );
    for (const m of batch)
      out.push({ id: m.id, threadId: m.threadId, t: Number(m.internalDate) || Date.now(), from: header(m, "from"), subject: header(m, "subject"), msgId: header(m, "message-id"), snippet: decode(m.snippet || "") });
  }
  return out;
}

const decode = (s) => {
  const t = document.createElement("textarea");
  t.innerHTML = s;
  return t.value;
};

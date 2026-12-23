// Google Drive sync for Raven.
// Raven's data (leads, pipeline, campaigns, tasks, notes, settings except the Anthropic key) is kept as one file,
// raven-data.json, in the hidden "app data" folder of the user's own Google Drive. Only Raven can see that folder:
// it doesn't show in Drive, and the permission Raven asks for (drive.appdata) can't open any other Drive file.
// Uploaded files (each workspace's Files tab) stay in this browser.
//
// Safety rules:
// - An empty copy never replaces one with leads without asking.
// - When two devices both changed, the person chooses which copy to keep; the other is kept as a backup.
// - Before Raven's file on Drive is replaced, a dated backup copy is kept there (the last 10, at most one every 6 hours,
//   plus one before every "keep this browser's copy" choice).
// The sign-in lasts about an hour. It is kept for this browser tab only (sessionStorage), so a refresh doesn't ask again.

import { loadGoogle } from "./gmail.js";

const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const FILE = "raven-data.json";
const META_KEY = "raven.sync";
const TOKEN_KEY = "raven.sync.token";
const DRIVE = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";
const BACKUP_EVERY = 6 * 3600_000;
const KEEP_BACKUPS = 10;

let token = null;
let expires = 0;
let client = null;
let clientId = "";
let hooks = null;
let busy = false;
let again = false;
let seq = 0; // counts local edits, so an edit made during an upload isn't marked as synced
let pushTimer = null;
let status = { kind: "off", text: "Sync is off" };

export const meta = () => {
  try { return JSON.parse(localStorage.getItem(META_KEY) || "{}"); } catch { return {}; }
};
const setMeta = (m) => localStorage.setItem(META_KEY, JSON.stringify({ ...meta(), ...m }));
export const isOn = () => !!meta().on;
export const isConnected = () => !!token && Date.now() < expires - 60_000;
export const getStatus = () => status;

const device = () => {
  const ua = navigator.userAgent;
  const b = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "computer";
  return `${b} on ${os}`;
};

function setStatus(kind, text) {
  status = { kind, text };
  hooks?.onStatus(status);
}

// Plain words for what can go wrong, with the fix
export function explain(err) {
  const m = `${err?.code || ""} ${err?.message || err || ""}`;
  if (/accessNotConfigured|has not been used in project|SERVICE_DISABLED|is disabled/i.test(m))
    return "The Google Drive API isn't turned on for your Google Cloud project yet. In Google Cloud Console, open APIs & Services → Library, search Google Drive API, click Enable, wait a minute, then try again.";
  if (/access_denied|not completed the Google verification|has not completed/i.test(m))
    return "Google blocked the sign-in. In Google Cloud Console, open Google Auth Platform → Audience, add the Google account you're signing in with under Test users, Save, then try again.";
  if (/origin_mismatch|redirect_uri_mismatch|not a valid origin/i.test(m))
    return `Google doesn't recognise this site. In Google Cloud Console → Credentials, open your OAuth client and add ${location.origin} to Authorized JavaScript origins, Save, wait a few minutes, then try again.`;
  if (/invalid_client|deleted_client|unauthorized_client|missing a project id/i.test(m))
    return "Google doesn't recognise that client ID. In Google Cloud Console, open APIs & Services → Credentials, find your OAuth 2.0 Client ID (type Web application), click the copy icon next to its Client ID, and paste it here. It ends in .apps.googleusercontent.com. Don't use the Client secret or the project ID.";
  if (/popup_failed_to_open|popup.*block/i.test(m))
    return "Your browser blocked the Google sign-in window. Allow pop-ups for this site (the icon at the right of the address bar), then try again.";
  if (/insufficient|scope/i.test(m)) return "Google Drive didn't get permission. Try again and tick the box that lets Raven see its own data in your Google Drive.";
  if (/Failed to fetch|NetworkError|network/i.test(m)) return "No connection to Google Drive right now. Your changes are kept in this browser and sync when you're back online.";
  return err?.message || String(err || "Google Drive sync didn't work.");
}

export function init(h) {
  hooks = h;
  try {
    const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null");
    if (t && t.expires > Date.now() + 60_000) ({ token, expires } = t);
  } catch {}
  if (!isOn()) return setStatus("off", "Sync is off");
  if (meta().dirty) seq = 1;
  startLoops();
  if (isConnected()) syncNow();
  else setStatus("paused", "Connect Google Drive to load your latest data");
}

let looping = false;
function startLoops() {
  if (looping) return;
  looping = true;
  setInterval(() => isOn() && syncNow(), 60_000);
  addEventListener("focus", () => isOn() && syncNow());
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && isOn() && syncNow());
  addEventListener("online", () => isOn() && syncNow());
}

// Must be called from a click: Google opens its sign-in window
export async function connect(id) {
  if (!id) throw new Error("Paste your Google client ID first.");
  await loadGoogle();
  if (!client || clientId !== id) {
    clientId = id;
    client = null;
  }
  const resp = await new Promise((ok, fail) => {
    client ||= window.google.accounts.oauth2.initTokenClient({ client_id: id, scope: SCOPE, callback: () => {} });
    client.callback = (r) => (r.error ? fail(new Error(r.error_description || r.error)) : ok(r));
    client.error_callback = (e) =>
      fail(new Error(e?.type === "popup_closed" ? "The Google window was closed before you finished." : e?.type === "popup_failed_to_open" ? "popup_failed_to_open" : e?.message || "Google sign-in didn't finish."));
    client.requestAccessToken({ prompt: meta().account ? "" : "select_account" });
  });
  if (!window.google.accounts.oauth2.hasGrantedAllScopes(resp, SCOPE)) throw new Error("insufficient scope");
  token = resp.access_token;
  expires = Date.now() + Number(resp.expires_in || 3600) * 1000;
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token, expires }));
  let account = meta().account || "";
  try {
    account = (await api(`${DRIVE}/about?fields=user(emailAddress)`)).user?.emailAddress || account;
  } catch {}
  const before = meta().account;
  if (before && account && before !== account) {
    // a different Google account has a different Drive: start fresh with it, and let the usual rules decide
    setMeta({ fileId: null, version: null });
  }
  setMeta({ on: true, account });
  startLoops();
  await syncNow();
  return account;
}

export function turnOff() {
  if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token, () => {});
  token = null;
  expires = 0;
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(META_KEY);
  setStatus("off", "Sync is off");
}

// A short fingerprint of the data, leaving out which workspace is open, so only real changes count
function fingerprint(d) {
  const { active, ...rest } = d || {};
  const str = JSON.stringify(rest);
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return `${str.length}:${h >>> 0}`;
}
const unchanged = () => !!meta().hash && fingerprint(hooks.getData()) === meta().hash;

// Called by Raven after every save
export function changed() {
  if (!isOn() || !hooks) return;
  if (unchanged()) return setMeta({ dirty: false });
  seq++;
  setMeta({ dirty: true });
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => syncNow(), 3000);
}

async function api(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${token}`, ...(opts.headers || {}) } });
  if (res.status === 401) {
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    const e = new Error("expired");
    e.code = "expired";
    throw e;
  }
  if (!res.ok) {
    let msg = `${res.status}`;
    try {
      const j = await res.json();
      msg = `${j.error?.errors?.[0]?.reason || ""} ${j.error?.message || msg}`.trim();
    } catch {}
    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }
  return opts.raw ? res : res.status === 204 ? null : res.json();
}

const FIELDS = "id,version,modifiedTime,appProperties";
async function findFile() {
  const q = encodeURIComponent(`name='${FILE}' and trashed=false`);
  const r = await api(`${DRIVE}/files?spaces=appDataFolder&q=${q}&orderBy=modifiedTime desc&fields=files(${FIELDS})`);
  return r.files?.[0] || null;
}

const download = (id) => api(`${DRIVE}/files/${id}?alt=media`);

async function upload(payload, id) {
  const leads = hooks.leadCount(payload.data);
  const metaBody = { appProperties: { leads: String(leads), device: payload.device.slice(0, 40), savedAt: String(payload.savedAt) } };
  if (!id) Object.assign(metaBody, { name: FILE, parents: ["appDataFolder"], mimeType: "application/json" });
  const start = await api(`${UPLOAD}/files${id ? `/${id}` : ""}?uploadType=resumable&fields=${FIELDS}`, {
    method: id ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "application/json" },
    body: JSON.stringify(metaBody),
    raw: true,
  });
  const loc = start.headers.get("Location");
  if (!loc) throw new Error("Google Drive didn't accept the upload. Try again in a minute.");
  const res = await fetch(loc, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!res.ok) throw new Error(`Google Drive upload failed (${res.status}). Try again in a minute.`);
  return res.json();
}

async function backupRemote(f, force = false) {
  const m = meta();
  if (!f || (!force && m.lastBackup && Date.now() - m.lastBackup < BACKUP_EVERY)) return;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  await api(`${DRIVE}/files/${f.id}/copy?fields=id`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: `raven-backup-${stamp}.json`, parents: ["appDataFolder"] }),
  });
  setMeta({ lastBackup: Date.now() });
  try {
    const q = encodeURIComponent("name contains 'raven-backup-' and trashed=false");
    const r = await api(`${DRIVE}/files?spaces=appDataFolder&q=${q}&orderBy=createdTime desc&fields=files(id)&pageSize=100`);
    for (const old of (r.files || []).slice(KEEP_BACKUPS)) await api(`${DRIVE}/files/${old.id}`, { method: "DELETE" });
  } catch {}
}

const payloadNow = () => ({ raven: 1, savedAt: Date.now(), device: device(), data: hooks.getData() });

async function push(f, { force = false } = {}) {
  const remoteLeads = Number(f?.appProperties?.leads || 0);
  if (f && !force && hooks.leadCount(hooks.getData()) === 0 && remoteLeads > 0) {
    // never let an empty copy replace one with leads without asking
    return choose(await download(f.id), f);
  }
  if (f) await backupRemote(f, force);
  const s = seq;
  const payload = payloadNow();
  const out = await upload(payload, f?.id);
  setMeta({ fileId: out.id, version: out.version, lastSync: Date.now(), hash: fingerprint(payload.data), ...(seq === s ? { dirty: false } : {}) });
  if (seq !== s) changed();
}

function apply(remote, f) {
  hooks.applyRemote(remote.data);
  seq = 0;
  setMeta({ fileId: f.id, version: f.version, dirty: false, lastSync: Date.now(), hash: fingerprint(hooks.getData()) });
  const n = hooks.leadCount(remote.data);
  hooks.toast(`Loaded your latest Raven from Google Drive (${n} ${n === 1 ? "lead" : "leads"}, saved ${when(remote.savedAt)} on ${remote.device || "another device"})`);
}

async function choose(remote, f) {
  const pick = await hooks.choose({
    driveLeads: hooks.leadCount(remote.data),
    driveWhen: when(remote.savedAt),
    driveDevice: remote.device || "another device",
    hereLeads: hooks.leadCount(hooks.getData()),
  });
  if (pick === "drive") return apply(remote, f); // Raven keeps this browser's copy as a backup first
  if (pick === "both") {
    hooks.applyRemote(hooks.merge(remote.data)); // this browser's copy is kept as a backup first
    changed();
  }
  return push(f, { force: true }); // Drive's copy is kept as a backup on Drive first
}

const same = (a, b) => JSON.stringify(a?.crm) === JSON.stringify(b?.crm) && JSON.stringify(a?.workspaces) === JSON.stringify(b?.workspaces);

export function when(t) {
  if (!t) return "earlier";
  const d = new Date(Number(t));
  const today = new Date().toDateString() === d.toDateString();
  return today ? `today at ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export async function syncNow() {
  if (!isOn() || !hooks) return;
  if (!isConnected()) return setStatus("paused", "Connect Google Drive to sync");
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  setStatus("busy", "Syncing…");
  try {
    if (meta().dirty && unchanged()) setMeta({ dirty: false });
    const m = meta();
    const f = await findFile();
    if (!f) {
      if (hooks.leadCount(hooks.getData()) > 0 || hooks.hasContent()) await push(null);
      else setMeta({ fileId: null, version: null, dirty: false });
    } else if (String(f.version) !== String(m.version)) {
      // Drive changed since this browser last synced (or this browser never synced)
      const remote = await download(f.id);
      if (!m.version) {
        if (!hooks.hasContent()) apply(remote, f);
        else if (hooks.leadCount(hooks.getData()) === 0 || hooks.leadCount(remote.data) === 0) {
          // one side has no leads yet (just tasks or settings): combine both without asking, nothing is lost
          hooks.applyRemote(hooks.merge(remote.data));
          changed();
          await push(f, { force: true });
          const n = hooks.leadCount(hooks.getData());
          hooks.toast(`Synced with Google Drive: ${n} ${n === 1 ? "lead" : "leads"} on every device`);
        }
        else if (same(remote.data, hooks.getData())) setMeta({ fileId: f.id, version: f.version, dirty: false, hash: fingerprint(hooks.getData()) });
        else await choose(remote, f);
      } else if (!m.dirty) apply(remote, f);
      else await choose(remote, f);
    } else if (m.dirty) await push(f);
    const now = await findFile().catch(() => null);
    setMeta({ lastSync: Date.now(), drive: now ? { leads: Number(now.appProperties?.leads || 0), savedAt: Number(now.appProperties?.savedAt || 0), device: now.appProperties?.device || "" } : null });
    setStatus("ok", `Synced ${when(Date.now())}${meta().account ? ` · ${meta().account}` : ""}`);
  } catch (e) {
    if (e.code === "expired") setStatus("paused", "Google sign-in ended. Reconnect to keep syncing");
    else setStatus("error", explain(e));
  } finally {
    busy = false;
    if (again) {
      again = false;
      setTimeout(syncNow, 500);
    }
  }
}

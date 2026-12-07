// Raven — document & media storage for each workspace.
// Files are kept in this browser's IndexedDB (much larger than localStorage).

const DB_NAME = "raven-files";
const STORE = "files";

let dbPromise;
function openDb() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" }).createIndex("ws", "ws");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const dbGetAll = (ws) => run("readonly", (s) => s.index("ws").getAll(ws));
const dbPut = (rec) => run("readwrite", (s) => s.put(rec));
const dbDelete = (id) => run("readwrite", (s) => s.delete(id));

// ---------- helpers ----------
const $ = (id) => document.getElementById(id);
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const isMedia = (type) => /^(image|video|audio)\//.test(type || "");
const ext = (name) => (name.match(/\.([^.]+)$/)?.[1] || "").toLowerCase();

export function fmtSize(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

function iconFor(rec) {
  const t = rec.type || "", e = ext(rec.name);
  if (t === "application/pdf" || e === "pdf") return "📕";
  if (t.startsWith("image/")) return "🖼️";
  if (t.startsWith("video/")) return "🎬";
  if (t.startsWith("audio/")) return "🎵";
  if (["doc", "docx", "rtf", "odt", "pages", "txt", "md"].includes(e)) return "📝";
  if (["xls", "xlsx", "csv", "numbers", "ods"].includes(e)) return "📊";
  if (["ppt", "pptx", "key", "odp"].includes(e)) return "📽️";
  if (["zip", "rar", "7z"].includes(e)) return "🗜️";
  return "📄";
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// ---------- zip (store only, no compression) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosTime(t) {
  const d = new Date(t);
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

async function makeZip(entries) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  for (const e of entries) {
    const data = new Uint8Array(await e.blob.arrayBuffer());
    const name = enc.encode(e.path);
    const crc = crc32(data);
    const { time, date } = dosTime(e.date);

    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true); // UTF-8 names
    h.setUint16(10, time, true);
    h.setUint16(12, date, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, data.length, true);
    h.setUint16(26, name.length, true);
    parts.push(h, name, data);

    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint16(12, time, true);
    c.setUint16(14, date, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true);
    c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, offset, true);
    central.push(c, name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((a, p) => a + p.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end], { type: "application/zip" });
}

// ---------- UI ----------
let ctx;
let kind = "doc"; // "doc" | "media"
let files = [];
let thumbUrls = [];
let current = null;
let previewUrl = null;

export function initFiles(context) {
  ctx = context;
  document.querySelectorAll("#fileTabs [data-kind]").forEach(
    (b) => (b.onclick = () => {
      kind = b.dataset.kind;
      $("fileFolder").value = "";
      draw();
    }),
  );
  $("fileSearch").oninput = draw;
  $("fileFolder").onchange = draw;
  $("fileSort").onchange = draw;
  $("fileInput").onchange = async (e) => {
    await upload([...e.target.files]);
    e.target.value = "";
  };
  $("fileZip").onclick = downloadAll;

  const card = $("filesCard");
  card.addEventListener("dragover", (e) => {
    if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
    e.preventDefault();
    card.classList.add("dragging");
  });
  card.addEventListener("dragleave", (e) => {
    if (!card.contains(e.relatedTarget)) card.classList.remove("dragging");
  });
  card.addEventListener("drop", (e) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    card.classList.remove("dragging");
    upload([...e.dataTransfer.files]);
  });

  $("fdClose").onclick = () => $("fileDlg").close();
  $("fileDlg").addEventListener("close", () => {
    $("fdView").replaceChildren(); // stops any playing video/audio
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    current = null;
  });
  $("fdDownload").onclick = () => current && downloadBlob(current.blob, current.name);
  $("fdRename").onclick = async () => {
    if (!current) return;
    const name = prompt("New name:", current.name);
    if (!name || !name.trim() || name === current.name) return;
    current.name = name.trim();
    await dbPut(current);
    $("fdName").textContent = current.name;
    refresh();
  };
  $("fdMove").onclick = async () => {
    if (!current) return;
    const folder = prompt("Move to folder (leave empty for no folder):", current.folder || "");
    if (folder === null) return;
    current.folder = folder.trim();
    await dbPut(current);
    $("fdMeta").textContent = metaText(current);
    refresh();
    ctx.toast(current.folder ? `Moved to “${current.folder}”` : "Moved out of folder");
  };
  $("fdDelete").onclick = async () => {
    if (!current || !confirm(`Delete “${current.name}”? This can't be undone.`)) return;
    await dbDelete(current.id);
    $("fileDlg").close();
    refresh();
    ctx.toast("File deleted");
  };
}

// Reload the current workspace's files from storage and redraw.
export async function refresh() {
  const ws = ctx.getWs();
  try {
    const all = await dbGetAll(ws);
    if (ws !== ctx.getWs()) return; // workspace changed while loading
    files = all;
  } catch {
    files = [];
    ctx.toast("This browser won't let Raven store files (private browsing?)");
  }
  draw();
  updateStorage();
}

function visible() {
  const q = $("fileSearch").value.trim().toLowerCase();
  const folder = $("fileFolder").value;
  const sort = $("fileSort").value;
  const list = files.filter(
    (f) => f.kind === kind && (!folder || f.folder === folder) && (!q || `${f.name} ${f.folder || ""}`.toLowerCase().includes(q)),
  );
  const cmp = {
    name: (a, b) => a.name.localeCompare(b.name),
    size: (a, b) => b.size - a.size,
    new: (a, b) => b.added - a.added,
  }[sort];
  return list.sort(cmp);
}

function metaText(f) {
  return `${fmtSize(f.size)}${f.folder ? ` · Folder: ${f.folder}` : ""} · Added ${new Date(f.added).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`;
}

function draw() {
  const el = ctx.el;
  thumbUrls.forEach((u) => URL.revokeObjectURL(u));
  thumbUrls = [];

  document.querySelectorAll("#fileTabs [data-kind]").forEach((b) => {
    const n = files.filter((f) => f.kind === b.dataset.kind).length;
    b.classList.toggle("active", b.dataset.kind === kind);
    b.textContent = `${b.dataset.kind === "doc" ? "📄 Documents" : "🖼️ Media"}${n ? ` (${n})` : ""}`;
  });
  $("filesTitle").textContent = `${kind === "doc" ? "Documents" : "Media"} · ${ctx.wsName()}`;
  $("dropText").innerHTML =
    kind === "doc"
      ? "Drag documents here (PDFs, Word, spreadsheets, scans…) or click <strong>+ Upload</strong>."
      : "Drag photos, videos or audio here or click <strong>+ Upload</strong>.";
  $("fileInput").accept = kind === "media" ? "image/*,video/*,audio/*" : "";

  // folder filter + folder suggestions
  const sel = $("fileFolder");
  const keep = sel.value;
  const kindFolders = [...new Set(files.filter((f) => f.kind === kind && f.folder).map((f) => f.folder))].sort();
  sel.replaceChildren(el("option", { value: "" }, "All folders"), ...kindFolders.map((f) => el("option", { value: f }, f)));
  if (kindFolders.includes(keep)) sel.value = keep;
  const suggestions = [...new Set([...files.map((f) => f.folder).filter(Boolean), ...ctx.folderSuggestions()])].sort();
  $("folderList").replaceChildren(...suggestions.map((f) => el("option", { value: f })));

  const list = visible();
  const total = files.filter((f) => f.kind === kind).length;
  $("fileEmpty").hidden = list.length > 0;
  $("fileEmpty").textContent = total
    ? "Nothing matches your search."
    : `No ${kind === "doc" ? "documents" : "media"} in ${ctx.wsName()} yet.`;

  if (!list.length) return $("fileList").replaceChildren();

  if (kind === "doc") {
    $("fileList").replaceChildren(
      el(
        "table",
        { class: "log" },
        el("thead", {}, el("tr", {}, el("th", {}, "Name"), el("th", {}, "Folder"), el("th", {}, "Size"), el("th", {}, "Added"), el("th", {}))),
        el(
          "tbody",
          {},
          ...list.map((f) =>
            el(
              "tr",
              { class: "clickable", onclick: () => openFile(f) },
              el("td", {}, el("span", { class: "file-name" }, iconFor(f), el("span", { title: f.name }, f.name))),
              el("td", {}, f.folder || ""),
              el("td", {}, fmtSize(f.size)),
              el("td", {}, new Date(f.added).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })),
              el("td", {}, el("button", {
                class: "link-btn",
                type: "button",
                title: "Download",
                onclick: (e) => {
                  e.stopPropagation();
                  downloadBlob(f.blob, f.name);
                },
              }, "Download")),
            ),
          ),
        ),
      ),
    );
  } else {
    $("fileList").replaceChildren(
      el(
        "div",
        { class: "media-grid" },
        ...list.map((f) => {
          let thumb;
          if (f.type.startsWith("image/") || f.type.startsWith("video/")) {
            const url = URL.createObjectURL(f.blob);
            thumbUrls.push(url);
            thumb = f.type.startsWith("image/")
              ? el("img", { src: url, alt: f.name, loading: "lazy" })
              : el("video", { src: url, preload: "metadata", muted: "" });
          } else thumb = iconFor(f);
          return el(
            "button",
            { class: "media-tile", type: "button", onclick: () => openFile(f), title: f.name },
            el("div", { class: "media-thumb" }, thumb, f.type.startsWith("video/") ? el("span", { class: "badge" }, "▶ Video") : null),
            el("div", { class: "media-cap" }, f.name, el("small", {}, `${fmtSize(f.size)}${f.folder ? ` · ${f.folder}` : ""}`)),
          );
        }),
      ),
    );
  }
}

async function upload(list) {
  if (!list.length) return;
  const ws = ctx.getWs();
  const folder = $("uploadFolder").value.trim();
  let saved = 0, toDocs = 0;
  for (const file of list) {
    // In Media, non-media files go to Documents instead.
    const k = kind === "media" && !isMedia(file.type) ? "doc" : kind;
    if (k !== kind) toDocs++;
    try {
      await dbPut({ id: newId(), ws, kind: k, name: file.name, type: file.type || "", size: file.size, folder, added: Date.now(), blob: file });
      saved++;
    } catch (err) {
      ctx.toast(err?.name === "QuotaExceededError" ? "Out of storage space. Delete or download some files first." : `Couldn't save ${file.name}`);
      break;
    }
  }
  // Ask the browser not to clear these files when space runs low.
  navigator.storage?.persist?.().catch(() => {});
  if (saved) ctx.toast(`Saved ${saved} file${saved === 1 ? "" : "s"}${folder ? ` to “${folder}”` : ""}${toDocs ? ` · ${toDocs} went to Documents` : ""}`);
  if (ws === ctx.getWs()) refresh();
}

function openFile(f) {
  const el = ctx.el;
  current = f;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(f.blob);
  const t = f.type || "";
  let view;
  if (t.startsWith("image/")) view = el("img", { src: previewUrl, alt: f.name });
  else if (t.startsWith("video/")) view = el("video", { src: previewUrl, controls: "" });
  else if (t.startsWith("audio/")) view = el("audio", { src: previewUrl, controls: "" });
  else if (t === "application/pdf" || ext(f.name) === "pdf") view = el("iframe", { src: previewUrl, title: f.name });
  else if ((t.startsWith("text/") || ["txt", "md", "csv", "json"].includes(ext(f.name))) && f.size < 2 * 1024 * 1024) {
    view = el("pre", {}, "Loading…");
    f.blob.text().then((txt) => (view.textContent = txt));
  } else view = el("p", { class: "muted" }, `${iconFor(f)} No preview for this kind of file. Click Download to open it.`);
  $("fdName").textContent = f.name;
  $("fdName").title = f.name;
  $("fdView").replaceChildren(view);
  $("fdMeta").textContent = metaText(f);
  $("fileDlg").showModal();
}

async function downloadAll() {
  const list = visible();
  if (!list.length) return ctx.toast("No files to download");
  const total = list.reduce((a, f) => a + f.size, 0);
  if (total > 3.5 * 1024 ** 3) return ctx.toast("That's over 3.5 GB. Filter by folder and download in parts.");
  const btn = $("fileZip");
  btn.disabled = true;
  btn.textContent = "Preparing…";
  try {
    const used = new Set();
    const entries = list.map((f) => {
      const base = f.folder ? `${f.folder.replace(/[\\/:*?"<>|]/g, "-")}/${f.name}` : f.name;
      let path = base;
      for (let i = 2; used.has(path.toLowerCase()); i++) path = base.replace(/(\.[^.\/]*)?$/, ` (${i})$1`);
      used.add(path.toLowerCase());
      return { path, blob: f.blob, date: f.added };
    });
    const zip = await makeZip(entries);
    const day = new Date().toISOString().slice(0, 10);
    downloadBlob(zip, `${ctx.wsName()} ${kind === "doc" ? "Documents" : "Media"} ${day}.zip`);
  } catch {
    ctx.toast("Couldn't build the zip. Try fewer files at a time.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Download all";
  }
}

async function updateStorage() {
  const mine = files.reduce((a, f) => a + f.size, 0);
  let text = `${ctx.wsName()}: ${fmtSize(mine)}`;
  try {
    const est = await navigator.storage?.estimate?.();
    if (est?.quota) text += ` · ${fmtSize(est.quota - (est.usage || 0))} free in this browser`;
  } catch {}
  $("storageInfo").textContent = text;
}

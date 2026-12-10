// A small rich text editor for email bodies: fonts, sizes, colours, lists,
// alignment, links and images, with HTML that email apps understand (inline styles).

const FONTS = [
  ["Arial", "Arial, Helvetica, sans-serif"],
  ["Georgia", "Georgia, serif"],
  ["Times New Roman", "'Times New Roman', Times, serif"],
  ["Verdana", "Verdana, Geneva, sans-serif"],
  ["Trebuchet", "'Trebuchet MS', sans-serif"],
  ["Tahoma", "Tahoma, sans-serif"],
  ["Courier", "'Courier New', Courier, monospace"],
];
// execCommand fontSize takes 1–7; these are the ones worth offering
const SIZES = [["Small", "2"], ["Normal", "3"], ["Medium", "4"], ["Large", "5"], ["Extra large", "6"], ["Huge", "7"]];
const SIZE_PX = { 1: "10px", 2: "13px", 3: "16px", 4: "18px", 5: "24px", 6: "32px", 7: "48px" };
const BLOCKS = [["Paragraph", "P"], ["Heading", "H2"], ["Subheading", "H3"], ["Quote", "BLOCKQUOTE"]];

// ---------- Safe HTML ----------
const TAGS = new Set(["P", "DIV", "BR", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "SPAN", "FONT", "A", "UL", "OL", "LI", "H1", "H2", "H3", "H4", "BLOCKQUOTE", "IMG", "HR", "SUB", "SUP"]);
const STYLES = new Set(["font-family", "font-size", "font-weight", "font-style", "text-decoration", "text-decoration-line", "color", "background-color", "text-align", "margin-left", "padding-left", "max-width"]);
const safeUrl = (u, img) => {
  try {
    const p = new URL(u, "https://x.invalid/");
    if (p.origin === "https://x.invalid") return null;
    if (img) return p.protocol === "https:" ? p.href : null;
    return ["https:", "http:", "mailto:", "tel:"].includes(p.protocol) ? p.href : null;
  } catch {
    return null;
  }
};

const DATA_IMG = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/;
const imgSrc = (u) => (DATA_IMG.test(u || "") ? u : safeUrl(u, true));

export function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html");
  const clean = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) continue;
      if (child.nodeType !== Node.ELEMENT_NODE) { child.remove(); continue; }
      if (!TAGS.has(child.tagName)) {
        // keep the text of unknown wrappers, drop scripts, styles and the like entirely
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "HEAD", "META", "LINK", "TITLE", "SVG", "MATH", "FORM", "INPUT", "BUTTON", "SELECT", "TEXTAREA"].includes(child.tagName)) child.remove();
        else { clean(child); child.replaceWith(...child.childNodes); }
        continue;
      }
      const keep = {};
      if (child.tagName === "A") { const h = safeUrl(child.getAttribute("href")); if (h) keep.href = h; }
      if (child.tagName === "IMG") {
        const s = imgSrc(child.getAttribute("src"));
        if (!s) { child.remove(); continue; }
        keep.src = s;
        keep.alt = child.getAttribute("alt") || "";
        const w = parseInt(child.getAttribute("width"), 10);
        if (w > 0 && w <= 1200) keep.width = String(w);
      }
      if (child.tagName === "FONT") {
        if (/^[1-7]$/.test(child.getAttribute("size") || "")) keep.size = child.getAttribute("size");
        if (child.getAttribute("face")) keep.face = child.getAttribute("face").slice(0, 100);
        if (/^#?[\w(),.\s%]+$/.test(child.getAttribute("color") || "")) keep.color = child.getAttribute("color");
      }
      const style = [];
      for (const prop of child.style || []) {
        const v = child.style.getPropertyValue(prop);
        if (STYLES.has(prop) && !/url\(|expression|javascript:/i.test(v)) style.push(`${prop}: ${v}`);
      }
      for (const a of [...child.attributes]) child.removeAttribute(a.name);
      for (const [k, v] of Object.entries(keep)) child.setAttribute(k, v);
      if (style.length) child.setAttribute("style", style.join("; "));
      if (child.tagName === "A") {
        // a link whose address was unsafe or missing is just text
        if (!keep.href) { clean(child); child.replaceWith(...child.childNodes); continue; }
        child.setAttribute("target", "_blank");
        child.setAttribute("rel", "noopener");
      }
      clean(child);
    }
  };
  clean(doc.body);
  return doc.body.innerHTML;
}

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Plain text (from an older campaign, or a Raven draft) to HTML paragraphs, with web addresses made into links
export function textToHtml(text) {
  return String(text || "")
    .trim()
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>").replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}">${u}</a>`)}</p>`)
    .join("");
}

// Raven's draft to HTML: **bold**, *italic*, [text](https://…), "- " bullets, "1. " lists,
// and {{image:N}} on its own line for the Nth picture the user gave Raven
export function draftToHtml(text, images = []) {
  const inline = (t) =>
    escapeHtml(t)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, (m, label, url) => (safeUrl(url) ? `<a href="${url}">${label}</a>` : label))
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
      .replace(/(^|[\s(])(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, (m, pre, url) => `${pre}<a href="${url}">${url}</a>`);
  const used = new Set();
  const out = [];
  for (const block of String(text || "").trim().split(/\n{2,}/)) {
    const lines = block.split("\n");
    const img = /^\s*\{\{\s*image\s*:\s*(\d+)\s*\}\}\s*$/i;
    if (lines.every((l) => img.test(l))) {
      for (const l of lines) {
        const n = +img.exec(l)[1], im = images[n - 1];
        if (im) { used.add(n); out.push(`<p><img src="${escapeHtml(im.src)}" alt="${escapeHtml(im.alt || "")}" style="max-width:100%"${im.width ? ` width="${Math.min(600, im.width)}"` : ""}></p>`); }
      }
    } else if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
      out.push(`<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-•*]\s+/, ""))}</li>`).join("")}</ul>`);
    } else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
      out.push(`<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`);
    } else {
      out.push(`<p>${lines.map(inline).join("<br>")}</p>`);
    }
  }
  return out.join("");
}

// A picture from the computer, made small enough for email: at most 1000px wide
export async function fileToImage(file) {
  if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) throw new Error("Use a PNG, JPG, GIF or WebP picture");
  const asDataUrl = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  const bmp = await createImageBitmap(file);
  const width = Math.min(1000, bmp.width);
  // small pictures and GIFs (which may move) are kept as they are
  if ((file.type === "image/gif" && file.size < 1.5e6) || (bmp.width <= 1000 && file.size < 250e3)) {
    return { src: await asDataUrl(file), width: bmp.width, alt: file.name.replace(/\.\w+$/, "") };
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((bmp.height * width) / bmp.width);
  const g = canvas.getContext("2d");
  const png = file.type === "image/png";
  if (!png) { g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); }
  g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  let blob = await new Promise((ok) => canvas.toBlob(ok, png ? "image/png" : "image/jpeg", 0.85));
  if (png && blob.size > 400e3) {
    // a large PNG (usually a photo or screenshot) is smaller as JPG
    g.globalCompositeOperation = "destination-over";
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  }
  return { src: await asDataUrl(blob), width, alt: file.name.replace(/\.\w+$/, "") };
}

// HTML to plain text, for email links that can only carry text: links become "text (address)"
export function htmlToText(html) {
  const doc = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html");
  let out = "";
  const walk = (node, listType, index) => {
    for (const n of node.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) { out += n.textContent.replace(/\s+/g, " "); continue; }
      if (n.nodeType !== Node.ELEMENT_NODE) continue;
      const t = n.tagName;
      if (t === "BR") { out += "\n"; continue; }
      if (t === "HR") { out += "\n----------\n"; continue; }
      if (t === "IMG") { if (n.getAttribute("alt")) out += `[${n.getAttribute("alt")}]`; continue; }
      if (t === "UL" || t === "OL") { out += "\n"; let i = 0; for (const li of n.children) { if (li.tagName === "LI") { out += t === "OL" ? `${++i}. ` : "• "; walk(li); out += "\n"; } } continue; }
      const block = /^(P|DIV|H\d|BLOCKQUOTE|LI)$/.test(t);
      if (block && out && !out.endsWith("\n")) out += "\n";
      if (t === "A") {
        const href = n.getAttribute("href") || "";
        const text = n.textContent.trim();
        out += !href || text === href || `mailto:${text}` === href ? text || href : `${text} (${href.replace(/^mailto:/, "")})`;
        continue;
      }
      walk(n, listType, index);
      if (block) out += t === "P" || /^H/.test(t) ? "\n\n" : "\n";
    }
  };
  walk(doc.body);
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// Inline the font sizes as pixels, so every email app shows the same size
function emailReady(html) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  for (const f of doc.querySelectorAll("font[size]")) {
    f.style.fontSize = SIZE_PX[f.getAttribute("size")] || "";
    f.removeAttribute("size");
  }
  // empty paragraphs left by the editor would add uneven gaps in the email
  for (const p of doc.querySelectorAll("p")) if (!p.textContent.trim() && !p.querySelector("img, br")) p.remove();
  for (const p of doc.querySelectorAll("p")) if (!p.style.margin) p.style.margin = "0 0 12px";
  return doc.body.innerHTML;
}

// A whole email: body, then the footer, in one plain, widely supported wrapper
export function emailHtml(bodyHtml, footerText) {
  const footer = footerText?.trim()
    ? `<hr style="border:none;border-top:1px solid #ddd;margin:24px 0 12px"><div style="font-size:12px;color:#666">${escapeHtml(footerText.trim()).replace(/\n/g, "<br>")}</div>`
    : "";
  return `<div style="font-family:Arial, Helvetica, sans-serif;font-size:16px;line-height:1.5;color:#222">${emailReady(sanitizeHtml(bodyHtml))}${footer}</div>`;
}

// ---------- The editor ----------
export function createEditor({ toolbar, area, el, toast, mergeFields = [] }) {
  let saved = null; // selection, kept while a menu or dialog has focus
  const remember = () => {
    const s = getSelection();
    if (s.rangeCount && area.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange();
  };
  const restore = () => {
    area.focus();
    if (saved) { const s = getSelection(); s.removeAllRanges(); s.addRange(saved); }
  };
  const exec = (cmd, value = null) => {
    restore();
    document.execCommand("styleWithCSS", false, cmd !== "fontSize");
    document.execCommand(cmd, false, value);
    remember();
    area.dispatchEvent(new Event("input"));
    refresh();
  };

  const btn = (label, title, onclick, extra = {}) =>
    el("button", { type: "button", class: "rt-btn", title, "aria-label": title, onmousedown: (e) => e.preventDefault(), onclick, ...extra }, label);
  const select = (title, options, onchange) => {
    const s = el("select", { class: "rt-select", title, "aria-label": title }, ...options.map(([label, value]) => el("option", { value }, label)));
    s.addEventListener("mousedown", remember);
    s.addEventListener("focus", remember);
    s.onchange = () => { onchange(s.value); };
    return s;
  };
  const color = (label, title, cmd) => {
    const input = el("input", { type: "color", value: cmd === "foreColor" ? "#7a1e3a" : "#f6e27f", "aria-label": title });
    input.addEventListener("mousedown", remember);
    input.addEventListener("focus", remember);
    input.oninput = () => exec(cmd, input.value);
    return el("label", { class: "rt-btn rt-color", title }, el("span", { class: cmd === "foreColor" ? "rt-a" : "rt-hl" }, label), input);
  };

  const blockSel = select("Text style", BLOCKS, (v) => exec("formatBlock", v));
  const fontSel = select("Font", [["Font", ""], ...FONTS], (v) => { if (v) exec("fontName", v); fontSel.value = ""; });
  const sizeSel = select("Font size", [["Size", ""], ...SIZES], (v) => { if (v) exec("fontSize", v); sizeSel.value = ""; });

  const link = () => {
    remember();
    const sel = getSelection();
    const current = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement)?.closest("a");
    const url = prompt("Link address (https://… or an email address):", current?.getAttribute("href") || "https://");
    if (url == null) return;
    let href = url.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) href = `mailto:${href}`;
    else if (href && !/^[a-z]+:/i.test(href)) href = `https://${href}`;
    if (!safeUrl(href) || href === "https://") return toast("That doesn't look like a web or email address");
    if (saved && saved.collapsed && !current) {
      const text = prompt("Text to show for the link:", url.trim()) || url.trim();
      exec("insertHTML", `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`);
    } else exec("createLink", href);
  };
  const insertImage = (im) =>
    exec("insertHTML", `<img src="${escapeHtml(im.src)}" alt="${escapeHtml(im.alt || "")}" style="max-width:100%"${im.width ? ` width="${Math.min(600, im.width)}"` : ""}>`);
  const picker = el("input", { type: "file", accept: "image/png,image/jpeg,image/gif,image/webp", hidden: "" });
  picker.onchange = async () => {
    const f = picker.files[0];
    picker.value = "";
    if (!f) return;
    try {
      const im = await fileToImage(f);
      im.alt = prompt("Short description of the picture (shown if it doesn't load):", im.alt) ?? im.alt;
      insertImage(im);
    } catch (e) {
      toast(e.message || "Couldn't open that picture");
    }
  };
  const uploadImage = () => { remember(); picker.click(); };
  const image = () => {
    remember();
    const url = prompt("Image address (must start with https://). Upload the picture somewhere public first, such as your website.", "https://");
    if (!url) return;
    const src = safeUrl(url.trim(), true);
    if (!src) return toast("The image address must start with https://");
    const alt = prompt("Short description of the image (shown if it doesn't load):", "") || "";
    exec("insertHTML", `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" style="max-width:100%">`);
  };
  const merge = mergeFields.length
    ? select("Insert a personal field", [["Insert field", ""], ...mergeFields], (v) => { if (v) exec("insertText", v); merge.value = ""; })
    : null;

  const group = (...kids) => el("div", { class: "rt-group" }, ...kids);
  toolbar.replaceChildren(
    group(blockSel, fontSel, sizeSel),
    group(
      btn(el("b", {}, "B"), "Bold (Ctrl+B)", () => exec("bold"), { "data-cmd": "bold" }),
      btn(el("i", {}, "I"), "Italic (Ctrl+I)", () => exec("italic"), { "data-cmd": "italic" }),
      btn(el("u", {}, "U"), "Underline (Ctrl+U)", () => exec("underline"), { "data-cmd": "underline" }),
      btn(el("s", {}, "S"), "Strikethrough", () => exec("strikeThrough"), { "data-cmd": "strikeThrough" }),
      color("A", "Text colour", "foreColor"),
      color("A", "Highlight colour", "hiliteColor"),
    ),
    group(
      btn("⁝≡", "Bulleted list", () => exec("insertUnorderedList"), { "data-cmd": "insertUnorderedList" }),
      btn("1.", "Numbered list", () => exec("insertOrderedList"), { "data-cmd": "insertOrderedList" }),
      btn("⇤", "Decrease indent", () => exec("outdent")),
      btn("⇥", "Increase indent", () => exec("indent")),
    ),
    group(
      btn("⯇≡", "Align left", () => exec("justifyLeft"), { "data-cmd": "justifyLeft" }),
      btn("≡", "Center", () => exec("justifyCenter"), { "data-cmd": "justifyCenter" }),
      btn("≡⯈", "Align right", () => exec("justifyRight"), { "data-cmd": "justifyRight" }),
    ),
    group(
      btn("🔗", "Insert or edit link", link),
      btn("⛓︎̸", "Remove link", () => exec("unlink")),
      btn("🖼", "Insert a picture from your computer", uploadImage),
      btn("🌐", "Insert a picture from a web address", image),
      picker,
      btn("―", "Divider line", () => exec("insertHorizontalRule")),
    ),
    group(
      ...(merge ? [merge] : []),
      btn("⌫", "Clear formatting", () => { exec("removeFormat"); exec("unlink"); }),
      btn("↶", "Undo (Ctrl+Z)", () => exec("undo")),
      btn("↷", "Redo (Ctrl+Y)", () => exec("redo")),
    ),
  );

  // show which styles are on where the cursor is
  const refresh = () => {
    for (const b of toolbar.querySelectorAll("[data-cmd]")) {
      let on = false;
      try { on = document.queryCommandState(b.dataset.cmd); } catch {}
      b.classList.toggle("on", !!on);
      b.setAttribute("aria-pressed", String(!!on));
    }
    let block = "";
    try { block = String(document.queryCommandValue("formatBlock") || "").toUpperCase(); } catch {}
    blockSel.value = BLOCKS.some(([, v]) => v === block) ? block : "P";
  };
  // remember the cursor as you type and click, so menus and buttons act where you left off
  for (const ev of ["keyup", "mouseup", "input", "focus"]) area.addEventListener(ev, remember);
  document.addEventListener("selectionchange", () => { if (area.contains(getSelection().anchorNode)) { remember(); refresh(); } });

  // Enter starts a new paragraph (<p>), which email apps space consistently
  document.execCommand("defaultParagraphSeparator", false, "p");
  // typing always starts inside a paragraph, so the first line is formatted like the rest
  const ensureParagraph = () => {
    if (area.firstChild) return;
    area.innerHTML = "<p><br></p>";
    const r = document.createRange();
    r.setStart(area.firstChild, 0);
    r.collapse(true);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  };
  area.addEventListener("focus", ensureParagraph);

  // pasting from Word, Google Docs or a web page keeps simple formatting and drops the rest
  area.addEventListener("paste", (e) => {
    const html = e.clipboardData.getData("text/html");
    const text = e.clipboardData.getData("text/plain");
    e.preventDefault();
    document.execCommand("insertHTML", false, html ? sanitizeHtml(html) : textToHtml(text));
  });
  area.addEventListener("drop", (e) => e.preventDefault()); // dropped files would become local images
  area.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); link(); }
  });
  // open links with Ctrl/Cmd-click, as in other editors
  area.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a && (e.ctrlKey || e.metaKey) && safeUrl(a.getAttribute("href"))) window.open(a.href, "_blank", "noopener");
  });

  return {
    getHtml: () => sanitizeHtml(area.innerHTML),
    setHtml: (html) => { area.innerHTML = sanitizeHtml(html); saved = null; refresh(); },
    isEmpty: () => !area.textContent.trim() && !area.querySelector("img"),
    insertImage: (im) => insertImage(im),
  };
}

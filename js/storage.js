/* Before 2027 — Text sanitization, formatting & on-device localStorage autosave */

const ALLOWED_INKS = new Set([
  "#171717",
  "#5a4424",
  "#796631",
  "#1f3a5c",
  "#2c4c3b",
  "#5b2c43"
]);

const ALLOWED_HLS = new Set([
  "transparent",
  "#fff6c7",
  "#fce4d8",
  "#e6f2e2",
  "#e4f0fa"
]);

const MAX_FIELD_CHARS = 50000;
const MAX_HTML_DEPTH = 32;
const MAX_COVER_IMAGE_CHARS = 2000000;
const COVER_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function sanitizeInk(val, fallback = "#171717") {
  if (typeof val !== "string") return fallback;
  const lower = val.trim().toLowerCase();
  return ALLOWED_INKS.has(lower) ? lower : fallback;
}

function sanitizeHl(val, fallback = "transparent") {
  if (typeof val !== "string") return fallback;
  const lower = val.trim().toLowerCase();
  return ALLOWED_HLS.has(lower) ? lower : fallback;
}

function sanitizeName(val) {
  if (typeof val !== "string") return "";
  return val.replace(/[\r\n\x00-\x1f\x7f]/g, "").trim().slice(0, 40);
}

function isValidCoverImage(val) {
  return (
    typeof val === "string" &&
    val.length > 0 &&
    val.length <= MAX_COVER_IMAGE_CHARS &&
    COVER_IMAGE_RE.test(val)
  );
}

function escapeCssUrl(val) {
  return String(val || "")
    .replace(/[\r\n\x00-\x1f\x7f]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function isSafeFontKey(key) {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(FONT_MAP, key);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function prose(paragraphs) {
  return `<div class="prose">${paragraphs.map((p) => `<p>${p}</p>`).join("")}</div>`;
}

function countWords(text) {
  const trimmed = String(text || "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function answeredQuestionsCount() {
  return questions.filter((q) => (state["q" + q.n] || "").trim().length > 0).length;
}

function totalFilledCount() {
  return fields.filter((key) => (state[key] || "").trim().length > 0).length;
}

function rgbToHex(color) {
  if (!color) return "";
  if (color.startsWith("#")) return color;
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return "";
  return "#" + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("");
}

function sanitizeAnswerHtml(raw) {
  const tpl = document.createElement("template");
  tpl.innerHTML = String(raw || "").slice(0, MAX_FIELD_CHARS);
  function walk(node, depth) {
    if (depth > MAX_HTML_DEPTH) return "";
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(node.textContent);
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = node.tagName.toUpperCase();
    if (tag === "BR") return "<br>";
    const inner = Array.from(node.childNodes).map((child) => walk(child, depth + 1)).join("");
    if (tag === "MARK") {
      const bg = (node.style && node.style.backgroundColor ? rgbToHex(node.style.backgroundColor) : "").toLowerCase();
      const chosen = ALLOWED_MARKS.has(bg) ? bg : "#fff2a6";
      return `<mark class="hl-mark" style="background-color:${chosen}">${inner}</mark>`;
    }
    if (tag === "DIV" || tag === "P") {
      if (!inner) return "<br>";
      return inner.endsWith("<br>") ? inner : `${inner}<br>`;
    }
    return inner;
  }
  return Array.from(tpl.content.childNodes).map((child) => walk(child, 0)).join("").replace(/(<br>)+$/, "");
}


/* ---------- On-Device Autosave (localStorage only — never sent online) ---------- */

function formatSavedTime(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Saved on this device";
    return `Saved ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  } catch (_) {
    return "Saved on this device";
  }
}

function saveToDeviceNow() {
  try {
    const payload = {
      version: 2,
      state,
      stateHtml,
      prefs: {
        name: prefs.name,
        font: prefs.font,
        ink: prefs.ink,
        hl: prefs.hl,
        textSize: prefs.textSize,
        wide: prefs.wide,
        sound: prefs.sound,
        coverImage: prefs.coverImage,
        theme: prefs.theme
      },
      hasAskedName,
      lastPage: currentPage,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    if (saveBadge) {
      saveBadge.classList.remove("is-saving");
      saveBadge.textContent = formatSavedTime(payload.updatedAt);
    }
    return true;
  } catch (_) {
    if (saveBadge) {
      saveBadge.classList.remove("is-saving");
      saveBadge.textContent = "Storage full / off (this tab only)";
    }
    return false;
  }
}

function scheduleSave() {
  if (saveBadge) {
    saveBadge.classList.add("is-saving");
    saveBadge.textContent = "Saving...";
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveToDeviceNow, 180);
}

function loadFromDevice() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;

    if (data.state && typeof data.state === "object" && !Array.isArray(data.state)) {
      for (const key of fields) {
        if (typeof data.state[key] === "string") state[key] = data.state[key].slice(0, MAX_FIELD_CHARS);
      }
    }
    if (data.stateHtml && typeof data.stateHtml === "object" && !Array.isArray(data.stateHtml)) {
      for (const key of fields) {
        if (typeof data.stateHtml[key] === "string") stateHtml[key] = sanitizeAnswerHtml(data.stateHtml[key]);
      }
    }
    if (data.prefs && typeof data.prefs === "object" && !Array.isArray(data.prefs)) {
      if (typeof data.prefs.name === "string") prefs.name = sanitizeName(data.prefs.name);
      if (isSafeFontKey(data.prefs.font)) prefs.font = data.prefs.font;
      if (typeof data.prefs.ink === "string") prefs.ink = sanitizeInk(data.prefs.ink, prefs.ink);
      if (typeof data.prefs.hl === "string") prefs.hl = sanitizeHl(data.prefs.hl, prefs.hl);
      if (typeof data.prefs.textSize === "number" && Number.isFinite(data.prefs.textSize)) {
        prefs.textSize = Math.max(17, Math.min(34, data.prefs.textSize));
      }
      if (typeof data.prefs.wide === "boolean") prefs.wide = data.prefs.wide;
      if (typeof data.prefs.sound === "boolean") prefs.sound = data.prefs.sound;
      if (typeof data.prefs.coverImage === "string" && isValidCoverImage(data.prefs.coverImage)) {
        prefs.coverImage = data.prefs.coverImage;
      }
      if (data.prefs.theme === "evening" || data.prefs.theme === "day") {
        prefs.theme = data.prefs.theme;
      }
    }
    if (typeof data.hasAskedName === "boolean") hasAskedName = data.hasAskedName;
    if (Number.isInteger(data.lastPage) && data.lastPage >= 0 && data.lastPage < bookPages.length) {
      currentPage = data.lastPage;
    }
    if (saveBadge && data.updatedAt) {
      saveBadge.textContent = formatSavedTime(data.updatedAt);
    }
    restoredFromStorage = totalFilledCount() > 0 || Boolean(prefs.name.trim()) || Boolean(prefs.coverImage);
    return data;
  } catch (_) {
    return null;
  }
}


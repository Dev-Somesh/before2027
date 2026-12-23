/* Before 2027 — Text sanitization, formatting & on-device localStorage autosave */

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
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
  tpl.innerHTML = String(raw || "");
  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(node.textContent);
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = node.tagName.toUpperCase();
    const inner = Array.from(node.childNodes).map(walk).join("");
    if (tag === "BR") return "<br>";
    if (tag === "MARK") {
      const bg = (node.style && node.style.backgroundColor ? rgbToHex(node.style.backgroundColor) : "").toLowerCase();
      const chosen = ALLOWED_MARKS.has(bg) ? bg : "#fff2a6";
      return `<mark class="hl-mark" style="background-color:${chosen}">${inner}</mark>`;
    }
    if (tag === "DIV" || tag === "P") {
      return inner ? `${inner}<br>` : "<br>";
    }
    return inner;
  }
  return Array.from(tpl.content.childNodes).map(walk).join("").replace(/(<br>)+$/, "");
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
  } catch (_) {
    if (saveBadge) {
      saveBadge.classList.remove("is-saving");
      saveBadge.textContent = "Storage full / off (this tab only)";
    }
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

    if (data.state && typeof data.state === "object") {
      for (const key of fields) {
        if (typeof data.state[key] === "string") state[key] = data.state[key];
      }
    }
    if (data.stateHtml && typeof data.stateHtml === "object") {
      for (const key of fields) {
        if (typeof data.stateHtml[key] === "string") stateHtml[key] = sanitizeAnswerHtml(data.stateHtml[key]);
      }
    }
    if (data.prefs && typeof data.prefs === "object") {
      if (typeof data.prefs.name === "string") prefs.name = data.prefs.name.slice(0, 40);
      if (typeof data.prefs.font === "string" && FONT_MAP[data.prefs.font]) prefs.font = data.prefs.font;
      if (typeof data.prefs.ink === "string") prefs.ink = data.prefs.ink;
      if (typeof data.prefs.hl === "string") prefs.hl = data.prefs.hl;
      if (typeof data.prefs.textSize === "number") prefs.textSize = Math.max(17, Math.min(34, data.prefs.textSize));
      if (typeof data.prefs.wide === "boolean") prefs.wide = data.prefs.wide;
      if (typeof data.prefs.sound === "boolean") prefs.sound = data.prefs.sound;
      if (typeof data.prefs.coverImage === "string" && data.prefs.coverImage.startsWith("data:image/")) {
        prefs.coverImage = data.prefs.coverImage;
      }
      if (data.prefs.theme === "evening" || data.prefs.theme === "day") {
        prefs.theme = data.prefs.theme;
      }
    }
    if (typeof data.hasAskedName === "boolean") hasAskedName = data.hasAskedName;
    if (typeof data.lastPage === "number" && data.lastPage >= 0 && data.lastPage < bookPages.length) {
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


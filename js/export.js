/* Before 2027 — Print preview, HTML/TXT/JSON exports, .ics reminder & share */

/* ---------- Print & Download ---------- */

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_IMPORT_KEYS = 200;

function buildCoverFlatHtml() {
  const validCover = isValidCoverImage(prefs.coverImage);
  const bgStyle = validCover
    ? ` style="background-image:url('${escapeCssUrl(prefs.coverImage)}')"`
    : "";
  const sub = prefs.name
    ? `A quiet conversation with ${escapeHtml(prefs.name)}`
    : "A quiet conversation with myself";
  return `
    <article class="leaf kind-cover">
      <div class="cover-board${validCover ? " has-cover-img" : ""}" data-clarity-mask="true"${bgStyle}>
        <span class="cover-spine-band" aria-hidden="true"></span>
        <span class="cover-ribbon-mark" aria-hidden="true"></span>
        <div class="cover-frame">
          <span class="corner tl" aria-hidden="true"></span>
          <span class="corner tr" aria-hidden="true"></span>
          <span class="corner bl" aria-hidden="true"></span>
          <span class="corner br" aria-hidden="true"></span>
          <span class="cover-kicker">December 2026</span>
          <h1 class="cover-title">Before<br>2027</h1>
          <p class="cover-script">${sub}</p>
          <span class="cover-rule" aria-hidden="true"></span>
        </div>
      </div>
    </article>`;
}

function buildFlat(includeCover = includeCoverInPrint) {
  const coverHtml = includeCover ? buildCoverFlatHtml() : "";
  flat.innerHTML = coverHtml + printPages.map((page) => flatLeafHtml(page)).join("");
}

function openPrintPreview() {
  closePopovers();
  printIncludeCover.checked = includeCoverInPrint;
  buildFlat(includeCoverInPrint);
  printPreviewScroll.innerHTML = flat.innerHTML
    .replaceAll('id="hg-flat-', 'id="hg-prev-')
    .replaceAll("url(#hg-flat-", "url(#hg-prev-");
  printModal.hidden = false;
}

/* ---------- Backup Export / Import (.json), .ics Reminder & Share ---------- */

function exportJsonBackup() {
  closePopovers();
  const payload = {
    app: "Before 2027",
    version: 2,
    exportedAt: new Date().toISOString(),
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
    lastPage: currentPage
  };
  const filename = safeFileName("json").replace(/\.json$/, "-Backup.json");
  triggerDownload(JSON.stringify(payload, null, 2), filename, "application/json;charset=utf-8");
  showToast(`Exported ${filename}`);
}

function handleImportBackup(file) {
  if (!file) return;
  if (file.size > MAX_BACKUP_BYTES) {
    showToast("Backup file is too large (max 5 MB).");
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => {
    showToast("Could not read that backup file.");
  };
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || ""));
      if (!data || typeof data !== "object" || Array.isArray(data) || (!data.state && !data.prefs)) {
        showToast("That file doesn't look like a Before 2027 backup.");
        return;
      }
      if (data.version !== undefined && data.version !== 1 && data.version !== 2) {
        showToast("This backup version isn't supported.");
        return;
      }
      const hasStateObj = data.state && typeof data.state === "object" && !Array.isArray(data.state);
      const hasStateHtmlObj = data.stateHtml && typeof data.stateHtml === "object" && !Array.isArray(data.stateHtml);
      if (
        (hasStateObj && Object.keys(data.state).length > MAX_IMPORT_KEYS) ||
        (hasStateHtmlObj && Object.keys(data.stateHtml).length > MAX_IMPORT_KEYS)
      ) {
        showToast("That backup file contains too many fields.");
        return;
      }
      if (hasStateObj) {
        for (const key of fields) {
          state[key] = typeof data.state[key] === "string"
            ? data.state[key].slice(0, MAX_FIELD_CHARS)
            : "";
        }
        if (!hasStateHtmlObj) {
          for (const key of fields) {
            stateHtml[key] = "";
          }
        }
      }
      if (hasStateHtmlObj) {
        for (const key of fields) {
          stateHtml[key] = typeof data.stateHtml[key] === "string"
            ? sanitizeAnswerHtml(data.stateHtml[key])
            : "";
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
        if (data.prefs.theme === "evening" || data.prefs.theme === "day") prefs.theme = data.prefs.theme;
        if (typeof data.prefs.coverImage === "string" && (data.prefs.coverImage === "" || isValidCoverImage(data.prefs.coverImage))) {
          prefs.coverImage = data.prefs.coverImage;
        }
      }
      hasAskedName = true;
      bookEl.querySelectorAll("[data-field]").forEach(hydrateEditor);
      applyName();
      applyPrefs();
      applyCoverImage();
      updateProgress();
      const saved = saveToDeviceNow();
      if (Number.isInteger(data.lastPage) && data.lastPage >= 0 && data.lastPage < bookPages.length) {
        goToPage(data.lastPage);
      }
      if (saved) {
        showToast("Backup restored to this device.");
      } else {
        showToast("Backup loaded, but storage is full or disabled (this tab only).");
      }
    } catch (_) {
      showToast("Could not read that backup file.");
    }
  };
  reader.readAsText(file);
}

function escapeIcsText(val) {
  return String(val || "")
    .replace(/[\r\n\x00-\x1f\x7f]/g, " ")
    .trim()
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatIcsUtc(d) {
  return (
    d.getUTCFullYear() +
    pad2(d.getUTCMonth() + 1) +
    pad2(d.getUTCDate()) +
    "T" +
    pad2(d.getUTCHours()) +
    pad2(d.getUTCMinutes()) +
    pad2(d.getUTCSeconds()) +
    "Z"
  );
}

function formatIcsLocal(d) {
  return (
    d.getFullYear() +
    pad2(d.getMonth() + 1) +
    pad2(d.getDate()) +
    "T" +
    pad2(d.getHours()) +
    pad2(d.getMinutes()) +
    pad2(d.getSeconds())
  );
}

function downloadCalendarReminder() {
  closePopovers();
  const cleanName = sanitizeName(prefs.name);
  const owner = cleanName ? ` (${escapeIcsText(cleanName)})` : "";
  const url = "https://before2027.netlify.app/";
  const now = new Date();
  const start = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate(), 9, 0, 0);
  const end = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate(), 10, 0, 0);
  const uid = `before2027-${now.getTime()}@someshbhardwaj.dev`;
  const summary = escapeIcsText(`Open your Before 2027 Diary`) + owner;
  const description = escapeIcsText(
    `One year ago you sat down for a quiet conversation with yourself. Revisit your reflections and promises at ${url}`
  );
  const alarmDescription = escapeIcsText("Time to revisit your Before 2027 Diary");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Before 2027//Reflection Diary//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtc(now)}`,
    `DTSTART:${formatIcsLocal(start)}`,
    `DTEND:${formatIcsLocal(end)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${alarmDescription}`,
    "TRIGGER:-PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  const label = start.toLocaleDateString([], { month: "short", year: "numeric" });
  triggerDownload(ics, "Before-2027-Reminder.ics", "text/calendar;charset=utf-8");
  showToast(`Saved ${label} calendar reminder (.ics).`);
}

async function shareDiary() {
  const shareData = {
    title: "Before 2027 — A Quiet Conversation With Myself",
    text: "Ten honest year-end reflection questions in a private 3D diary. Saved only on your device.",
    url: "https://before2027.netlify.app/"
  };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(shareData.url);
    showToast("Link copied — share it with someone you care about.");
  } catch (_) {
    showToast("Share URL: https://before2027.netlify.app/");
  }
}

async function resolveCssForExport() {
  if (location.protocol.startsWith("http")) {
    try {
      const files = ["css/theme.css?v=7", "css/book.css?v=7", "css/controls.css?v=7", "css/print.css?v=7"];
      const parts = await Promise.all(
        files.map(async (file) => {
          const response = await fetch(file, { cache: "no-store" });
          return response.ok ? await response.text() : "";
        })
      );
      const combined = parts.join("\n\n");
      if (combined.trim().length > 200) return combined;
    } catch (_) {
      // Fallback below
    }
  }
  try {
    const rules = [];
    for (const sheet of Array.from(document.styleSheets)) {
      if (sheet.ownerNode && sheet.ownerNode.dataset && sheet.ownerNode.dataset.exportCss === "true") {
        for (const rule of Array.from(sheet.cssRules || [])) {
          rules.push(rule.cssText);
        }
      }
    }
    if (rules.length > 0) return rules.join("\n");
  } catch (_) {
    // file:// origins may throw SecurityError
  }
  return standaloneFallbackCss;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadHtmlDiary(includeCover = true) {
  closePopovers();
  buildFlat(includeCover);
  const css = await resolveCssForExport();
  const safeFont = isSafeFontKey(prefs.font) ? prefs.font : "hand";
  const safeInk = sanitizeInk(prefs.ink);
  const safeHl = sanitizeHl(prefs.hl);
  const safeSize = Number.isFinite(prefs.textSize) ? Math.max(17, Math.min(34, prefs.textSize)) : 23;
  const lineH = safeSize + 11;
  const prefVars = `:root { --answer-font: ${FONT_MAP[safeFont]}; --body-font: ${BODY_FONT_MAP[safeFont]}; --answer-ink: ${safeInk}; --answer-hl: ${safeHl}; --answer-size: ${safeSize}px; --answer-lh: ${lineH}px; --answer-lh-rule: ${lineH - 1}px; }`;
  const ownerTitle = prefs.name ? `Before 2027 — ${escapeHtml(prefs.name)}` : "Before 2027 — My Private Copy";
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'sha256-uW6d6AMQBIZHF161DG4OfxMz6S6BtTwekFQMXL4ptJ0='; base-uri 'none'; form-action 'none';">
  <title>${ownerTitle}</title>
  <style>${css}\n${prefVars}</style>
</head>
<body class="standalone">
  <div class="doc-toolbar no-print">
    <p>Your private copy of Before 2027${prefs.name ? ` (${escapeHtml(prefs.name)})` : ""}. Nothing was stored online.</p>
    <button type="button" id="print-copy-btn">Print / Save as PDF</button>
  </div>
  <main class="flat">${flat.innerHTML}</main>
  <script>document.getElementById("print-copy-btn")?.addEventListener("click", function () { window.print(); });</script>
</body>
</html>`;
  const filename = safeFileName("html");
  triggerDownload(html, filename, "text/html;charset=utf-8");
  showToast(`Saved ${filename} to your device.`);
}

function downloadTextDiary() {
  closePopovers();
  const divider = "=".repeat(56);
  const ownerName = prefs.name.trim() || "Me";
  const lines = [
    divider,
    prefs.name.trim()
      ? `BEFORE 2027 — A Quiet Conversation With ${prefs.name.trim()}`
      : "BEFORE 2027 — A Quiet Conversation With Myself",
    "Date: December 2026",
    `Mood: ${state.mood || "(not filled)"}`,
    divider,
    "",
    `Dear ${ownerName},`,
    "",
    ...letter.flatMap((p) => [p, ""]),
    divider,
    ""
  ];
  for (const q of questions) {
    lines.push(`${q.n}. ${q.title}`);
    lines.push("");
    for (const p of q.body) lines.push(`   ${p}`);
    lines.push("");
    lines.push("My honest answer:");
    lines.push((state["q" + q.n] || "").trim() || "(blank)");
    lines.push("");
    lines.push("-".repeat(40));
    lines.push("");
  }
  lines.push("A PROMISE BEFORE 2027");
  lines.push("");
  for (const [key, label] of promises) {
    lines.push(`${label}:`);
    lines.push((state[key] || "").trim() || "(blank)");
    lines.push("");
  }
  lines.push(divider);
  lines.push("See you in December 2027");
  lines.push(`— ${ownerName}`);
  lines.push(divider);

  const filename = safeFileName("txt");
  triggerDownload(lines.join("\n"), filename, "text/plain;charset=utf-8");
  showToast(`Saved ${filename} to your device.`);
}


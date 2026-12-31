/* Before 2027 — App state, StPageFlip controller, modals & event bindings */

const prefs = {
  name: "",
  font: "hand",
  ink: "#171717",
  hl: "transparent",
  textSize: 23,
  zoom: 1,
  wide: false,
  immersive: false,
  sound: true,
  coverImage: "",
  theme: "day"
};

let hasAskedName = false;
let saveTimer = null;
let restoredFromStorage = false;
let isRestoringPage = false;
let isClearing = false;
let pendingPrintIncludeCover = null;
let bookResizeObserver = null;
let lastObservedBookW = 0;
let lastObservedBookH = 0;
let audioCtx = null;
let savedSelectionRange = null;
let savedSelectionEditor = null;
let selTimer = null;
let recognition = null;
let isListening = false;
let includeCoverInPrint = true;
const modalOpeners = new Map();
const MAX_COVER_FILE_BYTES = 10 * 1024 * 1024;
const DICTATION_TOOLTIP = "Dictate using your microphone (uses browser speech recognition, which may process audio on vendor servers)";


const sceneEl = document.getElementById("scene");
const bookEl = document.getElementById("book");
const flat = document.getElementById("flat");
const pager = document.getElementById("pager");
const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");
const edgePrev = document.getElementById("edge-prev");
const edgeNext = document.getElementById("edge-next");
const openBtn = document.getElementById("open-btn");
const closeBtn = document.getElementById("close-btn");
const dragHint = document.getElementById("drag-hint");
const tocAnchor = document.getElementById("toc-anchor");
const tocBtn = document.getElementById("toc-btn");
const tocPanel = document.getElementById("toc-panel");
const tocList = document.getElementById("toc-list");
const tocCount = document.getElementById("toc-count");
const clearBtn = document.getElementById("clear-btn");
const clearConfirm = document.getElementById("clear-confirm");
const clearYes = document.getElementById("clear-yes");
const clearNo = document.getElementById("clear-no");
const downloadBtn = document.getElementById("download-btn");
const downloadPanel = document.getElementById("download-panel");
const dlHtmlBtn = document.getElementById("dl-html");
const dlTxtBtn = document.getElementById("dl-txt");
const printBtn = document.getElementById("print-btn");
const progressWrap = document.getElementById("progress-wrap");
const progressBar = document.getElementById("progress-bar");
const progressLabel = document.getElementById("progress-label");
const toastEl = document.getElementById("toast");

const focusModal = document.getElementById("focus-modal");
const focusBackdrop = document.getElementById("focus-backdrop");
const focusKicker = document.getElementById("focus-kicker");
const focusTitle = document.getElementById("focus-title");
const focusPrompts = document.getElementById("focus-prompts");
const focusTextarea = document.getElementById("focus-textarea");
const focusClose = document.getElementById("focus-close");
const focusStats = document.getElementById("focus-stats");

const styleBtn = document.getElementById("style-btn");
const stylePanel = document.getElementById("style-panel");
const resetStyleBtn = document.getElementById("reset-style");
const styleNameInput = document.getElementById("style-name-input");
const fontChips = document.getElementById("font-chips");
const inkSwatches = document.getElementById("ink-swatches");
const hlSwatches = document.getElementById("hl-swatches");
const textSizeVal = document.getElementById("text-size-val");
const textSmallerBtn = document.getElementById("text-smaller");
const textResetBtn = document.getElementById("text-reset");
const textLargerBtn = document.getElementById("text-larger");
const zoomVal = document.getElementById("zoom-val");
const zoomOutBtn = document.getElementById("zoom-out");
const zoomInBtn = document.getElementById("zoom-in");
const fitBtn = document.getElementById("fit-btn");
const wideBtn = document.getElementById("wide-btn");
const fitQuickBtn = document.getElementById("fit-quick-btn");
const fullscreenBtn = document.getElementById("fullscreen-btn");
const soundToggleBtn = document.getElementById("sound-toggle");
const coverImgInput = document.getElementById("cover-img-input");
const coverImgRemove = document.getElementById("cover-img-remove");

const nameModal = document.getElementById("name-modal");
const nameBackdrop = document.getElementById("name-backdrop");
const nameInput = document.getElementById("name-input");
const nameSkip = document.getElementById("name-skip");
const nameGo = document.getElementById("name-go");

const toolbarClearBtn = document.getElementById("toolbar-clear-btn");
const clearModal = document.getElementById("clear-modal");
const clearBackdrop = document.getElementById("clear-backdrop");
const clearModalCancel = document.getElementById("clear-modal-cancel");
const clearModalConfirm = document.getElementById("clear-modal-confirm");
const saveBadge = document.getElementById("save-badge");
const hlMenu = document.getElementById("hl-menu");

const policyModal = document.getElementById("policy-modal");
const policyBackdrop = document.getElementById("policy-backdrop");
const policyClose = document.getElementById("policy-close");
const policyTitle = document.getElementById("policy-title");
const policyBodyPrivacy = document.getElementById("policy-body-privacy");
const policyBodyTerms = document.getElementById("policy-body-terms");

const themeRow = document.getElementById("theme-row");
const dlJsonBtn = document.getElementById("dl-json");
const importJsonBtn = document.getElementById("import-json-btn");
const importJsonInput = document.getElementById("import-json-input");
const dlIcsBtn = document.getElementById("dl-ics");
const micBtn = document.getElementById("mic-btn");

const printModal = document.getElementById("print-modal");
const printBackdrop = document.getElementById("print-backdrop");
const printCancel = document.getElementById("print-cancel");
const printConfirm = document.getElementById("print-confirm");
const printIncludeCover = document.getElementById("print-include-cover");
const printPreviewScroll = document.getElementById("print-preview-scroll");

const mobileQuery = window.matchMedia("(max-width: 860px)");

let pageFlip = null;
let usingFallback = false;
let currentPage = 0; // 0 = front cover, 1..14 = inner pages, 15 = back cover
let activeFocusField = null;
let toastTimer = null;


function answerEdit(field, label, compact) {
  const placeholder = compact
    ? "Write your commitment..."
    : "Write honestly. Select words & right-click (or long-press) to highlight...";
  return `
    <div class="answer">
      <div class="answer-head">
        <span class="answer-label">${label}</span>
        <button type="button" class="expand-btn" data-expand="${field}" data-no-flip="true">Expand ⤢</button>
      </div>
      <div
        class="ruled-input${compact ? " compact" : ""}"
        contenteditable="true"
        role="textbox"
        aria-multiline="true"
        data-field="${field}"
        data-no-flip="true"
        data-clarity-mask="true"
        data-placeholder="${escapeHtml(placeholder)}"
        aria-label="${escapeHtml(label)}"
        spellcheck="true"
      ></div>
      <p class="write-hint" data-hint="${field}"></p>
    </div>`;
}

function answerRead(field, label, compact) {
  const html = stateHtml[field] ? sanitizeAnswerHtml(stateHtml[field]) : escapeHtml(state[field] || "");
  return `
    <div class="answer">
      <div class="answer-head">
        <span class="answer-label">${label}</span>
      </div>
      <div class="hand${compact ? " compact" : ""}" data-clarity-mask="true">${html || " "}</div>
    </div>`;
}

function leafBody(page, mode) {
  if (page.kind === "cover") {
    return `
      <div class="cover-board" data-clarity-mask="true">
        <span class="cover-spine-band" aria-hidden="true"></span>
        <span class="cover-ribbon-mark" aria-hidden="true"></span>
        <div class="cover-frame">
          <span class="corner tl" aria-hidden="true"></span>
          <span class="corner tr" aria-hidden="true"></span>
          <span class="corner bl" aria-hidden="true"></span>
          <span class="corner br" aria-hidden="true"></span>
          <span class="cover-kicker">December 2026</span>
          <h1 class="cover-title">Before<br>2027</h1>
          <p class="cover-script" data-name-subtitle data-clarity-mask="true">A quiet conversation with myself</p>
          <span class="cover-rule" aria-hidden="true"></span>
          <button type="button" class="cover-open-btn" data-action="open" data-no-flip="true">Open the diary</button>
          <button type="button" class="cover-photo-btn" data-action="pick-cover" data-no-flip="true">Add cover photo</button>
        </div>
      </div>`;
  }

  if (page.kind === "back") {
    return `
      <div class="cover-board cover-back">
        <span class="cover-spine-band" aria-hidden="true"></span>
        <div class="cover-frame">
          <span class="corner tl" aria-hidden="true"></span>
          <span class="corner tr" aria-hidden="true"></span>
          <span class="corner bl" aria-hidden="true"></span>
          <span class="corner br" aria-hidden="true"></span>
          <p class="back-quote">“Take a slow breath.<br>Only honesty lives here.”</p>
          <span class="back-year">Before 2027</span>
        </div>
      </div>`;
  }

  if (page.kind === "title") {
    const subtitle = prefs.name
      ? `A quiet conversation with ${escapeHtml(prefs.name)}`
      : "A quiet conversation with myself";
    return `
      <div class="wash" aria-hidden="true">
        <span class="blob a"></span><span class="blob b"></span>
        <span class="blob c"></span><span class="blob d"></span>
      </div>
      ${makeHourglassSvg(mode === "edit" ? "hg-book-t" : "hg-flat-t", false)}
      <p class="eyebrow">December 2026</p>
      <h2 class="title-heading">Before 2027</h2>
      <p class="script" data-name-subtitle data-clarity-mask="true">${subtitle}</p>
      <div class="banner">The 10 Reflection Questions</div>`;
  }

  if (page.kind === "letter") {
    const mood = mode === "edit"
      ? `<label class="moodline"><strong>Mood:</strong> <input data-field="mood" data-no-flip="true" data-clarity-mask="true" aria-label="Mood" placeholder="how do you feel?" autocomplete="off"></label>`
      : `<span class="moodline"><strong>Mood:</strong> <span class="hand inline" data-clarity-mask="true">${escapeHtml(state.mood || "") || "&nbsp;"}</span></span>`;
    const dearName = prefs.name ? escapeHtml(prefs.name) : "Me";
    return `
      <div class="dateline"><span><strong>Date:</strong> December 2026</span>${mood}</div>
      <p class="dear" data-name-dear data-clarity-mask="true">Dear ${dearName},</p>
      ${prose(letter)}
      <p class="letter-sign">— With honesty, December 2026</p>`;
  }

  if (page.kind === "question") {
    const answer = mode === "edit"
      ? answerEdit("q" + page.n, "My honest answer", false)
      : answerRead("q" + page.n, "My honest answer", false);
    return `
      <h2 class="q-title"><span class="q-num">${page.n}.</span> ${page.title}</h2>
      ${prose(page.body)}
      ${answer}`;
  }

  if (page.kind === "promise") {
    const blocks = promises.map(([field, label]) => (
      mode === "edit" ? answerEdit(field, label, true) : answerRead(field, label, true)
    )).join("");
    return `
      <div class="banner">A Promise Before 2027</div>
      ${prose(["As we close this chapter, reflect on these three final commitments:"])}
      <div class="promises">${blocks}</div>`;
  }

  const count = answeredQuestionsCount();
  const metaText = closeMetaCopy(count);
  const closeActions = mode === "edit"
    ? `<p class="close-meta" id="close-meta">${metaText}</p>
       <div class="close-actions">
         <button type="button" data-action="print" data-no-flip="true">Print / PDF</button>
         <button type="button" class="solid" data-action="download-html" data-no-flip="true">Download copy</button>
       </div>
       <div class="close-actions-secondary">
         <button type="button" data-action="remind-ics" data-no-flip="true">📅 Remind me Dec 2027</button>
         <button type="button" data-action="share" data-no-flip="true">↗ Share diary</button>
       </div>`
    : "";

  const signName = prefs.name ? escapeHtml(prefs.name) : "Me";
  return `
    ${makeHourglassSvg(mode === "edit" ? "hg-book-c" : "hg-flat-c", true)}
    <p class="script">See you in December 2027</p>
    <p class="close-sign" data-name-sign data-clarity-mask="true">— ${signName}</p>
    ${closeActions}`;
}

function closeMetaCopy(count) {
  if (count === 10) return "You answered all 10 reflections. Your copy is auto-saved on this device — download or print a backup anytime.";
  if (count > 0) return `You answered ${count} of 10 reflections so far. Auto-saved in this browser on your device only.`;
  return "Write freely — everything auto-saves on this device. Print or download a copy anytime.";
}

function bookPageHtml(page, index) {
  if (page.kind === "cover" || page.kind === "back") {
    return `<div class="page page-cover" data-density="hard" data-page-index="${index}">${leafBody(page, "edit")}</div>`;
  }
  const printNumber = printPages.indexOf(page) + 1;
  return `
    <div class="page" data-density="soft" data-page-index="${index}">
      <article class="leaf kind-${page.kind}">
        <div class="leaf-inner" data-scrollable="true">${leafBody(page, "edit")}</div>
        <span class="folio">${printNumber}</span>
      </article>
    </div>`;
}

function flatLeafHtml(page) {
  const index = printPages.indexOf(page) + 1;
  return `
    <article class="leaf kind-${page.kind}">
      <div class="leaf-inner">${leafBody(page, "read")}</div>
      <span class="folio">${index}</span>
    </article>`;
}

function autoGrowTextarea(el) {
  if (!el) return;
  const field = el.dataset.field;
  const hint = el.parentElement && el.parentElement.querySelector(`[data-hint="${field}"]`);
  if (!hint) return;
  const text = el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el.value : el.innerText;
  const words = countWords(text);
  const base = el.classList.contains("compact") ? Math.max(68, prefs.textSize * 3) : Math.max(170, prefs.textSize * 7);
  if (words > 0) {
    hint.textContent = el.scrollHeight > base + 12
      ? `${words} ${words === 1 ? "word" : "words"} · scroll page or click Expand ⤢`
      : `${words} ${words === 1 ? "word" : "words"}`;
  } else {
    hint.textContent = "";
  }
}


/* ---------- Custom Cover Photo (resized & stored locally on device) ---------- */

function applyCoverImage() {
  const validCover = Boolean(prefs.coverImage && isValidCoverImage(prefs.coverImage));
  const boards = bookEl.querySelectorAll(".page-cover[data-page-index='0'] .cover-board");
  boards.forEach((board) => {
    if (validCover) {
      board.classList.add("has-cover-img");
      board.style.backgroundImage = `url("${escapeCssUrl(prefs.coverImage)}")`;
    } else {
      board.classList.remove("has-cover-img");
      board.style.backgroundImage = "";
    }
  });
  if (coverImgRemove) coverImgRemove.hidden = !validCover;
  const pickBtn = bookEl.querySelector('[data-action="pick-cover"]');
  if (pickBtn) pickBtn.textContent = validCover ? "Change cover photo" : "Add cover photo";
}

function handleCoverImageFile(file) {
  const fileType = (file && file.type ? file.type : "").toLowerCase();
  if (!file || !fileType.startsWith("image/")) {
    showToast("Please select a valid image file.");
    return;
  }
  if (fileType === "image/svg+xml") {
    showToast("SVG images aren't supported for cover photos. Choose a JPG, PNG, or WebP image.");
    return;
  }
  if (file.size > MAX_COVER_FILE_BYTES) {
    showToast("That image is too large (max 10 MB). Please choose a smaller photo.");
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => showToast("Could not read that image file.");
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 900;
        const maxH = 1125;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        if (!isValidCoverImage(dataUrl)) {
          showToast("Cover photo is too large to save on this device. Try a simpler image.");
          return;
        }
        prefs.coverImage = dataUrl;
        applyCoverImage();
        const saved = saveToDeviceNow();
        showToast(
          saved
            ? "Cover photo saved privately on this device."
            : "Cover photo applied, but storage is full — it may not persist after reload."
        );
      } catch (_) {
        showToast("Could not process that cover photo.");
      }
    };
    img.onerror = () => showToast("Could not load that image.");
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}


function getIsPortrait() {
  return pageFlip ? pageFlip.getOrientation() === "portrait" : mobileQuery.matches;
}

function syncPortraitClass() {
  document.body.classList.toggle("is-portrait", getIsPortrait());
}

function updatePageFlipLayout() {
  if (!pageFlip || typeof pageFlip.update !== "function") return;
  const prevRestoring = isRestoringPage;
  isRestoringPage = true;
  try {
    pageFlip.update();
  } catch (_) {
    // Ignore layout update errors during resize transitions
  } finally {
    isRestoringPage = prevRestoring;
  }
}

function isDiaryEmpty() {
  return totalFilledCount() === 0 && !prefs.name.trim() && !prefs.coverImage;
}

function getFocusableElements(container) {
  if (!container) return [];
  const selector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll(selector)).filter((el) => {
    if (el.hidden || el.closest("[hidden]")) return false;
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden";
  });
}

function getOpenModals() {
  return [printModal, policyModal, clearModal, nameModal, focusModal].filter((m) => m && !m.hidden);
}

function openModal(modalEl, initialFocusEl, options = {}) {
  if (!modalEl) return;
  if (!options.preserveOpener) {
    const active = document.activeElement;
    if (active instanceof HTMLElement && !modalEl.contains(active)) {
      modalOpeners.set(modalEl, active);
    }
  }
  modalEl.hidden = false;
  document.body.classList.add("modal-open");
  setTimeout(() => {
    if (modalEl.hidden) return;
    const target = initialFocusEl && !initialFocusEl.hidden ? initialFocusEl : getFocusableElements(modalEl)[0];
    if (target && typeof target.focus === "function") target.focus();
  }, 40);
}

function closeModal(modalEl, options = {}) {
  if (!modalEl) return;
  const restoreFocus = options.restoreFocus !== false;
  modalEl.hidden = true;
  if (getOpenModals().length === 0) {
    document.body.classList.remove("modal-open");
  }
  const opener = modalOpeners.get(modalEl);
  modalOpeners.delete(modalEl);
  if (restoreFocus && opener && opener.isConnected && !opener.closest("[hidden]") && typeof opener.focus === "function") {
    opener.focus();
  }
}

function handleModalFocusTrap(event) {
  if (event.key !== "Tab") return;
  const openModals = getOpenModals();
  if (openModals.length === 0) return;
  const modal = openModals[0];
  const focusables = getFocusableElements(modal);
  if (focusables.length === 0) {
    event.preventDefault();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || !modal.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !modal.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

function renderPrintPreview(includeCover) {
  buildFlat(includeCover);
  printPreviewScroll.innerHTML = flat.innerHTML
    .replaceAll('id="hg-flat-', 'id="hg-prev-')
    .replaceAll("url(#hg-flat-", "url(#hg-prev-");
}

function openPrintPreviewModal() {
  const opener = document.activeElement;
  openPrintPreview();
  if (!printModal.hidden) {
    if (opener instanceof HTMLElement && !printModal.contains(opener)) {
      modalOpeners.set(printModal, opener);
    }
    openModal(printModal, printCancel, { preserveOpener: true });
  }
}

function applyPrefs() {
  const root = document.documentElement;
  const lineH = prefs.textSize + 11;
  const focusSize = Math.min(36, prefs.textSize + 3);
  const focusLH = focusSize + 12;

  root.style.setProperty("--answer-font", FONT_MAP[prefs.font] || FONT_MAP.hand);
  root.style.setProperty("--body-font", BODY_FONT_MAP[prefs.font] || BODY_FONT_MAP.hand);
  root.style.setProperty("--ink-choice", prefs.ink);
  root.style.setProperty("--answer-ink", prefs.ink);
  root.style.setProperty("--answer-hl", prefs.hl);
  root.style.setProperty("--answer-size", `${prefs.textSize}px`);
  root.style.setProperty("--answer-lh", `${lineH}px`);
  root.style.setProperty("--answer-lh-rule", `${lineH - 1}px`);
  root.style.setProperty("--focus-size", `${focusSize}px`);
  root.style.setProperty("--focus-lh", `${focusLH}px`);
  root.style.setProperty("--focus-lh-rule", `${focusLH - 1}px`);

  const nextWide = prefs.wide && !prefs.immersive;
  const nextImmersive = prefs.immersive;
  const prevWide = document.body.classList.contains("is-wide");
  const prevImmersive = document.body.classList.contains("is-immersive");

  document.body.classList.toggle("is-wide", nextWide);
  document.body.classList.toggle("is-immersive", nextImmersive);
  document.body.classList.toggle("theme-evening", prefs.theme === "evening");

  if (prevWide !== nextWide || prevImmersive !== nextImmersive) {
    updatePageFlipLayout();
    syncPortraitClass();
  }

  root.style.setProperty("--book-scale", String(prefs.immersive ? computeImmersiveScale() : prefs.zoom));

  if (themeRow) {
    themeRow.querySelectorAll("[data-theme]").forEach((btn) => {
      const active = btn.dataset.theme === prefs.theme;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  // Sync UI controls
  textSizeVal.textContent = `${prefs.textSize}px`;
  zoomVal.textContent = prefs.immersive
    ? "Full"
    : `${Math.round(prefs.zoom * 100)}%`;
  zoomOutBtn.disabled = prefs.immersive;
  zoomInBtn.disabled = prefs.immersive;

  fullscreenBtn.classList.toggle("is-active", prefs.immersive);
  fullscreenBtn.setAttribute("aria-pressed", String(prefs.immersive));
  fullscreenBtn.textContent = prefs.immersive ? "✕ Exit" : "⛶ Full";

  if (soundToggleBtn) {
    soundToggleBtn.classList.toggle("is-active", prefs.sound);
    soundToggleBtn.setAttribute("aria-pressed", String(prefs.sound));
    soundToggleBtn.textContent = prefs.sound ? "🔊 On" : "🔇 Off";
  }

  fontChips.querySelectorAll("[data-font]").forEach((btn) => {
    const active = btn.dataset.font === prefs.font;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  inkSwatches.querySelectorAll("[data-ink]").forEach((btn) => {
    const active = btn.dataset.ink === prefs.ink;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  hlSwatches.querySelectorAll("[data-hl]").forEach((btn) => {
    const active = btn.dataset.hl === prefs.hl;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  fitBtn.classList.toggle("is-active", !prefs.wide);
  fitBtn.setAttribute("aria-pressed", String(!prefs.wide));
  wideBtn.classList.toggle("is-active", prefs.wide);
  wideBtn.setAttribute("aria-pressed", String(prefs.wide));
  fitQuickBtn.classList.toggle("is-active", prefs.wide);
  fitQuickBtn.setAttribute("aria-pressed", String(prefs.wide));
  fitQuickBtn.textContent = prefs.wide ? "Fit" : "Large";

  // Refresh hints for new font / text size
  bookEl.querySelectorAll(".ruled-input").forEach(autoGrowTextarea);
  applyCoverImage();
}

function computeImmersiveScale() {
  const rawW = bookEl.offsetWidth || 880;
  const rawH = bookEl.offsetHeight || 550;
  const isPortrait = getIsPortrait();
  const isSingleCover = !isPortrait && (currentPage === 0 || currentPage >= bookPages.length - 1);

  const availW = Math.max(280, window.innerWidth - (isPortrait ? 16 : 96));
  const availH = Math.max(300, window.innerHeight - (isPortrait ? 124 : 84));

  const visibleW = isSingleCover ? rawW * 0.5 : rawW;
  const fitScale = Math.min(availW / visibleW, availH / rawH);
  return Math.max(0.85, Math.min(2.0, Math.round(fitScale * 100) / 100));
}

function syncImmersiveScale() {
  if (!prefs.immersive) return;
  document.documentElement.style.setProperty("--book-scale", String(computeImmersiveScale()));
}

function setImmersive(active) {
  prefs.immersive = active;
  if (active) {
    prefs.wide = false;
  }
  applyPrefs();
}

function applyName() {
  const clean = prefs.name.trim();
  const sub = clean ? `A quiet conversation with ${clean}` : "A quiet conversation with myself";
  const dear = clean ? `Dear ${clean},` : "Dear Me,";
  const sign = clean ? `— ${clean}` : "— Me";

  document.querySelectorAll("[data-name-subtitle]").forEach((el) => { el.textContent = sub; });
  document.querySelectorAll("[data-name-dear]").forEach((el) => { el.textContent = dear; });
  document.querySelectorAll("[data-name-sign]").forEach((el) => { el.textContent = sign; });

  if (styleNameInput && styleNameInput.value !== prefs.name) {
    styleNameInput.value = prefs.name;
  }
}

function requestOpenDiary() {
  if (!hasAskedName && currentPage === 0) {
    hasAskedName = true;
    nameInput.value = prefs.name;
    openModal(nameModal, nameInput);
    return;
  }
  flipNext();
}

function finishNamePrompt(saveName) {
  if (saveName) {
    prefs.name = sanitizeName(nameInput.value);
    applyName();
  }
  hasAskedName = true;
  const saved = saveToDeviceNow();
  if (!saved) {
    showToast("Storage is full — your name may not persist after reload.");
  }
  const willFlip = currentPage === 0;
  closeModal(nameModal, { restoreFocus: !willFlip });
  if (willFlip) flipNext();
}

function dismissNameModal() {
  closeModal(nameModal);
}

function safeFileName(ext) {
  const slug = prefs.name
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug ? `Before-2027-${slug}.${ext}` : `Before-2027.${ext}`;
}

function labelForBookPage(page) {
  if (page.kind === "cover") return "Front cover";
  if (page.kind === "back") return "Back cover";
  if (page.kind === "title") return "Title page";
  if (page.kind === "letter") return "Dear Me";
  if (page.kind === "question") return `Question ${page.n}`;
  if (page.kind === "promise") return "A promise";
  return "Closing page";
}

function isPageFilled(page) {
  if (page.kind === "letter") return Boolean((state.mood || "").trim());
  if (page.kind === "question") return Boolean((state["q" + page.n] || "").trim());
  if (page.kind === "promise") return promises.some(([k]) => Boolean((state[k] || "").trim()));
  return false;
}

function updateProgress() {
  const answered = answeredQuestionsCount();
  const pct = Math.round((answered / questions.length) * 100);
  progressBar.style.width = `${pct}%`;
  progressLabel.textContent = `${answered} of ${questions.length} reflections answered`;
  tocCount.textContent = `${answered} / ${questions.length}`;
  const closeMeta = bookEl.querySelector("#close-meta");
  if (closeMeta) closeMeta.textContent = closeMetaCopy(answered);
}

function renderToc() {
  const isPortrait = getIsPortrait();
  const activeIndices = isPortrait || currentPage === 0 || currentPage === bookPages.length - 1
    ? [currentPage]
    : [currentPage % 2 === 1 ? currentPage : currentPage - 1, currentPage % 2 === 1 ? currentPage + 1 : currentPage];

  tocList.innerHTML = bookPages.slice(0, -1).map((page, idx) => {
    const isCurrent = activeIndices.includes(idx);
    const hasField = page.kind === "letter" || page.kind === "question" || page.kind === "promise";
    const filled = hasField && isPageFilled(page);
    const dotHtml = hasField
      ? `<span class="toc-dot${filled ? " is-filled" : ""}" aria-hidden="true"></span>`
      : `<span style="width:7px;flex:none"></span>`;
    const shortTitle = page.kind === "question"
      ? `${page.n}. ${page.title}`
      : labelForBookPage(page);
    const pgLabel = page.kind === "cover" ? "" : String(idx);
    return `
      <li>
        <button type="button" data-goto="${idx}" class="${isCurrent ? "is-current" : ""}">
          ${dotHtml}
          <span class="toc-text">${escapeHtml(shortTitle)}</span>
          <span class="toc-pg">${pgLabel}</span>
        </button>
      </li>`;
  }).join("");
}

function updateChrome() {
  const isCover = currentPage === 0;
  const isBack = currentPage >= bookPages.length - 1;
  const isPortrait = getIsPortrait();
  syncPortraitClass();

  sceneEl.classList.toggle("is-front-cover", !isPortrait && isCover);
  sceneEl.classList.toggle("is-back-cover", !isPortrait && isBack);

  openBtn.hidden = !isCover;
  closeBtn.hidden = isCover;
  tocAnchor.hidden = isCover;
  progressWrap.hidden = isCover;
  dragHint.hidden = !isCover;

  prevBtn.disabled = isCover;
  nextBtn.disabled = isBack;
  edgePrev.disabled = isCover;
  edgeNext.disabled = isBack;

  updateProgress();
  if (prefs.immersive) syncImmersiveScale();

  if (isCover) {
    pager.textContent = "Front cover";
  } else if (isBack) {
    pager.textContent = "Back cover";
  } else if (isPortrait) {
    pager.textContent = `${labelForBookPage(bookPages[currentPage])}  ·  ${currentPage} / ${printPages.length}`;
  } else {
    const leftIdx = currentPage % 2 === 1 ? currentPage : currentPage - 1;
    const left = bookPages[leftIdx];
    const right = bookPages[leftIdx + 1];
    const label = left.kind === "question" && right && right.kind === "question"
      ? `Q${left.n} & Q${right.n}`
      : labelForBookPage(left);
    const spreadNum = Math.floor((leftIdx - 1) / 2) + 1;
    pager.textContent = `${label}  ·  ${spreadNum} / 7`;
  }

  if (!tocPanel.hidden) renderToc();
}

function closePopovers() {
  tocPanel.hidden = true;
  tocBtn.setAttribute("aria-expanded", "false");
  downloadPanel.hidden = true;
  downloadBtn.setAttribute("aria-expanded", "false");
  stylePanel.hidden = true;
  styleBtn.setAttribute("aria-expanded", "false");
  clearConfirm.hidden = true;
  clearBtn.hidden = false;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
}

/* ---------- StPageFlip Initialization & Fallbacks ---------- */

function syncEditorToState(editor) {
  const field = editor.dataset.field;
  if (!field) return;
  if (editor.tagName === "INPUT") {
    state[field] = editor.value;
    stateHtml[field] = escapeHtml(editor.value);
  } else {
    state[field] = editor.innerText.replace(/\n{3,}/g, "\n\n").trimEnd();
    stateHtml[field] = sanitizeAnswerHtml(editor.innerHTML);
    if (!state[field].trim()) {
      state[field] = "";
      stateHtml[field] = "";
    }
    autoGrowTextarea(editor);
  }
  updateProgress();
  scheduleSave();
}

function hydrateEditor(el) {
  const field = el.dataset.field;
  if (!field) return;
  if (el.tagName === "INPUT") {
    el.value = state[field] || "";
  } else {
    el.innerHTML = stateHtml[field] ? sanitizeAnswerHtml(stateHtml[field]) : escapeHtml(state[field] || "");
    autoGrowTextarea(el);
  }
}

/* ---------- Selection Highlighter Menu (Desktop Right-Click / Mobile Long-Press) ---------- */

function hideHighlightMenu() {
  hlMenu.hidden = true;
  savedSelectionRange = null;
  savedSelectionEditor = null;
}

function getActiveEditableSelection() {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
  const endEl = range.endContainer.nodeType === 1 ? range.endContainer : range.endContainer.parentElement;
  const editor = startEl && startEl.closest('[contenteditable="true"]');
  if (!editor || !endEl || editor !== endEl.closest('[contenteditable="true"]')) return null;
  if (!range.toString().trim()) return null;
  return { sel, range, editor };
}

function showHighlightMenuAt(range, editor, preferX, preferY) {
  savedSelectionRange = range.cloneRange();
  savedSelectionEditor = editor;
  const rect = range.getBoundingClientRect();
  const x = typeof preferX === "number" ? preferX : rect.left + rect.width / 2;
  const y = typeof preferY === "number" ? preferY - 12 : rect.top - 10;

  hlMenu.hidden = false;
  const clampedX = Math.max(120, Math.min(window.innerWidth - 120, x));
  const clampedY = Math.max(58, Math.min(window.innerHeight - 20, y));
  hlMenu.style.left = `${clampedX}px`;
  hlMenu.style.top = `${clampedY}px`;
}

function unwrapMarkElement(markEl) {
  const parent = markEl.parentNode;
  if (!parent) return;
  while (markEl.firstChild) parent.insertBefore(markEl.firstChild, markEl);
  parent.removeChild(markEl);
}

function fragmentHasVisibleContent(fragment) {
  return Boolean((fragment.textContent && fragment.textContent.length > 0) || fragment.querySelector("br, mark"));
}

function findEnclosingMark(node, editor) {
  const el = node && node.nodeType === 1 ? node : node && node.parentElement;
  const mark = el && el.closest ? el.closest("mark.hl-mark") : null;
  return mark && editor.contains(mark) ? mark : null;
}

function applyHighlightColor(color) {
  if (!savedSelectionRange || !savedSelectionEditor) { hideHighlightMenu(); return; }
  const editor = savedSelectionEditor;
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(savedSelectionRange);

  if (color === "clear") {
    const startMark = findEnclosingMark(savedSelectionRange.startContainer, editor);
    const endMark = findEnclosingMark(savedSelectionRange.endContainer, editor);

    if (startMark && startMark === endMark) {
      const bg = startMark.style.backgroundColor;
      const beforeRange = document.createRange();
      beforeRange.setStart(startMark, 0);
      beforeRange.setEnd(savedSelectionRange.startContainer, savedSelectionRange.startOffset);

      const afterRange = document.createRange();
      afterRange.setStart(savedSelectionRange.endContainer, savedSelectionRange.endOffset);
      afterRange.setEnd(startMark, startMark.childNodes.length);

      const beforeFrag = beforeRange.cloneContents();
      const middleFrag = savedSelectionRange.cloneContents();
      const afterFrag = afterRange.cloneContents();

      middleFrag.querySelectorAll("mark.hl-mark").forEach(unwrapMarkElement);

      const replacements = [];
      if (fragmentHasVisibleContent(beforeFrag)) {
        const beforeMark = document.createElement("mark");
        beforeMark.className = "hl-mark";
        if (bg) beforeMark.style.backgroundColor = bg;
        beforeMark.appendChild(beforeFrag);
        replacements.push(beforeMark);
      }
      replacements.push(middleFrag);
      if (fragmentHasVisibleContent(afterFrag)) {
        const afterMark = document.createElement("mark");
        afterMark.className = "hl-mark";
        if (bg) afterMark.style.backgroundColor = bg;
        afterMark.appendChild(afterFrag);
        replacements.push(afterMark);
      }
      startMark.replaceWith(...replacements);
    } else {
      const fragment = savedSelectionRange.extractContents();
      fragment.querySelectorAll("mark.hl-mark").forEach(unwrapMarkElement);
      const remainingMark = findEnclosingMark(savedSelectionRange.startContainer, editor);
      if (remainingMark && remainingMark.parentNode) {
        remainingMark.parentNode.insertBefore(fragment, remainingMark.nextSibling);
        if (!remainingMark.textContent && !remainingMark.querySelector("br")) {
          remainingMark.remove();
        }
      } else {
        savedSelectionRange.insertNode(fragment);
      }
    }
  } else {
    const mark = document.createElement("mark");
    mark.className = "hl-mark";
    mark.style.backgroundColor = color;
    mark.appendChild(savedSelectionRange.extractContents());
    savedSelectionRange.insertNode(mark);
  }

  sel.removeAllRanges();
  editor.normalize();
  if (editor === focusTextarea && activeFocusField) {
    state[activeFocusField] = editor.innerText.replace(/\n{3,}/g, "\n\n").trimEnd();
    stateHtml[activeFocusField] = sanitizeAnswerHtml(editor.innerHTML);
    if (!state[activeFocusField].trim()) {
      state[activeFocusField] = "";
      stateHtml[activeFocusField] = "";
    }
    bookEl.querySelectorAll(`[data-field="${activeFocusField}"]`).forEach(hydrateEditor);
    updateFocusStats();
    updateProgress();
    scheduleSave();
  } else {
    syncEditorToState(editor);
  }
  hideHighlightMenu();
}

function bindPageInteractionGuards() {
  const isControl = (target) =>
    target && target.closest && target.closest('textarea, input, [contenteditable="true"], button, select, label, [data-no-flip]');

  const stopForControls = (event) => {
    if (isControl(event.target)) {
      event.stopPropagation();
    }
  };

  for (const type of [
    "mousedown", "mouseup", "mousemove",
    "pointerdown", "pointerup", "pointermove",
    "touchstart", "touchend", "touchmove"
  ]) {
    bookEl.addEventListener(type, stopForControls, { capture: true, passive: true });
  }

  bookEl.addEventListener("pointerdown", () => {
    if (pageFlip) ensurePageFlipBounds();
  }, { capture: true, passive: true });

  bookEl.addEventListener("click", (event) => {
    const actionBtn = event.target.closest("[data-action]");
    if (actionBtn) {
      closePopovers();
      event.stopPropagation();
      if (actionBtn.dataset.action === "open") requestOpenDiary();
      if (actionBtn.dataset.action === "pick-cover") coverImgInput.click();
      if (actionBtn.dataset.action === "print") openPrintPreviewModal();
      if (actionBtn.dataset.action === "download-html") downloadHtmlDiary();
      if (actionBtn.dataset.action === "remind-ics") downloadCalendarReminder();
      if (actionBtn.dataset.action === "share") shareDiary();
      return;
    }
    const expandBtn = event.target.closest("[data-expand]");
    if (expandBtn) {
      closePopovers();
      event.stopPropagation();
      openFocusEditor(expandBtn.dataset.expand);
      return;
    }
    if (isControl(event.target)) {
      closePopovers();
      event.stopPropagation();
    }
  }, { capture: true });

  bookEl.addEventListener("wheel", (event) => {
    const scroller = event.target.closest("[data-scrollable]");
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 2) {
      event.stopPropagation();
    }
  }, { capture: true, passive: true });

  bookEl.addEventListener("paste", (event) => {
    const ed = event.target.closest('[contenteditable="true"]');
    if (!ed) return;
    event.preventDefault();
    const text = (event.clipboardData || window.clipboardData).getData("text/plain");
    document.execCommand("insertText", false, text);
  }, { capture: true });

  bookEl.addEventListener("input", (event) => {
    const target = event.target.closest ? event.target.closest("[data-field]") : event.target;
    if (!target) return;
    syncEditorToState(target);
    if (prefs.immersive) syncImmersiveScale();
  });
}

function initBook() {
  bookEl.innerHTML = bookPages.map((p, idx) => bookPageHtml(p, idx)).join("");
  bindPageInteractionGuards();

  if (window.St && typeof window.St.PageFlip === "function") {
    try {
      pageFlip = new window.St.PageFlip(bookEl, {
        width: 440,
        height: 550,
        size: "stretch",
        minWidth: 280,
        maxWidth: 460,
        minHeight: 380,
        maxHeight: 550,
        showCover: true,
        drawShadow: true,
        maxShadowOpacity: 0.4,
        flippingTime: 850,
        usePortrait: true,
        autoSize: true,
        showPageCorners: true,
        disableFlipByClick: true,
        useMouseEvents: true,
        mobileScrollSupport: true,
        swipeDistance: 36
      });

      pageFlip.loadFromHTML(bookEl.querySelectorAll(".page"));
      pageFlip.on("init", () => {
        updatePageFlipLayout();
        syncPortraitClass();
        updateChrome();
      });
      pageFlip.on("changeState", (event) => {
        if (event.data === "flipping" && !isRestoringPage && !isClearing) {
          playPageTurnSound();
        }
      });
      pageFlip.on("flip", (event) => {
        currentPage = event.data;
        hideHighlightMenu();
        updateChrome();
        if (!isRestoringPage && !isClearing) {
          scheduleSave();
        }
      });
      pageFlip.on("changeOrientation", () => {
        syncPortraitClass();
        updateChrome();
      });
      if (currentPage > 0 && typeof pageFlip.turnToPage === "function") {
        isRestoringPage = true;
        try {
          pageFlip.turnToPage(currentPage);
        } catch (_) {
          // Ignore invalid initial turn
        } finally {
          isRestoringPage = false;
        }
      }
      usingFallback = false;
      observeBookResize();
    } catch (_) {
      pageFlip = null;
      usingFallback = true;
      renderFallbackView();
    }
  } else {
    usingFallback = true;
    renderFallbackView();
  }

  bookEl.querySelectorAll("[data-field]").forEach(hydrateEditor);
  applyCoverImage();
  updateChrome();
}

function renderFallbackView() {
  bookEl.classList.add("is-fallback");
  const isMobile = mobileQuery.matches;
  const pageHtml = (idx) => bookPageHtml(bookPages[idx], idx);
  if (currentPage === 0 || currentPage === bookPages.length - 1 || isMobile) {
    bookEl.innerHTML = `<div class="fallback-single">${pageHtml(currentPage)}</div>`;
  } else {
    const leftIdx = currentPage % 2 === 1 ? currentPage : currentPage - 1;
    bookEl.innerHTML = `<div class="fallback-spread">${pageHtml(leftIdx)}${pageHtml(leftIdx + 1)}</div>`;
  }
  bookEl.querySelectorAll("[data-field]").forEach(hydrateEditor);
  applyCoverImage();
}

function ensurePageFlipBounds() {
  if (!pageFlip || typeof pageFlip.getBoundsRect !== "function") return;
  const br = pageFlip.getBoundsRect();
  if (!br || (br.width > 0 && br.height > 0)) return;
  updatePageFlipLayout();
  syncPortraitClass();
  updateChrome();
}

function observeBookResize() {
  if (typeof ResizeObserver === "undefined" || !pageFlip) return;
  if (bookResizeObserver) {
    bookResizeObserver.disconnect();
    bookResizeObserver = null;
  }
  lastObservedBookW = Math.round(bookEl.offsetWidth);
  lastObservedBookH = Math.round(bookEl.offsetHeight);
  bookResizeObserver = new ResizeObserver((entries) => {
    if (!pageFlip || isRestoringPage || isClearing) return;
    const entry = entries[0];
    const rect = entry && entry.contentRect;
    const w = Math.round(rect ? rect.width : bookEl.offsetWidth);
    const h = Math.round(rect ? rect.height : bookEl.offsetHeight);
    const wasZero = lastObservedBookW === 0 || lastObservedBookH === 0;
    const nowPositive = w > 0 && h > 0;
    const changed = Math.abs(w - lastObservedBookW) > 1 || Math.abs(h - lastObservedBookH) > 1;
    const br = typeof pageFlip.getBoundsRect === "function" ? pageFlip.getBoundsRect() : null;
    const boundsZero = Boolean(br && (br.width === 0 || br.height === 0));
    lastObservedBookW = w;
    lastObservedBookH = h;
    if (nowPositive && (wasZero || boundsZero || changed)) {
      updatePageFlipLayout();
      syncPortraitClass();
      updateChrome();
    }
  });
  bookResizeObserver.observe(bookEl);
}

function refreshPageFlipBounds() {
  if (!pageFlip) return;
  updatePageFlipLayout();
  syncPortraitClass();
  updateChrome();
}

function flipNext() {
  closePopovers();
  if (pageFlip) {
    ensurePageFlipBounds();
    pageFlip.flipNext();
  } else {
    const step = (currentPage === 0 || mobileQuery.matches) ? 1 : 2;
    const next = Math.min(bookPages.length - 1, currentPage + step);
    if (next !== currentPage) playPageTurnSound();
    currentPage = next;
    hideHighlightMenu();
    renderFallbackView();
    updateChrome();
    if (!isRestoringPage && !isClearing) scheduleSave();
  }
}

function flipPrev() {
  closePopovers();
  if (pageFlip) {
    ensurePageFlipBounds();
    pageFlip.flipPrev();
  } else {
    const step = (currentPage === 1 || mobileQuery.matches) ? 1 : 2;
    const prev = Math.max(0, currentPage - step);
    if (prev !== currentPage) playPageTurnSound();
    currentPage = prev;
    hideHighlightMenu();
    renderFallbackView();
    updateChrome();
    if (!isRestoringPage && !isClearing) scheduleSave();
  }
}

function goToPage(index) {
  closePopovers();
  const clamped = Math.max(0, Math.min(bookPages.length - 1, index));
  if (pageFlip) {
    ensurePageFlipBounds();
    pageFlip.flip(clamped);
  } else {
    if (clamped !== currentPage) playPageTurnSound();
    currentPage = clamped;
    hideHighlightMenu();
    renderFallbackView();
    updateChrome();
    if (!isRestoringPage && !isClearing) scheduleSave();
  }
}

/* ---------- Focus Writing Modal (Unlimited Space) ---------- */

function openFocusEditor(field) {
  activeFocusField = field;
  const qMatch = questions.find((q) => "q" + q.n === field);
  const pMatch = promises.find(([k]) => k === field);

  if (qMatch) {
    focusKicker.textContent = `Question ${qMatch.n} of 10`;
    focusTitle.textContent = qMatch.title;
    focusPrompts.innerHTML = qMatch.body.map((p) => `<p>${p}</p>`).join("");
    focusPrompts.hidden = false;
  } else if (pMatch) {
    focusKicker.textContent = "A Promise Before 2027";
    focusTitle.textContent = pMatch[1];
    focusPrompts.hidden = true;
  } else {
    return;
  }

  focusTextarea.innerHTML = stateHtml[field]
    ? sanitizeAnswerHtml(stateHtml[field])
    : escapeHtml(state[field] || "");
  updateFocusStats();
  openModal(focusModal, focusTextarea);
}

function updateFocusStats() {
  const txt = focusTextarea.innerText || "";
  const words = countWords(txt);
  const chars = txt.trimEnd().length;
  focusStats.textContent = `${words} ${words === 1 ? "word" : "words"} · ${chars} chars`;
}

function stopDictation() {
  if (recognition && isListening) {
    try { recognition.stop(); } catch (_) {}
  }
  isListening = false;
  if (micBtn) {
    micBtn.classList.remove("is-listening");
    micBtn.setAttribute("aria-pressed", "false");
    micBtn.textContent = "🎙 Speak";
  }
}

function toggleDictation() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    showToast("Voice dictation is not supported in this browser (try Chrome or Edge).");
    return;
  }
  if (isListening) {
    stopDictation();
    return;
  }
  try {
    recognition = new SpeechRec();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onstart = () => {
      isListening = true;
      micBtn.classList.add("is-listening");
      micBtn.setAttribute("aria-pressed", "true");
      micBtn.textContent = "⏹ Stop";
    };
    recognition.onresult = (event) => {
      let chunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) chunk += event.results[i][0].transcript;
      }
      if (!chunk.trim() || !activeFocusField) return;
      const existing = focusTextarea.innerText.trimEnd();
      const separator = existing && !existing.endsWith(" ") && !existing.endsWith("\n") ? " " : "";
      focusTextarea.appendChild(document.createTextNode(separator + chunk.trim()));
      state[activeFocusField] = focusTextarea.innerText.replace(/\n{3,}/g, "\n\n").trimEnd();
      stateHtml[activeFocusField] = sanitizeAnswerHtml(focusTextarea.innerHTML);
      bookEl.querySelectorAll(`[data-field="${activeFocusField}"]`).forEach(hydrateEditor);
      updateFocusStats();
      updateProgress();
      scheduleSave();
    };
    recognition.onerror = () => {
      stopDictation();
      showToast("Microphone unavailable — check browser mic permission.");
    };
    recognition.onend = () => stopDictation();
    recognition.start();
  } catch (_) {
    stopDictation();
    showToast("Could not start voice dictation.");
  }
}

function closeFocusEditor() {
  if (!activeFocusField) return;
  stopDictation();
  const field = activeFocusField;
  state[field] = focusTextarea.innerText.replace(/\n{3,}/g, "\n\n").trimEnd();
  stateHtml[field] = sanitizeAnswerHtml(focusTextarea.innerHTML);
  if (!state[field].trim()) {
    state[field] = "";
    stateHtml[field] = "";
  }
  bookEl.querySelectorAll(`[data-field="${field}"]`).forEach(hydrateEditor);
  hideHighlightMenu();
  updateProgress();
  scheduleSave();
  closeModal(focusModal);
  activeFocusField = null;
}


function clearAllAnswers() {
  clearTimeout(saveTimer);
  saveTimer = null;
  isClearing = true;
  for (const key of fields) {
    state[key] = "";
    stateHtml[key] = "";
  }
  prefs.name = "";
  prefs.font = "hand";
  prefs.ink = "#171717";
  prefs.hl = "transparent";
  prefs.textSize = 23;
  prefs.zoom = 1;
  prefs.wide = false;
  prefs.sound = true;
  prefs.coverImage = "";
  prefs.theme = "day";
  hasAskedName = false;
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}

  bookEl.querySelectorAll("[data-field]").forEach(hydrateEditor);
  applyName();
  applyPrefs();
  applyCoverImage();
  closePopovers();
  hideHighlightMenu();
  if (clearModal && !clearModal.hidden) closeModal(clearModal);

  try {
    if (pageFlip && typeof pageFlip.turnToPage === "function") {
      pageFlip.turnToPage(0);
      currentPage = 0;
    } else {
      currentPage = 0;
      renderFallbackView();
    }
  } catch (_) {
    currentPage = 0;
    if (!pageFlip) renderFallbackView();
  } finally {
    isClearing = false;
  }

  updateChrome();
  if (saveBadge) {
    saveBadge.classList.remove("is-saving");
    saveBadge.textContent = "Blank diary";
  }
  showToast("Cleared everything — your diary is blank.");
}

function openClearModal() {
  closePopovers();
  if (isDiaryEmpty()) {
    showToast("Your diary is already blank.");
    return;
  }
  openModal(clearModal, clearModalCancel);
}

/* ---------- Events ---------- */

openBtn.addEventListener("click", requestOpenDiary);
closeBtn.addEventListener("click", () => goToPage(0));
prevBtn.addEventListener("click", flipPrev);
nextBtn.addEventListener("click", flipNext);
edgePrev.addEventListener("click", flipPrev);
edgeNext.addEventListener("click", flipNext);

/* ---------- Style, View Fit, Zoom, Fullscreen & Name Events ---------- */

styleBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const willOpen = stylePanel.hidden;
  closePopovers();
  if (willOpen) {
    styleNameInput.value = prefs.name;
    stylePanel.hidden = false;
    styleBtn.setAttribute("aria-expanded", "true");
  }
});

styleNameInput.addEventListener("input", () => {
  prefs.name = styleNameInput.value.replace(/[\r\n\x00-\x1f\x7f]/g, "").slice(0, 40);
  applyName();
  scheduleSave();
});

styleNameInput.addEventListener("change", () => {
  prefs.name = sanitizeName(styleNameInput.value);
  applyName();
  scheduleSave();
});

fontChips.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-font]");
  if (!btn) return;
  prefs.font = btn.dataset.font;
  applyPrefs();
  scheduleSave();
});

inkSwatches.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-ink]");
  if (!btn) return;
  prefs.ink = btn.dataset.ink;
  applyPrefs();
  scheduleSave();
});

hlSwatches.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-hl]");
  if (!btn) return;
  prefs.hl = btn.dataset.hl;
  applyPrefs();
  scheduleSave();
});

textSmallerBtn.addEventListener("click", () => {
  prefs.textSize = Math.max(17, prefs.textSize - 2);
  applyPrefs();
  scheduleSave();
});
textResetBtn.addEventListener("click", () => {
  prefs.textSize = 23;
  applyPrefs();
  scheduleSave();
});
textLargerBtn.addEventListener("click", () => {
  prefs.textSize = Math.min(34, prefs.textSize + 2);
  applyPrefs();
  scheduleSave();
});

zoomOutBtn.addEventListener("click", () => {
  prefs.zoom = Math.max(0.8, Math.round((prefs.zoom - 0.1) * 10) / 10);
  applyPrefs();
});
zoomInBtn.addEventListener("click", () => {
  prefs.zoom = Math.min(1.25, Math.round((prefs.zoom + 0.1) * 10) / 10);
  applyPrefs();
});
fitBtn.addEventListener("click", () => {
  prefs.immersive = false;
  prefs.wide = false;
  prefs.zoom = 1;
  applyPrefs();
  scheduleSave();
});
wideBtn.addEventListener("click", () => {
  prefs.immersive = false;
  prefs.wide = true;
  applyPrefs();
  scheduleSave();
});
fitQuickBtn.addEventListener("click", () => {
  prefs.immersive = false;
  prefs.wide = !prefs.wide;
  if (!prefs.wide) prefs.zoom = 1;
  applyPrefs();
  scheduleSave();
});

resetStyleBtn.addEventListener("click", () => {
  prefs.immersive = false;
  prefs.font = "hand";
  prefs.ink = "#171717";
  prefs.hl = "transparent";
  prefs.textSize = 23;
  prefs.zoom = 1;
  prefs.wide = false;
  prefs.sound = true;
  prefs.theme = "day";
  applyPrefs();
  scheduleSave();
  showToast("Reset writing & view style to default.");
});

if (soundToggleBtn) {
  soundToggleBtn.addEventListener("click", () => {
    prefs.sound = !prefs.sound;
    applyPrefs();
    scheduleSave();
    if (prefs.sound) playPageTurnSound();
  });
}

if (coverImgInput) {
  coverImgInput.addEventListener("change", () => {
    const file = coverImgInput.files && coverImgInput.files[0];
    if (file) handleCoverImageFile(file);
    coverImgInput.value = "";
  });
}

if (coverImgRemove) {
  coverImgRemove.addEventListener("click", () => {
    prefs.coverImage = "";
    applyCoverImage();
    const saved = saveToDeviceNow();
    showToast(
      saved
        ? "Removed custom cover photo."
        : "Removed cover photo, but storage could not be updated."
    );
  });
}

fullscreenBtn.addEventListener("click", async () => {
  const next = !prefs.immersive;
  setImmersive(next);
  try {
    if (next) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch (_) {
    // Pure CSS immersive mode still fills the viewport cleanly even if Fullscreen API is blocked
  }
});

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && prefs.immersive) {
    setImmersive(false);
  }
  syncImmersiveScale();
});

window.addEventListener("resize", () => {
  syncPortraitClass();
  if (prefs.immersive) syncImmersiveScale();
});

nameGo.addEventListener("click", () => finishNamePrompt(true));
nameSkip.addEventListener("click", () => finishNamePrompt(false));
nameBackdrop.addEventListener("click", dismissNameModal);
nameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { event.preventDefault(); finishNamePrompt(true); }
  if (event.key === "Escape") { event.preventDefault(); dismissNameModal(); }
});

printBtn.addEventListener("click", openPrintPreviewModal);
printCancel.addEventListener("click", () => closeModal(printModal));
printBackdrop.addEventListener("click", () => closeModal(printModal));
printIncludeCover.addEventListener("change", () => {
  renderPrintPreview(printIncludeCover.checked);
});
printConfirm.addEventListener("click", () => {
  pendingPrintIncludeCover = Boolean(printIncludeCover.checked);
  closeModal(printModal);
  buildFlat(pendingPrintIncludeCover);
  setTimeout(() => window.print(), 120);
});

if (themeRow) {
  themeRow.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-theme]");
    if (!btn) return;
    prefs.theme = btn.dataset.theme === "evening" ? "evening" : "day";
    applyPrefs();
    scheduleSave();
  });
}

dlJsonBtn.addEventListener("click", exportJsonBackup);
importJsonBtn.addEventListener("click", () => { closePopovers(); importJsonInput.click(); });
importJsonInput.addEventListener("change", () => {
  const file = importJsonInput.files && importJsonInput.files[0];
  if (file) handleImportBackup(file);
  importJsonInput.value = "";
});
dlIcsBtn.addEventListener("click", downloadCalendarReminder);
micBtn.addEventListener("click", toggleDictation);

tocBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const willOpen = tocPanel.hidden;
  closePopovers();
  if (willOpen) {
    renderToc();
    tocPanel.hidden = false;
    tocBtn.setAttribute("aria-expanded", "true");
  }
});

tocList.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-goto]");
  if (!btn) return;
  goToPage(Number(btn.dataset.goto));
});

clearBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  if (isDiaryEmpty()) {
    showToast("Your diary is already blank.");
    return;
  }
  clearBtn.hidden = true;
  clearConfirm.hidden = false;
});

clearYes.addEventListener("click", (event) => {
  event.stopPropagation();
  clearAllAnswers();
});

clearNo.addEventListener("click", (event) => {
  event.stopPropagation();
  clearConfirm.hidden = true;
  clearBtn.hidden = false;
});

downloadBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const willOpen = downloadPanel.hidden;
  closePopovers();
  if (willOpen) {
    downloadPanel.hidden = false;
    downloadBtn.setAttribute("aria-expanded", "true");
  }
});

dlHtmlBtn.addEventListener("click", () => { downloadHtmlDiary(); });
dlTxtBtn.addEventListener("click", () => { downloadTextDiary(); });

toolbarClearBtn.addEventListener("click", openClearModal);
clearModalCancel.addEventListener("click", () => closeModal(clearModal));
clearBackdrop.addEventListener("click", () => closeModal(clearModal));
clearModalConfirm.addEventListener("click", clearAllAnswers);

function openPolicyModal(tab, moveTabFocus = false) {
  const showTerms = tab === "terms";
  policyTitle.textContent = showTerms ? "Terms of Use" : "Privacy Policy";
  policyBodyPrivacy.hidden = showTerms;
  policyBodyTerms.hidden = !showTerms;
  let activeTabBtn = null;
  policyModal.querySelectorAll("[data-policy-tab]").forEach((btn) => {
    const active = btn.dataset.policyTab === (showTerms ? "terms" : "privacy");
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
    btn.setAttribute("tabindex", active ? "0" : "-1");
    if (active) activeTabBtn = btn;
  });
  if (policyModal.hidden) {
    openModal(policyModal, activeTabBtn || policyClose);
  } else if (moveTabFocus && activeTabBtn) {
    activeTabBtn.focus();
  }
}

document.querySelectorAll("[data-policy]").forEach((btn) => {
  btn.addEventListener("click", () => openPolicyModal(btn.dataset.policy));
});
const policyTabButtons = Array.from(policyModal.querySelectorAll("[data-policy-tab]"));
policyTabButtons.forEach((btn, idx) => {
  btn.addEventListener("click", () => openPolicyModal(btn.dataset.policyTab));
  btn.addEventListener("keydown", (event) => {
    let nextIdx = -1;
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % policyTabButtons.length;
    if (event.key === "ArrowLeft") nextIdx = (idx - 1 + policyTabButtons.length) % policyTabButtons.length;
    if (event.key === "Home") nextIdx = 0;
    if (event.key === "End") nextIdx = policyTabButtons.length - 1;
    if (nextIdx >= 0) {
      event.preventDefault();
      openPolicyModal(policyTabButtons[nextIdx].dataset.policyTab, true);
    }
  });
});
policyClose.addEventListener("click", () => closeModal(policyModal));
policyBackdrop.addEventListener("click", () => closeModal(policyModal));

document.addEventListener("contextmenu", (event) => {
  const ed = event.target.closest && event.target.closest('[contenteditable="true"]');
  if (!ed) return;
  const info = getActiveEditableSelection();
  if (info && info.editor === ed) {
    event.preventDefault();
    showHighlightMenuAt(info.range, info.editor, event.clientX, event.clientY);
  }
});

document.addEventListener("selectionchange", () => {
  clearTimeout(selTimer);
  selTimer = setTimeout(() => {
    const info = getActiveEditableSelection();
    if (info && window.matchMedia("(pointer: coarse)").matches) {
      showHighlightMenuAt(info.range, info.editor);
    } else if (!info && !hlMenu.hidden) {
      hideHighlightMenu();
    }
  }, 260);
});

hlMenu.addEventListener("mousedown", (event) => {
  event.preventDefault();
});

hlMenu.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-mark]");
  if (!btn) return;
  applyHighlightColor(btn.dataset.mark);
});

focusTextarea.addEventListener("paste", (event) => {
  event.preventDefault();
  const text = (event.clipboardData || window.clipboardData).getData("text/plain");
  document.execCommand("insertText", false, text);
});

focusTextarea.addEventListener("input", () => {
  if (!activeFocusField) return;
  state[activeFocusField] = focusTextarea.innerText.replace(/\n{3,}/g, "\n\n").trimEnd();
  stateHtml[activeFocusField] = sanitizeAnswerHtml(focusTextarea.innerHTML);
  bookEl.querySelectorAll(`[data-field="${activeFocusField}"]`).forEach(hydrateEditor);
  updateFocusStats();
  updateProgress();
  scheduleSave();
});

focusClose.addEventListener("click", closeFocusEditor);
focusBackdrop.addEventListener("click", closeFocusEditor);

document.addEventListener("click", (event) => {
  if (!event.target.closest(".menu-anchor")) closePopovers();
  if (!event.target.closest("#hl-menu")) {
    const info = getActiveEditableSelection();
    if (!info) hideHighlightMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    handleModalFocusTrap(event);
    return;
  }
  if (event.key === "Escape") {
    if (!printModal.hidden) { closeModal(printModal); return; }
    if (!policyModal.hidden) { closeModal(policyModal); return; }
    if (!hlMenu.hidden) { hideHighlightMenu(); return; }
    if (!clearModal.hidden) { closeModal(clearModal); return; }
    if (!nameModal.hidden) { dismissNameModal(); return; }
    if (!focusModal.hidden) { closeFocusEditor(); return; }
    if (!tocPanel.hidden || !downloadPanel.hidden || !stylePanel.hidden) { closePopovers(); return; }
    if (prefs.immersive) {
      setImmersive(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      return;
    }
    if (currentPage !== 0 && !event.target.closest('textarea, input, [contenteditable="true"]')) {
      goToPage(0);
    }
    return;
  }
  if (!printModal.hidden || !policyModal.hidden || !clearModal.hidden || !nameModal.hidden || !focusModal.hidden) return;
  if (event.target.closest('textarea, input, [contenteditable="true"]')) return;
  if (event.key === "ArrowRight") flipNext();
  if (event.key === "ArrowLeft") flipPrev();
});

window.addEventListener("beforeprint", () => {
  buildFlat(pendingPrintIncludeCover !== null ? pendingPrintIncludeCover : includeCoverInPrint);
});
window.addEventListener("afterprint", () => {
  pendingPrintIncludeCover = null;
});
window.addEventListener("pagehide", () => { if (saveTimer) saveToDeviceNow(); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && saveTimer) saveToDeviceNow();
});

mobileQuery.addEventListener("change", () => {
  if (usingFallback) renderFallbackView();
  updateChrome();
});

if (micBtn) {
  micBtn.title = DICTATION_TOOLTIP;
}
loadFromDevice();
initBook();
applyPrefs();
applyName();
if (document.readyState === "complete") {
  refreshPageFlipBounds();
} else {
  window.addEventListener("load", refreshPageFlipBounds, { once: true });
}
if (restoredFromStorage) {
  showToast("Restored your saved diary from this device.");
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

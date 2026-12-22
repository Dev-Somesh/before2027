const questions = [
  {
    n: 1,
    title: "What did you tolerate this year that you promised yourself you wouldn't?",
    body: [
      "Someone's behaviour? A one-sided friendship? A job that made you miserable?",
      "Be honest about what drained you, including any social media feed that left you worse every day. Social media scrolling trains your brain every day, so fill it with people who add to your life."
    ]
  },
  {
    n: 2,
    title: "When were you genuinely happy this year?",
    body: [
      "Forget your achievements for a moment.",
      "When did you last laugh until your stomach hurt? Where were you? Who were you with? What were you doing?",
      "Whatever comes to mind deserves more space in your next year."
    ]
  },
  {
    n: 3,
    title: "Who did you become while trying to keep everyone else happy?",
    body: [
      "Think about the times you said yes when you wanted to say no.",
      "The things you gave up. The opinions you kept to yourself. The feelings you swallowed.",
      "How much of yourself did you sacrifice just to keep the peace?"
    ]
  },
  {
    n: 4,
    title: "What did you spend way too much time worrying about?",
    body: [
      "Go back to January.",
      "Think about everything you were convinced would go wrong.",
      "How much of it actually happened? And how many perfectly good days did you lose worrying about something that never did?"
    ]
  },
  {
    n: 5,
    title: "Who deserves more of your time next year, and who deserves less?",
    body: [
      "Who checked on you without needing something? Who only showed up for a favour?",
      "Ask the same of who you follow — keep only the ones who make you better."
    ]
  },
  {
    n: 6,
    title: "What would you have done differently if nobody could judge you?",
    body: [
      "Would you have changed careers? Started that page? Worn different clothes? Left that relationship? Moved somewhere new?",
      "Write down every answer.",
      "You might be surprised by how much of your life is being decided by other people's opinions."
    ]
  },
  {
    n: 7,
    title: "What did you accomplish this year that you never gave yourself credit for?",
    body: [
      "Maybe you walked away from something difficult.",
      "Maybe you started again after losing everything. Maybe you finally learned to stand up for yourself.",
      "Some of your biggest victories never made it onto social media. Count those too."
    ]
  },
  {
    n: 8,
    title: "What are you still waiting for an apology for?",
    body: [
      "Who hurt you so deeply that you're still rehearsing conversations with them in your head?",
      "Write down what you wish they had said.",
      "Then ask yourself how much more of your future you're willing to spend waiting for those words."
    ]
  },
  {
    n: 9,
    title: "If you repeated your current daily routine for the next five years, where would you end up?",
    body: [
      "Same habits. Same screen time. Same spending patterns. Same priorities. Same excuses.",
      "Would you be happy with the life you'd have in 2032?",
      "Your answer tells you what needs to change first."
    ]
  },
  {
    n: 10,
    title: "What would make December 2027 feel like a year well lived?",
    body: [
      "Picture yourself sitting in this exact same spot a year from now.",
      "What would you be proud of? What would you have finally let go of? Who would still be beside you?",
      "Write it down in detail.",
      "Now choose one thing you can start doing tomorrow."
    ]
  }
];

/* 16 pages total = rigid front cover + 7 inner spreads (14 pages) + rigid back cover */
const bookPages = [
  { id: "cover", kind: "cover", density: "hard" },
  { id: "title", kind: "title" },
  { id: "letter", kind: "letter" },
  ...questions.map((q) => ({ id: "q" + q.n, kind: "question", ...q })),
  { id: "promise", kind: "promise" },
  { id: "close", kind: "close" },
  { id: "back", kind: "back", density: "hard" }
];

/* Inner printable pages (excludes hard covers) */
const printPages = bookPages.filter((p) => p.kind !== "cover" && p.kind !== "back");

const STORAGE_KEY = "before2027_diary_v1";
const ALLOWED_MARKS = new Set(["#fff2a6", "#fbd8c8", "#d6ebd0", "#d1e6f7"]);

const fields = ["mood", "leave", "take", "promise", ...questions.map((q) => "q" + q.n)];
const state = Object.fromEntries(fields.map((key) => [key, ""]));      // Plain text (for counts & .txt)
const stateHtml = Object.fromEntries(fields.map((key) => [key, ""]));  // Sanitized HTML (preserves <mark> highlights)

/* In-memory writing & view preferences (synced to localStorage on this device only) */
const FONT_MAP = {
  hand: '"Caveat", "Segoe Script", cursive',
  serif: '"Cormorant Garamond", "Palatino Linotype", Palatino, Georgia, serif',
  clean: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  mono: '"Courier Prime", "Courier New", monospace'
};

/* Readable body/question font paired with each chosen diary style */
const BODY_FONT_MAP = {
  hand: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: '"Cormorant Garamond", "Palatino Linotype", Palatino, Georgia, serif',
  clean: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  mono: '"Courier Prime", "Courier New", monospace'
};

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
let audioCtx = null;
let savedSelectionRange = null;
let savedSelectionEditor = null;
let selTimer = null;
let recognition = null;
let isListening = false;
let includeCoverInPrint = true;

const letter = [
  "It is late December, and the world outside feels like it is holding its breath before the turn of the year. I am writing this to you because, looking back, so much of 2026 was spent running — fulfilling deadlines, managing other people's expectations, and caring for everyone except yourself. It is time to stop the noise.",
  "Consider these next ten questions not as a test, but as a mirror — a quiet, honest sit-down where we finally listen to the things we’ve been too busy to acknowledge. Let us begin."
];

const promises = [
  ["leave", "One thing I am leaving behind in 2026"],
  ["take", "One thing I am taking with me into 2027"],
  ["promise", "One promise I am making to myself starting tomorrow"]
];

/* Hand-crafted antique brass & blown-glass Victorian hourglass (unique gradient IDs per instance) */
function makeHourglassSvg(prefix, small) {
  const cap = `${prefix}-cap`;
  const pil = `${prefix}-pil`;
  const gls = `${prefix}-gls`;
  const snd = `${prefix}-snd`;
  return `
  <svg class="hourglass${small ? " small" : ""}" viewBox="0 0 100 150" aria-hidden="true">
    <defs>
      <linearGradient id="${cap}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#53421c"/>
        <stop offset="22%" stop-color="#b49a5a"/>
        <stop offset="48%" stop-color="#e3cf94"/>
        <stop offset="76%" stop-color="#8b7338"/>
        <stop offset="100%" stop-color="#4e3e1a"/>
      </linearGradient>
      <linearGradient id="${pil}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#5b4921"/>
        <stop offset="45%" stop-color="#d7c183"/>
        <stop offset="100%" stop-color="#5c4920"/>
      </linearGradient>
      <radialGradient id="${gls}" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
        <stop offset="55%" stop-color="#f7f2e7" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#d8c8a8" stop-opacity="0.28"/>
      </radialGradient>
      <linearGradient id="${snd}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f0c79e"/>
        <stop offset="48%" stop-color="#d99b6a"/>
        <stop offset="100%" stop-color="#a86d42"/>
      </linearGradient>
    </defs>

    <ellipse cx="50" cy="143" rx="34" ry="4" fill="rgba(78,62,26,0.16)"/>

    <rect x="19" y="21" width="4.4" height="108" rx="1.6" fill="url(#${pil})"/>
    <rect x="76.6" y="21" width="4.4" height="108" rx="1.6" fill="url(#${pil})"/>
    <rect x="17.8" y="34" width="6.8" height="3.2" rx="1.4" fill="url(#${cap})"/>
    <rect x="75.4" y="34" width="6.8" height="3.2" rx="1.4" fill="url(#${cap})"/>
    <rect x="17.8" y="73" width="6.8" height="4" rx="1.8" fill="url(#${cap})"/>
    <rect x="75.4" y="73" width="6.8" height="4" rx="1.8" fill="url(#${cap})"/>
    <rect x="17.8" y="112" width="6.8" height="3.2" rx="1.4" fill="url(#${cap})"/>
    <rect x="75.4" y="112" width="6.8" height="3.2" rx="1.4" fill="url(#${cap})"/>

    <path d="M27 23 C27 48, 37 64, 47.6 74 L47.6 76 C37 86, 27 102, 27 127 L73 127 C73 102, 63 86, 52.4 76 L52.4 74 C63 64, 73 48, 73 23 Z"
          fill="url(#${gls})" stroke="#8b7646" stroke-width="1.4" stroke-opacity="0.72"/>

    <path d="M31 44 Q50 48 69 44 C64 57, 56 66, 50.8 73 L49.2 73 C44 66, 36 57, 31 44 Z" fill="url(#${snd})"/>
    <ellipse cx="50" cy="44" rx="19" ry="2.6" fill="#ecc49d" opacity="0.88"/>

    <line x1="50" y1="73" x2="50" y2="115" stroke="#c98b5b" stroke-width="1.5" stroke-linecap="round" opacity="0.9"/>
    <circle cx="50" cy="86" r="0.9" fill="#d99b6a"/>
    <circle cx="50.4" cy="96" r="0.8" fill="#c78757"/>
    <circle cx="49.7" cy="105" r="0.8" fill="#e5b98e"/>

    <path d="M28.5 126 C29 116, 40 109, 50 106 C60 109, 71 116, 71.5 126 Z" fill="url(#${snd})"/>
    <path d="M35 120 Q50 112 65 120" fill="none" stroke="#f2cfb0" stroke-width="1" opacity="0.5"/>

    <path d="M32 29 C32 45, 38 56, 44 64" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
    <path d="M32 121 C32 106, 38 94, 44 86" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" opacity="0.58"/>
    <path d="M67 31 C67 42, 64 51, 59 58" fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" opacity="0.38"/>

    <rect x="44" y="72.4" width="12" height="5.2" rx="2.2" fill="url(#${cap})" stroke="#5b4921" stroke-width="0.6"/>

    <rect x="14" y="15" width="72" height="6.5" rx="3" fill="url(#${cap})"/>
    <rect x="11" y="10" width="78" height="6" rx="2.6" fill="url(#${cap})"/>
    <rect x="20" y="7" width="60" height="3.6" rx="1.8" fill="url(#${cap})"/>
    <circle cx="50" cy="5.5" r="2.2" fill="#d9c282" stroke="#6c5827" stroke-width="0.6"/>

    <rect x="14" y="128.5" width="72" height="6.5" rx="3" fill="url(#${cap})"/>
    <rect x="11" y="134" width="78" height="6" rx="2.6" fill="url(#${cap})"/>
    <rect x="16" y="139.2" width="68" height="2.8" rx="1.4" fill="#635022"/>
  </svg>`;
}

const standaloneFallbackCss = `
  :root { --ink:#000; --ink-body:#171717; --ink-soft:#595248; --gold:#796631; --paper:#fff; --banner:#f6f2eb; --line:rgba(0,0,0,.26); --serif:"DM Sans",-apple-system,Segoe UI,sans-serif; --display:"Cormorant Garamond",Georgia,serif; --script:"Great Vibes","Segoe Script",cursive; --hand:"Caveat","Segoe Script",cursive; }
  * { box-sizing:border-box; }
  body.standalone { margin:0; background:#efe7dc; color:var(--ink); font-family:var(--serif); padding:28px 16px 64px; }
  .doc-toolbar { width:min(740px,100%); margin:0 auto 18px; display:flex; justify-content:space-between; gap:12px; align-items:center; flex-wrap:wrap; }
  .doc-toolbar p { margin:0; color:var(--ink-soft); font-size:14px; }
  .doc-toolbar button { border:none; background:var(--gold); color:#fff; border-radius:999px; padding:8px 18px; font-size:14px; cursor:pointer; }
  .flat { display:flex; flex-direction:column; gap:28px; align-items:center; }
  .leaf { position:relative; width:min(740px,100%); min-height:960px; background:#fff; box-shadow:0 16px 40px rgba(80,64,36,.14); border-radius:3px; display:flex; flex-direction:column; }
  .leaf-inner { position:relative; z-index:1; flex:1; padding:48px 52px 56px; display:flex; flex-direction:column; }
  .kind-title .leaf-inner,.kind-close .leaf-inner { align-items:center; justify-content:center; text-align:center; min-height:940px; }
  .folio { position:absolute; bottom:14px; right:22px; font-family:var(--display); font-size:14px; color:var(--ink-soft); }
  .wash { position:absolute; inset:0 0 auto 0; height:220px; overflow:hidden; pointer-events:none; background:linear-gradient(180deg,#faf6ee,transparent); }
  .blob { position:absolute; border-radius:50%; filter:blur(22px); opacity:.78; }
  .blob.a { width:230px; height:145px; left:-56px; top:-36px; background:#ebb39a; }
  .blob.b { width:170px; height:110px; left:48px; top:-18px; background:#f3cbb6; }
  .blob.c { width:230px; height:150px; right:-50px; top:-28px; background:#f0dfcb; }
  .blob.d { width:140px; height:90px; right:20px; top:34px; background:#ead2b8; }
  .hourglass { width:62px; height:92px; display:block; margin:0 auto 8px; position:relative; z-index:1; }
  .hourglass.small { width:42px; height:64px; }
  .eyebrow { margin:0 0 6px; letter-spacing:.22em; text-transform:uppercase; font-size:11.5px; color:var(--gold); position:relative; z-index:1; }
  h1 { margin:0; font-family:var(--display); font-weight:600; font-size:72px; line-height:.9; color:var(--gold); position:relative; z-index:1; }
  .script { margin:10px 0 0; font-family:var(--script); font-size:34px; color:var(--gold); position:relative; z-index:1; }
  .banner { margin:22px 0 0; background:var(--banner); color:var(--gold); font-family:var(--display); font-size:26px; font-weight:600; padding:12px 20px; border-radius:8px; text-align:center; position:relative; z-index:1; }
  .kind-promise .banner { margin:0 0 12px; width:100%; }
  .dateline { display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; padding-bottom:10px; border-bottom:1px solid rgba(0,0,0,.12); margin-bottom:14px; }
  .dear { margin:8px 0 12px; font-family:var(--display); font-style:italic; font-size:34px; }
  .prose p { margin:0 0 10px; font-size:14.5px; line-height:1.58; color:var(--ink-body); }
  .letter-sign { margin-top:auto; padding-top:18px; font-family:var(--display); font-style:italic; font-size:19px; color:var(--gold); }
  .q-title { margin:0 0 10px; font-size:17px; font-weight:700; line-height:1.38; }
  .q-num { color:var(--gold); margin-right:4px; }
  .answer { display:flex; flex-direction:column; width:100%; margin-top:8px; }
  .answer-head { margin:6px 0 3px; }
  .answer-label { font-size:12.5px; color:var(--ink-soft); }
  .kind-promise .answer-label { font-weight:700; color:var(--ink); }
  .promises { display:flex; flex-direction:column; gap:12px; }
  .hand { font-family:var(--hand); font-size:23px; line-height:34px; white-space:pre-wrap; overflow-wrap:anywhere; min-height:272px; padding:0 4px; background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 33px,var(--line) 33px,var(--line) 34px); }
  .hand.compact { min-height:120px; }
  .hand.inline { display:inline-block; min-height:0; min-width:140px; background:none; background-image:none; border-bottom:1.5px solid #000; font-size:25px; line-height:1.1; padding:0 4px 2px; }
  .close-sign { margin:8px 0 0; font-size:19px; }
  @page { size:A4 portrait; margin:12mm 12mm 14mm; }
  @media print {
    body.standalone { background:#fff; padding:0; }
    .doc-toolbar { display:none !important; }
    .flat { display:block; }
    .leaf { width:100%; min-height:262mm; box-shadow:none; border-radius:0; break-after:page; page-break-after:always; }
    .leaf:last-child { break-after:auto; page-break-after:auto; }
    .leaf-inner { padding:16mm 14mm 18mm; }
    * { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  }
`;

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
      <div class="hand${compact ? " compact" : ""}">${html || " "}</div>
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
          <p class="cover-script" data-name-subtitle>A quiet conversation with myself</p>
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
      <h1>Before 2027</h1>
      <p class="script" data-name-subtitle>${subtitle}</p>
      <div class="banner">The 10 Reflection Questions</div>`;
  }

  if (page.kind === "letter") {
    const mood = mode === "edit"
      ? `<label class="moodline"><strong>Mood:</strong> <input data-field="mood" data-no-flip="true" data-clarity-mask="true" aria-label="Mood" placeholder="how do you feel?" autocomplete="off"></label>`
      : `<span class="moodline"><strong>Mood:</strong> <span class="hand inline">${escapeHtml(state.mood || "") || "&nbsp;"}</span></span>`;
    const dearName = prefs.name ? escapeHtml(prefs.name) : "Me";
    return `
      <div class="dateline"><span><strong>Date:</strong> December 2026</span>${mood}</div>
      <p class="dear" data-name-dear>Dear ${dearName},</p>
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
    <p class="close-sign" data-name-sign>— ${signName}</p>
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

/* ---------- Realistic Paper Page-Turn Sound (Web Audio API) ---------- */

let lastFlipSoundAt = 0;

function ensureAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) audioCtx = new AudioCtx();
  return audioCtx;
}

function unlockAudio() {
  try {
    const ctx = ensureAudioCtx();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  } catch (_) {}
}

function renderPaperTurn(ctx) {
  const now = ctx.currentTime;
  const duration = 0.42;
  const sampleRate = ctx.sampleRate;
  const frameCount = Math.floor(sampleRate * duration);

  // Normalized soft pink-white noise buffer for authentic paper grain
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, maxAbs = 0.001;
  for (let i = 0; i < frameCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    const sample = b0 + b1 + b2 + white * 0.34;
    data[i] = sample;
    const abs = Math.abs(sample);
    if (abs > maxAbs) maxAbs = abs;
  }
  for (let i = 0; i < frameCount; i++) data[i] /= maxAbs;

  // Soft master limiter/gain so audio is clearly audible on laptop/phone speakers
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.75, now);
  master.connect(ctx.destination);

  // Layer 1: Paper lift & airy mid-frequency swoosh
  const swoosh = ctx.createBufferSource();
  swoosh.buffer = buffer;

  const swooshFilter = ctx.createBiquadFilter();
  swooshFilter.type = "bandpass";
  swooshFilter.Q.value = 0.72;
  swooshFilter.frequency.setValueAtTime(950, now);
  swooshFilter.frequency.exponentialRampToValueAtTime(2700, now + 0.14);
  swooshFilter.frequency.exponentialRampToValueAtTime(520, now + duration);

  const swooshGain = ctx.createGain();
  swooshGain.gain.setValueAtTime(0.0001, now);
  swooshGain.gain.linearRampToValueAtTime(0.62, now + 0.06);
  swooshGain.gain.exponentialRampToValueAtTime(0.28, now + 0.18);
  swooshGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  swoosh.connect(swooshFilter);
  swooshFilter.connect(swooshGain);
  swooshGain.connect(master);
  swoosh.start(now);
  swoosh.stop(now + duration + 0.02);

  // Layer 2: Soft low paper settle as the page lands
  const settle = ctx.createBufferSource();
  settle.buffer = buffer;

  const settleFilter = ctx.createBiquadFilter();
  settleFilter.type = "lowpass";
  settleFilter.frequency.setValueAtTime(680, now + 0.16);
  settleFilter.frequency.exponentialRampToValueAtTime(260, now + 0.36);

  const settleGain = ctx.createGain();
  settleGain.gain.setValueAtTime(0.0001, now + 0.16);
  settleGain.gain.linearRampToValueAtTime(0.32, now + 0.21);
  settleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.39);

  settle.connect(settleFilter);
  settleFilter.connect(settleGain);
  settleGain.connect(master);
  settle.start(now + 0.16);
  settle.stop(now + 0.41);
}

function playPageTurnSound() {
  if (!prefs.sound) return;
  const nowMs = Date.now();
  if (nowMs - lastFlipSoundAt < 260) return;
  lastFlipSoundAt = nowMs;
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().then(() => renderPaperTurn(ctx)).catch(() => {});
    } else {
      renderPaperTurn(ctx);
    }
  } catch (_) {}
}

document.addEventListener("pointerdown", unlockAudio, { passive: true, once: true });
document.addEventListener("keydown", unlockAudio, { passive: true, once: true });

/* ---------- Custom Cover Photo (resized & stored locally on device) ---------- */

function applyCoverImage() {
  const boards = bookEl.querySelectorAll(".page-cover[data-page-index='0'] .cover-board");
  boards.forEach((board) => {
    if (prefs.coverImage) {
      board.classList.add("has-cover-img");
      board.style.backgroundImage = `url("${prefs.coverImage}")`;
    } else {
      board.classList.remove("has-cover-img");
      board.style.backgroundImage = "";
    }
  });
  if (coverImgRemove) coverImgRemove.hidden = !prefs.coverImage;
  const pickBtn = bookEl.querySelector('[data-action="pick-cover"]');
  if (pickBtn) pickBtn.textContent = prefs.coverImage ? "Change cover photo" : "Add cover photo";
}

function handleCoverImageFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showToast("Please select a valid image file.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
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
      prefs.coverImage = canvas.toDataURL("image/jpeg", 0.78);
      applyCoverImage();
      saveToDeviceNow();
      showToast("Cover photo saved privately on this device.");
    };
    img.onerror = () => showToast("Could not load that image.");
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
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

function applyPrefs() {
  const root = document.documentElement;
  const lineH = prefs.textSize + 11;
  const focusSize = Math.min(36, prefs.textSize + 3);
  const focusLH = focusSize + 12;

  root.style.setProperty("--answer-font", FONT_MAP[prefs.font] || FONT_MAP.hand);
  root.style.setProperty("--body-font", BODY_FONT_MAP[prefs.font] || BODY_FONT_MAP.hand);
  root.style.setProperty("--answer-ink", prefs.ink);
  root.style.setProperty("--answer-hl", prefs.hl);
  root.style.setProperty("--answer-size", `${prefs.textSize}px`);
  root.style.setProperty("--answer-lh", `${lineH}px`);
  root.style.setProperty("--answer-lh-rule", `${lineH - 1}px`);
  root.style.setProperty("--focus-size", `${focusSize}px`);
  root.style.setProperty("--focus-lh", `${focusLH}px`);
  root.style.setProperty("--focus-lh-rule", `${focusLH - 1}px`);
  root.style.setProperty("--book-scale", String(prefs.immersive ? computeImmersiveScale() : prefs.zoom));

  document.body.classList.toggle("is-wide", prefs.wide && !prefs.immersive);
  document.body.classList.toggle("is-immersive", prefs.immersive);
  document.body.classList.toggle("theme-evening", prefs.theme === "evening");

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

  fullscreenBtn.classList.toggle("is-active", prefs.immersive);
  fullscreenBtn.setAttribute("aria-pressed", String(prefs.immersive));
  fullscreenBtn.textContent = prefs.immersive ? "✕ Exit" : "⛶ Full";

  if (soundToggleBtn) {
    soundToggleBtn.classList.toggle("is-active", prefs.sound);
    soundToggleBtn.setAttribute("aria-pressed", String(prefs.sound));
    soundToggleBtn.textContent = prefs.sound ? "🔊 On" : "🔇 Off";
  }

  fontChips.querySelectorAll("[data-font]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.font === prefs.font);
  });
  inkSwatches.querySelectorAll("[data-ink]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.ink === prefs.ink);
  });
  hlSwatches.querySelectorAll("[data-hl]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.hl === prefs.hl);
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
  const isPortrait = pageFlip ? pageFlip.getOrientation() === "portrait" : mobileQuery.matches;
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
    nameModal.hidden = false;
    setTimeout(() => nameInput.focus(), 40);
    return;
  }
  flipNext();
}

function finishNamePrompt(saveName) {
  if (saveName) {
    prefs.name = nameInput.value.trim().slice(0, 40);
    applyName();
  }
  hasAskedName = true;
  saveToDeviceNow();
  nameModal.hidden = true;
  if (currentPage === 0) flipNext();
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
  const isPortrait = pageFlip ? pageFlip.getOrientation() === "portrait" : mobileQuery.matches;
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
  const isPortrait = pageFlip ? pageFlip.getOrientation() === "portrait" : mobileQuery.matches;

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

function applyHighlightColor(color) {
  if (!savedSelectionRange || !savedSelectionEditor) { hideHighlightMenu(); return; }
  const editor = savedSelectionEditor;
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(savedSelectionRange);

  if (color === "clear") {
    const fragment = savedSelectionRange.extractContents();
    const cleaned = fragment.cloneNode(true);
    cleaned.querySelectorAll("mark.hl-mark").forEach((m) => {
      const parent = m.parentNode;
      while (m.firstChild) parent.insertBefore(m.firstChild, m);
      parent.removeChild(m);
    });
    savedSelectionRange.insertNode(cleaned);
    const ancestor = savedSelectionRange.commonAncestorContainer;
    const ancestorMark = (ancestor.nodeType === 1 ? ancestor : ancestor.parentElement)?.closest("mark.hl-mark");
    if (ancestorMark && editor.contains(ancestorMark)) {
      const p = ancestorMark.parentNode;
      while (ancestorMark.firstChild) p.insertBefore(ancestorMark.firstChild, ancestorMark);
      p.removeChild(ancestorMark);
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

  bookEl.addEventListener("click", (event) => {
    const actionBtn = event.target.closest("[data-action]");
    if (actionBtn) {
      event.stopPropagation();
      if (actionBtn.dataset.action === "open") requestOpenDiary();
      if (actionBtn.dataset.action === "pick-cover") coverImgInput.click();
      if (actionBtn.dataset.action === "print") openPrintPreview();
      if (actionBtn.dataset.action === "download-html") downloadHtmlDiary();
      if (actionBtn.dataset.action === "remind-ics") downloadCalendarReminder();
      if (actionBtn.dataset.action === "share") shareDiary();
      return;
    }
    const expandBtn = event.target.closest("[data-expand]");
    if (expandBtn) {
      event.stopPropagation();
      openFocusEditor(expandBtn.dataset.expand);
      return;
    }
    if (isControl(event.target)) {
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
      pageFlip.on("changeState", (event) => {
        if (event.data === "flipping") playPageTurnSound();
      });
      pageFlip.on("flip", (event) => {
        currentPage = event.data;
        playPageTurnSound();
        hideHighlightMenu();
        updateChrome();
        scheduleSave();
      });
      pageFlip.on("changeOrientation", () => {
        updateChrome();
      });
      if (currentPage > 0 && typeof pageFlip.turnToPage === "function") {
        try { pageFlip.turnToPage(currentPage); } catch (_) {}
      }
      usingFallback = false;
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

function flipNext() {
  closePopovers();
  playPageTurnSound();
  if (pageFlip) {
    pageFlip.flipNext();
  } else {
    const step = (currentPage === 0 || mobileQuery.matches) ? 1 : 2;
    currentPage = Math.min(bookPages.length - 1, currentPage + step);
    renderFallbackView();
    updateChrome();
  }
}

function flipPrev() {
  closePopovers();
  playPageTurnSound();
  if (pageFlip) {
    pageFlip.flipPrev();
  } else {
    const step = (currentPage === 1 || mobileQuery.matches) ? 1 : 2;
    currentPage = Math.max(0, currentPage - step);
    renderFallbackView();
    updateChrome();
  }
}

function goToPage(index) {
  closePopovers();
  const clamped = Math.max(0, Math.min(bookPages.length - 1, index));
  if (pageFlip) {
    pageFlip.flip(clamped);
  } else {
    currentPage = clamped;
    renderFallbackView();
    updateChrome();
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
  focusModal.hidden = false;
  setTimeout(() => focusTextarea.focus(), 40);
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
  focusModal.hidden = true;
  activeFocusField = null;
}

/* ---------- Print & Download ---------- */

function buildCoverFlatHtml() {
  const bgStyle = prefs.coverImage
    ? ` style="background-image:url('${prefs.coverImage.replace(/"/g, "&quot;")}')"`
    : "";
  const sub = prefs.name
    ? `A quiet conversation with ${escapeHtml(prefs.name)}`
    : "A quiet conversation with myself";
  return `
    <article class="leaf kind-cover">
      <div class="cover-board${prefs.coverImage ? " has-cover-img" : ""}"${bgStyle}>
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

function buildFlat() {
  const coverHtml = includeCoverInPrint ? buildCoverFlatHtml() : "";
  flat.innerHTML = coverHtml + printPages.map((page) => flatLeafHtml(page)).join("");
}

function openPrintPreview() {
  closePopovers();
  printIncludeCover.checked = includeCoverInPrint;
  buildFlat();
  printPreviewScroll.innerHTML = flat.innerHTML;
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
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || ""));
      if (!data || typeof data !== "object" || (!data.state && !data.prefs)) {
        showToast("That file doesn't look like a Before 2027 backup.");
        return;
      }
      if (data.state && typeof data.state === "object") {
        for (const key of fields) {
          state[key] = typeof data.state[key] === "string" ? data.state[key] : "";
        }
      }
      if (data.stateHtml && typeof data.stateHtml === "object") {
        for (const key of fields) {
          stateHtml[key] = typeof data.stateHtml[key] === "string" ? sanitizeAnswerHtml(data.stateHtml[key]) : "";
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
        if (data.prefs.theme === "evening" || data.prefs.theme === "day") prefs.theme = data.prefs.theme;
        if (typeof data.prefs.coverImage === "string" && (data.prefs.coverImage === "" || data.prefs.coverImage.startsWith("data:image/"))) {
          prefs.coverImage = data.prefs.coverImage;
        }
      }
      hasAskedName = true;
      bookEl.querySelectorAll("[data-field]").forEach(hydrateEditor);
      applyName();
      applyPrefs();
      applyCoverImage();
      updateProgress();
      saveToDeviceNow();
      if (typeof data.lastPage === "number" && data.lastPage >= 0 && data.lastPage < bookPages.length) {
        goToPage(data.lastPage);
      }
      showToast("Backup restored to this device.");
    } catch (_) {
      showToast("Could not read that backup file.");
    }
  };
  reader.readAsText(file);
}

function downloadCalendarReminder() {
  closePopovers();
  const owner = prefs.name.trim() ? ` (${prefs.name.trim()})` : "";
  const url = "https://before2027.netlify.app/";
  const uid = `before2027-${Date.now()}@someshbhardwaj.dev`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Before 2027//Reflection Diary//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    "DTSTAMP:20261222T060000Z",
    "DTSTART:20271222T090000",
    "DTEND:20271222T100000",
    `SUMMARY:Open your Before 2027 Diary${owner}`,
    `DESCRIPTION:One year ago you sat down for a quiet conversation with yourself. Revisit your reflections and promises at ${url}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Time to revisit your Before 2027 Diary",
    "TRIGGER:-PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  triggerDownload(ics, "Before-2027-Reminder.ics", "text/calendar;charset=utf-8");
  showToast("Saved Dec 2027 calendar reminder (.ics).");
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
  } catch (_) {
    return;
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
      const response = await fetch("styles.css", { cache: "no-store" });
      if (response.ok) {
        const text = await response.text();
        if (text.trim().length > 200) return text;
      }
    } catch (_) {
      // Fallback below
    }
  }
  try {
    const rules = [];
    for (const sheet of Array.from(document.styleSheets)) {
      if (sheet.ownerNode && sheet.ownerNode.id === "main-stylesheet") {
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

async function downloadHtmlDiary() {
  closePopovers();
  buildFlat();
  const css = await resolveCssForExport();
  const lineH = prefs.textSize + 11;
  const prefVars = `:root { --answer-font: ${FONT_MAP[prefs.font] || FONT_MAP.hand}; --body-font: ${BODY_FONT_MAP[prefs.font] || BODY_FONT_MAP.hand}; --answer-ink: ${prefs.ink}; --answer-hl: ${prefs.hl}; --answer-size: ${prefs.textSize}px; --answer-lh: ${lineH}px; --answer-lh-rule: ${lineH - 1}px; }`;
  const ownerTitle = prefs.name ? `Before 2027 — ${escapeHtml(prefs.name)}` : "Before 2027 — My Private Copy";
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${ownerTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&family=Great+Vibes&display=swap" rel="stylesheet">
  <style>${css}\n${prefVars}</style>
</head>
<body class="standalone">
  <div class="doc-toolbar no-print">
    <p>Your private copy of Before 2027${prefs.name ? ` (${escapeHtml(prefs.name)})` : ""}. Nothing was stored online.</p>
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <main class="flat">${flat.innerHTML}</main>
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

function clearAllAnswers() {
  clearTimeout(saveTimer);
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
  if (clearModal) clearModal.hidden = true;
  if (saveBadge) saveBadge.textContent = "Blank diary";
  goToPage(0);
  updateChrome();
  showToast("Cleared everything — your diary is blank.");
}

function openClearModal() {
  closePopovers();
  if (totalFilledCount() === 0 && !prefs.name.trim() && !prefs.coverImage) {
    showToast("Your diary is already blank.");
    return;
  }
  clearModal.hidden = false;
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
  prefs.name = styleNameInput.value.slice(0, 40);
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
    saveToDeviceNow();
    showToast("Removed custom cover photo.");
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
  if (prefs.immersive) syncImmersiveScale();
});

nameGo.addEventListener("click", () => finishNamePrompt(true));
nameSkip.addEventListener("click", () => finishNamePrompt(false));
nameBackdrop.addEventListener("click", () => finishNamePrompt(false));
nameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { event.preventDefault(); finishNamePrompt(true); }
  if (event.key === "Escape") { event.preventDefault(); finishNamePrompt(false); }
});

printBtn.addEventListener("click", openPrintPreview);
printCancel.addEventListener("click", () => { printModal.hidden = true; });
printBackdrop.addEventListener("click", () => { printModal.hidden = true; });
printIncludeCover.addEventListener("change", () => {
  includeCoverInPrint = printIncludeCover.checked;
  buildFlat();
  printPreviewScroll.innerHTML = flat.innerHTML;
});
printConfirm.addEventListener("click", () => {
  printModal.hidden = true;
  buildFlat();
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
  if (totalFilledCount() === 0) {
    showToast("There are no answers to clear yet.");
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
clearModalCancel.addEventListener("click", () => { clearModal.hidden = true; });
clearBackdrop.addEventListener("click", () => { clearModal.hidden = true; });
clearModalConfirm.addEventListener("click", clearAllAnswers);

function openPolicyModal(tab) {
  const showTerms = tab === "terms";
  policyTitle.textContent = showTerms ? "Terms of Use" : "Privacy Policy";
  policyBodyPrivacy.hidden = showTerms;
  policyBodyTerms.hidden = !showTerms;
  policyModal.querySelectorAll("[data-policy-tab]").forEach((btn) => {
    const active = btn.dataset.policyTab === (showTerms ? "terms" : "privacy");
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  policyModal.hidden = false;
}

document.querySelectorAll("[data-policy]").forEach((btn) => {
  btn.addEventListener("click", () => openPolicyModal(btn.dataset.policy));
});
policyModal.querySelectorAll("[data-policy-tab]").forEach((btn) => {
  btn.addEventListener("click", () => openPolicyModal(btn.dataset.policyTab));
});
policyClose.addEventListener("click", () => { policyModal.hidden = true; });
policyBackdrop.addEventListener("click", () => { policyModal.hidden = true; });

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
  if (event.key === "Escape") {
    if (!printModal.hidden) { printModal.hidden = true; return; }
    if (!policyModal.hidden) { policyModal.hidden = true; return; }
    if (!hlMenu.hidden) { hideHighlightMenu(); return; }
    if (!clearModal.hidden) { clearModal.hidden = true; return; }
    if (!nameModal.hidden) { finishNamePrompt(false); return; }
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

window.addEventListener("beforeprint", buildFlat);
window.addEventListener("pagehide", () => { if (saveTimer) saveToDeviceNow(); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && saveTimer) saveToDeviceNow();
});

mobileQuery.addEventListener("change", () => {
  if (usingFallback) renderFallbackView();
  updateChrome();
});

loadFromDevice();
initBook();
applyPrefs();
applyName();
applyCoverImage();
if (restoredFromStorage) {
  showToast("Restored your saved diary from this device.");
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

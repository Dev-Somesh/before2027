/* Before 2027 — Static content, constants & inline illustrations */

const questions = [
  {
    n: 1,
    title: "What did you tolerate this year that you promised yourself you wouldn't?",
    body: [
      "Someone's behaviour? A one-sided friendship? A job that made you miserable?",
      "Be honest about what drained you, including any social media feed that left you feeling worse. Daily scrolling trains your mind, so fill it with people who add to your life."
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
      "Keep closer the ones who leave you feeling more like yourself, and loosen your grip on the rest."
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

/* Font stacks for diary answers (paired with readable body fonts below) */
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
  :root { --ink:#000; --ink-body:#171717; --ink-soft:#595248; --gold:#796631; --paper:#fff; --paper-header:#faf6ee; --banner:#f6f2eb; --coral:#e88782; --line:rgba(0,0,0,.26); --serif:"DM Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; --display:"Cormorant Garamond","Palatino Linotype",Palatino,Georgia,serif; --script:"Great Vibes","Segoe Script","Brush Script MT",cursive; --hand:"Caveat","Segoe Script",cursive; --body-font:var(--serif); --answer-font:var(--hand); --answer-ink:#171717; --answer-hl:transparent; --answer-size:23px; --answer-lh:34px; --answer-lh-rule:33px; }
  * { box-sizing:border-box; }
  body.standalone { margin:0; background:#efe7dc; color:var(--ink); font-family:var(--body-font); padding:28px 16px 64px; }
  .doc-toolbar { width:min(740px,100%); margin:0 auto 18px; display:flex; justify-content:space-between; gap:12px; align-items:center; flex-wrap:wrap; }
  .doc-toolbar p { margin:0; color:var(--ink-soft); font-size:14px; }
  .doc-toolbar button { border:none; background:var(--gold); color:#fff; border-radius:999px; padding:8px 18px; font-size:14px; cursor:pointer; }
  .flat { display:flex; flex-direction:column; gap:28px; align-items:center; }
  .leaf { position:relative; width:min(740px,100%); min-height:980px; background:#fff; box-shadow:0 16px 40px rgba(80,64,36,.14); border-radius:3px; display:flex; flex-direction:column; }
  .leaf-inner { position:relative; z-index:1; flex:1; padding:48px 52px 56px; display:flex; flex-direction:column; }
  .kind-title .leaf-inner,.kind-close .leaf-inner { align-items:center; justify-content:center; text-align:center; min-height:960px; }
  .kind-cover { padding:0; overflow:hidden; }
  .cover-board { position:relative; width:100%; flex:1; min-height:980px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:38px 38px 38px 54px; background-color:var(--paper-header); background-image:radial-gradient(ellipse at 12% 16%,rgba(235,179,154,.55),transparent 48%),radial-gradient(ellipse at 88% 82%,rgba(240,223,203,.72),transparent 52%),repeating-linear-gradient(0deg,rgba(121,102,49,.028) 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,rgba(121,102,49,.022) 0 1px,transparent 1px 4px); }
  .cover-board.has-cover-img { background-size:cover !important; background-position:center !important; background-repeat:no-repeat !important; }
  .cover-spine-band { position:absolute; top:0; bottom:0; left:0; width:24px; background:linear-gradient(90deg,#e0ccb2 0%,#ecdcc8 60%,#d8c2a5 100%); border-right:1px solid rgba(121,102,49,.24); }
  .cover-ribbon-mark { position:absolute; top:-1px; right:44px; width:14px; height:42px; background:linear-gradient(90deg,#d7726d,var(--coral) 55%,#cf6a65); clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%); box-shadow:0 3px 6px rgba(120,60,50,.2); }
  .cover-frame { position:relative; width:100%; flex:1; border:1px solid rgba(121,102,49,.42); display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:32px 28px; background:rgba(255,255,255,.32); }
  .cover-board.has-cover-img .cover-frame { background:rgba(255,252,246,.72); border-color:rgba(121,102,49,.55); }
  .cover-frame::before { content:""; position:absolute; inset:8px; border:1px solid rgba(121,102,49,.18); pointer-events:none; }
  .corner { position:absolute; width:16px; height:16px; border-color:var(--gold); border-style:solid; border-width:0; opacity:.75; }
  .corner.tl { top:14px; left:14px; border-top-width:1.5px; border-left-width:1.5px; }
  .corner.tr { top:14px; right:14px; border-top-width:1.5px; border-right-width:1.5px; }
  .corner.bl { bottom:14px; left:14px; border-bottom-width:1.5px; border-left-width:1.5px; }
  .corner.br { bottom:14px; right:14px; border-bottom-width:1.5px; border-right-width:1.5px; }
  .cover-kicker { letter-spacing:.24em; text-transform:uppercase; font-family:var(--body-font); font-size:12px; font-weight:500; color:var(--gold); }
  .cover-title { margin:12px 0 0; font-family:var(--display); font-weight:600; font-size:76px; line-height:.88; letter-spacing:-.02em; color:var(--gold); }
  .cover-script { margin:14px 0 0; font-family:var(--script); font-size:36px; color:var(--gold); }
  .cover-rule { width:68px; height:1px; margin:22px 0 18px; background:rgba(121,102,49,.45); }
  .folio { position:static; flex:none; font-family:var(--display); font-size:13.5px; color:var(--ink-soft); letter-spacing:.04em; padding:10px 44px 18px; text-align:right; border-top:none; background:transparent; }
  .wash { position:absolute; inset:0 0 auto 0; height:220px; overflow:hidden; pointer-events:none; background:linear-gradient(180deg,#faf6ee,transparent); }
  .blob { position:absolute; border-radius:50%; filter:blur(22px); opacity:.78; }
  .blob.a { width:230px; height:145px; left:-56px; top:-36px; background:#ebb39a; }
  .blob.b { width:170px; height:110px; left:48px; top:-18px; background:#f3cbb6; }
  .blob.c { width:230px; height:150px; right:-50px; top:-28px; background:#f0dfcb; }
  .blob.d { width:140px; height:90px; right:20px; top:34px; background:#ead2b8; }
  .hourglass { width:62px; height:92px; display:block; margin:0 auto 8px; position:relative; z-index:1; }
  .hourglass.small { width:42px; height:64px; }
  .eyebrow { margin:0 0 6px; letter-spacing:.22em; text-transform:uppercase; font-size:11.5px; color:var(--gold); position:relative; z-index:1; }
  h1, .kind-title h2, .kind-title .title-heading { margin:0; font-family:var(--display); font-weight:600; font-size:72px; line-height:.9; color:var(--gold); position:relative; z-index:1; }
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
  .hand { font-family:var(--answer-font); color:var(--answer-ink); font-size:var(--answer-size); line-height:var(--answer-lh); white-space:pre-wrap; overflow-wrap:anywhere; min-height:272px; padding:0 4px; background-color:var(--answer-hl); background-image:repeating-linear-gradient(to bottom,transparent 0,transparent var(--answer-lh-rule),var(--line) var(--answer-lh-rule),var(--line) var(--answer-lh)); }
  .hand.compact { min-height:120px; }
  .hand.inline { display:inline-block; min-height:0; min-width:140px; background-image:none; border-bottom:1.5px solid #000; font-size:25px; line-height:1.1; padding:0 4px 2px; }
  mark.hl-mark { color:inherit; border-radius:3px; padding:0 2px; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  .close-sign { margin:8px 0 0; font-size:19px; }
  @page { size:A4 portrait; margin:12mm 12mm 14mm; }
  @media print {
    body.standalone { background:#fff; padding:0; }
    .doc-toolbar { display:none !important; }
    .flat { display:block; }
    .leaf { width:100%; min-height:240mm; box-shadow:none; border-radius:0; break-after:page; page-break-after:always; }
    .leaf:last-child { break-after:auto; page-break-after:auto; }
    .leaf-inner { padding:16mm 14mm 18mm; }
    .kind-title .leaf-inner, .kind-close .leaf-inner { min-height:230mm; }
    .cover-board { min-height:240mm; }
    .folio { padding:8mm 14mm 10mm; }
    * { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  }
`;


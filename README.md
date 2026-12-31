# Before 2027

**A quiet, private, 3D book-style year-end reflection diary** — live at **[before2027.netlify.app](https://before2027.netlify.app/)**.

![Before 2027 Preview](assets/images/og-image.jpg)

Matched to the bright daylight palette of the **Before 2027** design (`#796631` antique olive-gold, `#F6F2EB` warm linen pills, `#FFFFFF` pages, `#EBB39A` peach and `#F0DFCB` sand watercolor washes), with an optional candlelit **Evening** reading theme.

## Features

### Book Experience
- **Realistic 3D page flipping:** Powered by [StPageFlip](https://github.com/Nodlik/StPageFlip) bundled locally at `vendor/page-flip.browser.js` (zero CDN dependency, with a CSS fallback). Includes rigid linen front/back covers, 7 inner two-page spreads (14 printable pages), corner-drag turning, mobile swipe navigation, keyboard arrows, and a **Contents** jump popover with answered-progress dots.
- **Vintage brass hourglass & page-turn sound:** Hand-crafted inline SVG Victorian hourglass (unique gradient IDs per instance) and a synthesized 2-layer Web Audio paper-rustle sound on page turns (**🔊 On / 🔇 Off** toggle inside **Style**).
- **Immersive Full-Screen & Tablet Fit:** Toggle **Fit / Large** or **⛶ Full** to hide surrounding chrome, scale the book cleanly to fill the viewport, and navigate with a compact floating pill toolbar.

### Writing & Customization
- **Unlimited writing space:** Plain-text-safe `contenteditable` ruled editors grow naturally inside scrollable pages (no cramped inner scrollbars, plain-text paste), paired with an **Expand ⤢** distraction-free **Focus Writing Sheet** showing live word & character counts.
- **Inline text highlighting:** Select any phrase inside an answer (**right-click** on desktop, **long-press selection** on mobile/tablet) to highlight it in **Butter**, **Peach**, **Sage**, or **Sky** — preserved across reloads, Print/PDF, and HTML exports.
- **Voice-to-text dictation:** Click **🎙 Speak** inside **Expand ⤢** Focus Writing Mode (uses your browser’s Web Speech API where supported; depending on your browser and device, audio may be processed on browser-vendor servers).
- **Full-diary Style controls:** Switch **Font** (*Hand*, *Serif*, *Clean*, *Type* — updates both prompts/body and answers), **Ink color** (6 shades), **Answer highlight tint**, **Text size** (`A−` / `A+`), **Book zoom** (`−` / `+`), and **☀ Day / ☾ Evening** theme.
- **Optional personalization:** First-time optional name prompt personalizes the cover, title page, letter, closing sign-off, and export filenames; add or remove a **custom cover photo** (resized locally on canvas) anytime from the cover or **Style**.

### Privacy, Storage & Exports
- **Private on-device autosave:** Answers, inline `<mark>` highlights, mood, commitments, name, cover photo, style preferences, theme, sound toggle, and last open page auto-save strictly in your browser’s `localStorage` on your device — never stored in a backend database. Because zero-backend `localStorage` is stored unencrypted inside your browser profile, rely on your device lock or profile privacy on shared devices.
- **Start Blank anytime:** Click **Clear** in the toolbar (with confirmation modal) or clear browser site data to erase everything locally.
- **Masked analytics & Policies:** Anonymous visit analytics via Microsoft Clarity (bootstrapped from `js/clarity.js`) run with `data-clarity-mask="true"` across all writing areas, inputs, name fields, printable output, print preview, toasts, and cover photo. Includes an in-page **Privacy Policy** & **Terms of Use** modal in the footer.
- **Print Preview & Exports:**
  - **Print / Save as PDF** modal with live scrollable preview and optional **Include cover page** toggle (A4 print layout, unclipped long answers, single-line Mood underline, crisp daylight output even in Evening mode).
  - **Printable Diary (.html)** — self-contained export merging all modular CSS files (with `file://` fallback) and your chosen styles/highlights.
  - **Plain Text (.txt)** — clean text backup for any device.
  - **Export / Import Backup (`.json`)** — move your complete diary (including highlights, cover photo, and settings) between devices.
  - **Dec 2027 Reminder (`.ics`)** — adds a 1-year calendar reminder (Apple, Google, Outlook).
  - **Share diary** — native share sheet on supported devices with clipboard copy fallback.

### Offline PWA & SEO
- Installable to phone/tablet home screens via `manifest.json`, `assets/images/icon.svg`, `assets/images/icon-192.png`, `assets/images/icon-512.png`, and `assets/images/apple-touch-icon.png`.
- `sw.js` uses **network-first** for HTML/CSS/JS/manifest (so online updates apply immediately) and **cache-first** with background refresh for images, fonts, and vendor assets.
- Configured with `robots.txt`, `sitemap.xml`, canonical & Open Graph (`summary_large_image`) tags, and Google Search Console verification (`google7423e146e271a383.html`).

## Run Locally

```powershell
python -m http.server 8091 --directory .
```

Then open <http://127.0.0.1:8091>.

## Deploy Online (Zero Build)

No build step is needed — deploy the root directory keeping `assets/`, `css/`, `js/`, and `vendor/` intact.

- **Netlify:** Preconfigured via `netlify.toml` (`publish = "_site"`, building a runtime-only `_site/` folder so non-runtime files like `README.md`, `LICENSE`, `netlify.toml`, and `.gitattributes` are excluded from publish), with safe `force = false` fallback and security/MIME/cache headers.
- **GitHub Pages:** Push to a repository → **Settings → Pages** → set **Branch** to `main` and folder to `/ (root)`.
- **Vercel:** Import the repo with Framework Preset **Other**, no build command, and output directory `.`.

## Project Structure

```text
before2027/
├── index.html                    # Main entry point, metadata, Clarity & modals
├── manifest.json                 # PWA install manifest
├── sw.js                         # Offline-first service worker (v7)
├── netlify.toml                  # Netlify hosting config & security headers
├── .gitattributes                # LF line-ending normalization rules
├── robots.txt                    # SEO crawler rules
├── sitemap.xml                   # SEO sitemap (before2027.netlify.app)
├── google7423e146e271a383.html   # Google Search Console verification
├── LICENSE                       # MIT License
├── README.md
├── assets/
│   └── images/
│       ├── icon.svg              # Scalable favicon / app icon
│       ├── icon-192.png          # PWA home-screen icon (192x192)
│       ├── icon-512.png          # PWA home-screen icon (512x512)
│       ├── apple-touch-icon.png  # iOS home-screen icon (180x180)
│       ├── icon-512.jpg          # Source artwork (1024x1024)
│       └── og-image.jpg          # Social preview card (1200×630)
├── css/
│   ├── theme.css                 # Palette tokens, base styles & Evening theme
│   ├── book.css                  # StPageFlip layout, covers, leaves & ruled paper
│   ├── controls.css              # Toolbar, popovers, modals, highlighter & footer
│   └── print.css                 # Fallback, standalone flat view, responsive & A4 print
├── js/
│   ├── clarity.js                # Externalized Microsoft Clarity bootstrap
│   ├── content.js                # Questions, letter, promises, constants & hourglass SVG
│   ├── audio.js                  # Synthesized Web Audio paper page-turn sound
│   ├── storage.js                # Sanitization helpers & localStorage autosave
│   ├── export.js                 # Print preview, HTML/TXT/JSON, .ics reminder & share
│   └── app.js                    # Book controller, highlighter, Focus Mode & events
└── vendor/
    └── page-flip.browser.js      # Bundled StPageFlip 3D page-turn library
```

## Author

Built by **Somesh Bhardwaj**

- **Portfolio:** [someshbhardwaj.dev](https://someshbhardwaj.dev/)
- **GitHub:** [github.com/Dev-Somesh](https://github.com/Dev-Somesh)
- **LinkedIn:** [linkedin.com/in/ersomeshbhardwaj](https://www.linkedin.com/in/ersomeshbhardwaj/)
- **Contact:** [hello@someshbhardwaj.dev](mailto:hello@someshbhardwaj.dev)

## License

Released under the [MIT License](LICENSE).

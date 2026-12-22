# Before 2027

A quiet, private, 3D book-style year-end reflection diary matched to the bright daylight palette of the **Before 2027** Canva design (`#796631` antique olive-gold, `#F6F2EB` warm linen pills, `#FFFFFF` pages, `#EBB39A` peach and `#F0DFCB` sand watercolor washes).

- **Private on-device autosave:** Everything you write (plus your optional name, cover photo, style settings, and last open page) auto-saves strictly in your browser's `localStorage` on your device — never stored in any backend database. Anonymous usage analytics via Microsoft Clarity run with `data-clarity-mask="true"` on all writing, name, and cover areas so private diary text stays masked. Reloading restores your draft automatically; click **Clear** (or clear browser site data) anytime to wipe it completely blank.
- **Realistic 3D book flipping:** Powered by [StPageFlip](https://github.com/Nodlik/StPageFlip) (bundled locally at `vendor/page-flip.browser.js`, with a clean CSS fallback), featuring rigid linen front/back covers, soft curved inner pages, dynamic spine shadows, drag-from-corner turning, and swipe support on mobile.
- **Offline-ready PWA & Social Preview:** Installable to phone/tablet home screens via `manifest.json` + `sw.js` (caches app shell and fonts for offline journaling), plus `og-image.jpg` (`summary_large_image`) and `icon-512.jpg` / `icon.svg`.
- **Warm Evening theme & Voice dictation:** Switch between **☀ Day** and **☾ Evening** candlelit dark-paper mode inside **Style**, and use the **🎙 Speak** button inside **Expand ⤢** Focus Writing Mode (Web Speech API) to dictate reflections hands-free.
- **Backup, Print Preview, Reminder & Share:** Export/import full `.json` backups (preserving answers, `<mark>` highlights, name, cover photo, and styles), preview pages with an optional cover page before printing/saving to PDF, download a **Dec 2027 Reminder (`.ics`)** calendar event, or share via the native share sheet.
- **Optional name & custom cover photo:** Gently asks once when opening the diary if you'd like to write your name inside (or skip), and lets you add a custom cover photo (resized locally in your browser so it stays inside device storage) — both editable or removable anytime under **Style**.
- **Antique hourglass & page-turn sound:** Features a hand-crafted brass-and-glass hourglass SVG illustration and a gentle Web Audio paper-rustle sound when flipping pages (toggle **Sound On / Off** inside **Style**).
- **Inline text highlighting:** Select any words inside an answer (right-click on desktop, long-press selection on mobile/tablet) to highlight them in Butter, Peach, Sage, or Sky pastel — preserved across reloads, Print/PDF, and HTML downloads.
- **Writing & tablet view controls (**Style**):** Switch fonts (*Hand*, *Serif*, *Clean*, *Typewriter*), ink colors (6 curated shades), highlighter tints (none, butter, peach, sage, sky), text size (`A−` / `A+`), book zoom (`−` / `+`), **Fit / Large** tablet screen fit, and **⛶ Full** fullscreen mode. Your chosen style carries into Print/PDF and downloaded HTML copies.
- **Unlimited writing space:** Every answer textarea auto-grows along continuous ruled paper as you type inside the scrollable page, plus an **Expand ⤢** button opens a full-screen distraction-free **Focus Writing Sheet** with a live word & character counter.
- **Print & Download:** Print or save directly to PDF (A4, long answers expand with zero clipping), or download a self-contained **Printable Diary (.html)** or **Plain Text (.txt)** copy to keep on your device. Works even when opened directly from disk (`file://`).

## Run locally

```powershell
python -m http.server 8091 --directory .
```

Then open <http://127.0.0.1:8091>.

## Deploy online (free static hosting)

There is no build step — just deploy the root directory (`index.html`, `styles.css`, `app.js`).

- **GitHub Pages:** Push this folder to a repository, go to **Settings → Pages**, choose your branch and `/` (root), and save.
- **Netlify:** Drag and drop the folder at [app.netlify.com/drop](https://app.netlify.com/drop), or connect your repo with no build command and publish directory `.`.
- **Vercel:** Import the repo with Framework Preset **Other**, no build command, and output directory `.`.

## Files

- `index.html` — Page structure, toolbar, popovers, Focus Writing modal, metadata, and StPageFlip CDN script.
- `styles.css` — Canva-matched daylight palette, linen hardcover, StPageFlip styling, Focus Writing modal, responsive layout, and A4 print stylesheet.
- `app.js` — Reflection prompts, StPageFlip integration + offline fallback, auto-growing textareas, Focus Writing sync, contents menu, print builder, and HTML/TXT exporters.
- `netlify.toml` — Zero-build Netlify publish settings, headers, and fallback routing.
- `LICENSE` — Open-source MIT License.

## License

Released under the [MIT License](LICENSE).

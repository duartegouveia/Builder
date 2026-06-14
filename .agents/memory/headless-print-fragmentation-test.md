---
name: Headless print fragmentation test
description: How to verify CSS print page-breaks (paper-form pagination) against a real browser in node --test.
---

# Verifying real-browser print fragmentation in node --test

The paper-form pagination math (`assignPaperFormPages` in `client/src/ui/row-operations.js`)
is cross-checked two ways: a pure simulator (`tests/paper-form-pagination.test.js`) and a
real headless Chromium render (`tests/paper-form-print-browser.test.js`).

**Why a real browser at all:** jsdom does no layout, and screen layout never fragments a
padded block across "physical sheets" — the top-padding-only-on-first-sheet /
bottom-padding-only-on-last-sheet behaviour is a *print* (paged-media) quirk. The only way to
observe it is to actually print to PDF and read back which page each block landed on.

**The working recipe:**
- Install `chromium` as a Nix system dep (lands in `replit.nix` as `pkgs.chromium`, so it
  survives merge/CI) + `puppeteer-core` and `pdfjs-dist` as npm devDeps.
- Resolve the browser at test time via `which chromium` / `PUPPETEER_EXECUTABLE_PATH`; if it
  (or either npm dep) is missing, **auto-skip** the whole file (top-level `await import` in a
  try/catch sets a `skipReason`, every test passes `{ skip }`). This keeps a browserless
  `npm test` green — the check is optional/local-or-CI-with-browser.
- Launch flags that work in this sandbox: `--no-sandbox --disable-setuid-sandbox --disable-gpu
  --disable-dev-shm-usage`, `headless:'new'`.
- `page.emulateMediaType('print')` then `page.pdf({ preferCSSPageSize:true, printBackground:true })`
  so the CSS `@page { size:A4; margin:0 }` drives sheet size.
- Map blocks → physical sheets by embedding unique marker text tokens in each block and reading
  per-page text with `pdfjs-dist/legacy/build/pdf.mjs` `getDocument(...).getPage(i).getTextContent()`.
  The PDF page index IS the physical sheet index.

**Keep it pinned, don't duplicate the CSS:** extract the print `<style>` block straight from the
source with a regex (`/<style>\s*(@page \{ size: A4[\s\S]*?)<\/style>/`) and reuse it verbatim,
plus pull the `padding`/`sheetHeight` constants from source — so the test fails the moment the
printed CSS drifts. NB the source file has *two* `<style>` blocks; anchor on `@page { size: A4`.

**Block heights are in mm:** `assignPaperFormPages` is scale-invariant, so feeding mm gives the
same page assignment production gets from px measurements, while the rendered CSS uses the same mm.
Set explicit `height:Nmm` on blocks (override the class margins inline) for deterministic layout.
Overflow blocks must be `.paper-form-section` (page-break-inside:auto, can split); ordinary fields
are `.paper-form-field` (avoid, must not straddle).

**Discriminating cases:** the strong test compares Chromium's actual placement against BOTH the
full sheet-model `assignPaperFormPages(h, budget, sheet, pad)` and the crude 2-arg fallback —
e.g. a 600mm overflow ends ~21mm into its 3rd A4 sheet; a 240mm field continues on that same
partial sheet (3 PDF pages) but a 265mm field is pushed to a fresh 4th sheet. Chromium agreeing
with the sheet-model and *not* the crude `total % budget` proves the engine really drops the top
padding on continuation sheets.

**Hygiene:** reuse one browser via `before`/`after`, close pages, and `await doc.destroy()` each
pdfjs document or the node test process can hang.

# Arabic in PDFs: finding and plan

Date: 29 Nov 2026. Ruling (LEDGER 24u): PDFs stay English until Arabic
shaping and embedding is proven. This note says what was tested.

## Finding

There are two PDF paths in the repository. They differ completely.

### 1. The web writer (`apps/web/src/pdf`, incl. `letterhead.ts`): no

`letterhead.ts` only holds getters (name, tagline, address, foot) read
from the tenant config. The work is done by the hand-written writer in
`apps/web/src/pdf/engine`:

- `writer.ts` writes the file itself and declares two base-14 fonts,
  `Helvetica` and `Helvetica-Bold`, as `Type1` with `WinAnsiEncoding`.
  No font is embedded, and there is no ToUnicode map, no CID font and
  no subsetting.
- `encode.ts` turns text into WinAnsi bytes. Its own header says that
  a character the font has no glyph for is written as "?", and that
  direction marks (U+200E, U+200F, U+061C, U+2066 to U+2069, U+202A to
  U+202E) are dropped.
- `metrics.ts` holds Helvetica advance widths for codes 32 to 255 only,
  so widths and line wrapping cannot be right for any other script.
- There is no shaping (no contextual forms or ligatures), no bidi
  reordering, no right-to-left layout and no mirrored alignment.
  `PdfAlign` is "start" or "end" in a left-to-right page.
- Measured, not assumed: `encode("عقد العمل Employment")` gives
  `"??? ????? Employment"`. Every Arabic letter becomes "?".

Conclusion: the web PDF engine cannot shape or embed Arabic and cannot
be made to by a small change. **Web PDFs (reports, payslips,
statements, lists, the letter drawn in the browser) stay English.** The
screen text can be Arabic; the file is English.

### 2. The API letter renderer (`packages/api/src/pdf`): yes, in principle

Letters issued by the API are rendered by headless Chrome
(`chrome-renderer.ts`, `puppeteer-core`) from an HTML page
(`letter-html.ts`) that sets `lang` and `dir="rtl"` for Arabic, wraps
dates and amounts in `<bdi>` runs, and embeds DejaVu Sans
(`dejavu-fonts-ttf`, Latin and Arabic) as base64. Chrome does the
shaping (HarfBuzz) and the bidi.

Tested here on 29 Nov 2026 with the existing `pnpm letters:sample`
(Chrome at `/usr/bin/google-chrome`, `CHROME_NO_SANDBOX=1`, output in a
scratch folder, no files added to the repository):

- All five starter letters rendered in both languages.
- The Arabic salary certificate, rasterised with `pdftoppm` and looked
  at: letters join correctly, the text runs right to left, the date
  `2026-11-26` and the amount `4,000.00` keep their digit order, the
  Latin company name sits inside the Arabic line in the right place.
- `pdffonts` shows the font subset embedded (`CID TrueType`, Identity-H,
  embedded yes, subset yes, ToUnicode yes). `pdftotext` returns the
  Arabic text, so it can be searched and copied.

What this does not prove: only one Arabic letter was looked at, by a
model reading an image, not by a native reader. The Chrome path needs
`CHROME_PATH`; without it the API answers 503 for letters (by design).
### The review gate on API letters (read, and a conflict for the owner)

Read in `packages/api/src/letters/arabic.ts`, `letters.ts` line 99,
`templates.ts` (`nativeReview`) and `tests/r2-arabic-gate.test.ts`:

- `needsNativeReview` is true for any template with `lang` "ar", and
  for any template whose text holds an Arabic letter.
- Issuing a letter from such a template answers 422
  `ARABIC_NOT_REVIEWED` until a version has `review_status =
  'reviewed'`.
- The only way to set that is the owner's `letterTemplateNativeReview`
  call, which takes a free-text `reviewerName` and stores `reviewed`,
  the name and the time.

So today no Arabic letter can be issued unless the owner records a
named reviewer. LEDGER 24u says there is no human reviewer and Arabic
is never labelled "reviewed". Both cannot hold: either Arabic letters
stay unissuable, or someone types a reviewer name and the record says
"reviewed", which 24u forbids. This needs an owner ruling (for example
a distinct state such as "checked by the advisor method, not native
reviewed", with its own wording on the letter record). Nothing was
changed here.

For now treat the Chrome result as a rendering finding only: the
engine can draw Arabic letters correctly, but no Arabic letter or
PDF should be issued to anyone until that ruling is made. **All PDFs
stay English for now.**

## Plan

Stage 0 (now): all PDFs stay English, web and API. Owner ruling needed
on the review state (above).

Stage 1: make the web side say so. A PDF button on an Arabic screen
should download the English file and say so in the label ("PDF, English")
rather than print "?" for Arabic strings. A test: building a PdfDoc whose
text holds an Arabic letter must fail (or fall back to English text),
never write "?". This is a small change in `make.ts` or `layout.ts` and is
not part of this task.

Stage 2 (only if the owner wants Arabic web PDFs): do not extend the
hand-written writer. Two routes, in order of effort:

1. Send web documents through the API's Chrome path (HTML to PDF). It
   already shapes and embeds. Cost: a server, Chrome and a CSP-locked
   HTML template per document kind; the demo is a browser-only build, so
   this does not work offline.
2. Replace the writer for Arabic documents with `pdfkit` plus `fontkit`
   (shaping, embedding) and `bidi-js` (reordering), and a bundled Arabic
   font. Cost: a new dependency set in the browser bundle, a layout
   rewrite for RTL (mirrored tables, alignment, page furniture), and new
   visual tests. See `docs/arabic/tools.md`.

Stage 3: whichever route, the acceptance proof is the one used above,
plus: every PdfDoc kind in both languages rendered, rasterised and
looked at; `pdftotext` round-trip equals the source text; amounts, IBANs
and dates isolated (one numeral convention); a visible "Demo, sample
data" mark kept (24u); and the glossary and Arabic forbidden-wording
scans run over the file text, not just the catalogue.

Until Stage 3 passes, PDFs stay English.

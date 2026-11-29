# Free tools for Arabic work: candidates (not installed)

Date: 29 Nov 2026. Rule (LEDGER 24u): free, no sign-in; check that the
repository exists, was updated in the last six months (since
29 May 2026), its licence, and what it contains. Nothing here is
installed or added to any package.json.

How checked. `gh` and the GitHub MCP tools were refused for
repositories outside this session. Instead: (a) the npm registry
(`npm view`: licence, repository URL, modified date); (b) the GitHub
repository page, and for pdfkit and bidi-js the GitHub API JSON
(`pushed_at`, `archived`), both read through Firecrawl; (c) the
published package downloaded with `npm pack` into a scratch folder (not
installed, no scripts run) and its files read. Each line below says
which source gave its date.

## Candidates

- fontkit 3.0.0 (foliojs/fontkit): font parsing, subsetting and
  OpenType shaping. MIT. Commit 28 Nov 2026, release 12 Nov 2026
  (GitHub page). Candidate for stage 2.
- pdfkit 0.21.0 (foliojs/pdfkit): PDF writer on fontkit, embeds
  fonts. MIT. GitHub API `pushed_at` 28 Nov 2026, not archived (read
  through Firecrawl). Candidate for stage 2, with bidi-js.
- bidi-js 1.1.0 (lojjic/bidi-js): Unicode bidi algorithm, no
  dependencies. MIT. GitHub API `pushed_at` 6 Sep 2026, not archived (read
  through Firecrawl). Candidate.
- @lingual/i18n-check 0.9.5 (lingualdev/i18n-check): key parity and
  ICU checks for locale files. MIT. Commit 8 Oct 2026, release 3 May
  2026 (GitHub page). Not needed now.
- @react-pdf/renderer 4.9.2 (diegomura/react-pdf): MIT, npm modified
  26 Nov 2026. Contents not read; not recommended.
- pdfmake 0.3.15 (bpampuch/pdfmake): MIT, npm modified 20 Nov 2026.
  Contents not read; not recommended.

### Evidence from the package files

- fontkit 3.0.0: `dist/node/shapers/ArabicShaper.js` is present and is
  registered in `dist/node/index.js`. So fontkit does contextual Arabic
  shaping. Dependencies: brotli, dfa, fflate, restructure,
  unicode-properties, unicode-trie. No install scripts read.
- pdfkit 0.21.0: depends on fontkit ^3.0.0 and `linebreak`, plus
  `@noble/ciphers`, `@noble/hashes`, `fflate`, `png-js`. The only
  "bidi" in its code is the SASLprep table for passwords
  (`isBidirectionalRAL`); it does not reorder text. So it shapes (through
  fontkit) but does not do bidi: pair it with bidi-js and mirror the
  layout yourself.
- bidi-js 1.1.0: its README says it is a pure JavaScript implementation
  of the Unicode Bidirectional Algorithm (version 13.0.0), with no
  external dependencies, and conforms to UAX-C1 on the provided
  conformance tests. It reorders; it does not shape.
- @lingual/i18n-check: its README says it validates ICU and i18next
  translation files and "checks for missing and broken translations",
  comparing the source language with each target (missing keys, invalid
  keys, unused keys). This repository already has key and placeholder
  parity tests on its own TypeScript catalogues, plus the Arabic audit
  in `apps/web/scripts/arabic-parity.ts`; the tool reads JSON and ICU
  files, not these `.ts` catalogues. It would add little.

### Rejected, with evidence

- pdf-lib (Hopding/pdf-lib) and @pdf-lib/fontkit: MIT, but the GitHub
  page shows the latest commit on 12 Nov 2021 and the latest release on
  6 Nov 2021; npm modified 12 May 2022 (pdf-lib) and 6 Apr 2022
  (@pdf-lib/fontkit). Outside the six-month rule. Its contents were
  not read.
- arabic-reshaper (louy/Javascript-Arabic-Reshaper): licence GPL-3.0
  (npm); npm modified 13 Jun 2022. Outside the six-month rule and a
  copyleft licence. Rejected.
- jsPDF 4.2.1: npm modified 17 Mar 2026, outside the rule's date, and
  not read.
- Not looked at, not claimed: any Arabic NLP library (CAMeL Tools,
  Farasa) for checking Arabic quality. They are Python or Java research
  tools; the method for quality is the blind back-translation by a fresh
  agent that LEDGER 24u already sets.

## Bottom line

If web PDFs ever need Arabic: fontkit plus bidi-js plus a layout rewrite
(or the API's Chrome route, which needs no new tool). No tool above
removes the need to look at rendered pages. Nothing is installed.

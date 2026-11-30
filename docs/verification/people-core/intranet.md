# COM-012 company news, intranet pages and directory

Folder `apps/web/src/intranet`, module id `intranet`, section `intranet`.

## Built
- News: HR writes (title, text, audience, publish day, optional last day,
  pinned), saves drafts, publishes, unpublishes. People read what is
  addressed to them at `#/intranet` and `#/intranet/news/<id>`. Read
  receipts: count for every seat except IT; who read is HR and GM only.
- Pages: HR writes plain text (blank line = paragraph, `[words](address)`
  links, no HTML), grouped by menu, audience as for news. Every save is a
  new version (who, when); history and restore (a restore is a new
  version). Routes `#/intranet/pages[/new|/<id>[/edit|/history]]`.
- Directory `#/intranet/directory`: name en/ar, job title, department,
  location, work e-mail, work phone; search. Phone is derived from the
  staff number (the demo data holds no work phone). `#/intranet/me`: hide
  my phone. IT reads the directory, never receipts.
- Safety: bodies are parsed to data and drawn as React text nodes; only
  https, http, mailto and `#/` links become anchors.
- Audit: one line per action, ids only. Opening an item writes no line on
  purpose (it would name the reader to everyone who reads the trail).

## Tests run
`tests/unit/intranet-logic.test.ts`, `tests/unit/intranet-render.test.tsx`
(35 tests pass). `e2e/intranet.spec.ts` written, not run by me.

## Registrations to remove (controller adds/removes outside the folder)
- kernel-registry.test.ts: module `intranet`; section `intranet`; area ids
  `me.net-news`, `me.net-pages`, `me.net-directory`, `people.net-manage`;
  area group `intranet`; state keys `netNews`, `netPages`, `netHidePhone`,
  `netSeq`; action types `net-news-save`, `net-news-publish`,
  `net-news-unpublish`, `net-news-read`, `net-page-save`,
  `net-page-restore`, `net-phone`.
- module-state.test.ts: no module-level `let`/`var` added.
- scripts/e2e-shards.mjs: `intranet.spec.ts`.
- Audit action codes: `people.news-saved`, `people.news-published`,
  `people.news-unpublished`, `people.page-saved`, `people.page-restored`,
  `people.directory-choice`.
- No i18n catalogue entries: strings live in `intranet/words.ts`.
- No `sectors` in module.ts (owner ruling 24dm: on for the sample).

## Remains
Nav goldens may list four new areas; no notes, tasks or Home tiles; item
kinds and explain drawers on the page-version list not built.

# MubinFlow public website

Static site for `mubinflow.ae` (Astro, hand-written CSS). It lives apart
from the product: its own pnpm workspace and lockfile, nothing imported
from `packages/` at build time.

Read `docs/spec.md` and `docs/design-direction.md` first.

## Run

```bash
cd site
pnpm install
pnpm dev          # local preview with reload
pnpm check        # typecheck, lint, unit tests, build, browser checks
pnpm review       # after a build: captures into docs/review/
```

The browser checks use Playwright 1.63 with the Chromium already on the
machine (`/opt/pw-browsers/chromium` in cloud sessions).

## The sample data

`src/data/sample.json` is generated from the product code. Regenerate it
from the repository root after `pnpm install` there:

```bash
npx tsx site/scripts/generate-sample.ts
```

Never edit the JSON by hand. The unit tests fail if the working shown on
the page stops matching the engine's result.

## Deploy (Cloudflare Pages, done by the lead)

- Root directory `site`, build command `pnpm build`, output `dist`.
- Set `ASTRO_TELEMETRY_DISABLED=1` in the build environment.
- `dist/_headers` is written at build time by `astro.config.mjs` and
  carries `noindex` (until launch) and the Content-Security-Policy.
- The contact endpoint ("Book a demo") is `functions/api/contact.ts`. It
  hands each message to the `mubinflow-contact` Worker. Until the steps in
  "Contact form delivery" below are done, the visitor sees "Could not send
  your request" and nothing is delivered.
- Spam guards: the honeypot field and a per-IP rate limit in the sender.
- At launch: set `"launched": true` in `launch.json` and rebuild. That
  one switch removes the `noindex` meta from every page, drops the
  `X-Robots-Tag` line from the generated `dist/_headers`, and adds the
  sitemap line to `robots.txt`. Nothing else needs editing.
- `public/og.png` is the share image; `node scripts/make-og.mjs`
  rebuilds it from the brand wordmark.

## Contact form delivery

The form posts to `functions/api/contact.ts`, a Cloudflare Pages Function.
Pages Functions cannot declare a `send_email` binding, so a separate Worker,
`workers/contact-sender`, owns that binding. The Function reaches it through
the `CONTACT_SENDER` service binding. The sender sends one e-mail:

- from `demo@mubinflow.com` ("MubinFlow website") to the secret `CONTACT_TO`;
- `replyTo` the visitor's address; subject "Demo request: <name>", "Privacy request:
  <name>" or "Website message: <name>" by the subject chosen (book a demo,
  privacy request, something else), with line
  breaks and control characters removed and the length capped;
- plain text and HTML bodies, every visitor value HTML-escaped; the page
  language and a UTC timestamp.

Answers from the Function to the page's script (JSON): 200 `{ok:true}`;
422 invalid fields, a missing consent or an unknown subject; 400
`bad-request`; 403 `cross-site`; 413 `too-large`; 415
`unsupported-media-type`; 405 for any method but POST; 429 `rate-limited`
(more than 5 requests in 60 seconds from one IP); 503 `not-configured` (no
`CONTACT_SENDER` binding, or no valid `CONTACT_TO` on the sender); 502
`send-failed`; 504 `send-timeout` (the wait ran out, so the mail may or may
not have gone; the page says so and asks the visitor to send once more only
if no reply comes within two working days). The sender validates again.

With scripts off the browser posts the form itself (form-encoded). The same
checks run, and the answer is a 303 redirect to a result page in the form's
language: `/sent/`, `/check-form/`, `/not-sent/` or `/maybe-sent/` (under
`/ar/` for Arabic). A visitor never sees raw JSON.

The rule for the form path: every outcome is a 303 to one of those fixed
pages (too large, rate-limited, not configured and a broken upload all go
to `/not-sent/`; a timeout goes to `/maybe-sent/`), with one exception. A
form post that cannot show it came from this site gets 403 and one line of
plain text, because a redirect would land a visitor of another site on our
pages. To pass, a form post needs an `Origin` this site allows, or
`Sec-Fetch-Site: same-origin`; with neither header it is refused. The
script's JSON path keeps its own check (a JSON post cannot be sent
cross-site without a preflight). The Referer only chooses the language of
the result page, never the address.

Body cap: about 40 kB (`src/lib/body.ts`), sized so the longest valid
message always fits. The body is read in pieces and reading stops at the
cap; a missing Content-Length does not get round it.

Timeouts and retries: a healthy send was measured at 7 to 8
seconds on Cloudflare. The sender waits 2 seconds for the rate limiter
(then goes ahead without it) and 20 seconds for the mail service; the
Function waits 25 seconds for the sender, answer body included, and must
stay strictly longer than everything the sender does. The page script sets
no time limit of its own and shows "Sending" for the whole wait; either timeout answers
`send-timeout` (504), never `send-failed`. Both waits are a timer raced
against the call (`src/lib/within.ts`), not an abort signal alone:
Cloudflare's service-binding page says a cancellation passes through a
binding, but does not say the binding's `fetch` rejects when the signal on
the Request fires, so the code does not depend on it. The Function never retries a send inside a request; only the
cron retries a held message (see "Held messages"), because a send that timed
out may still have gone through.

Duplicate submissions: the protections are the send button, disabled while
a request is in flight, and the per-visitor limit. A request key that the
server remembers would need storage, and none is added for this.

Logs: every line is JSON with `level`, `event` and `requestId`. The id is
the host's `cf-ray`, read in the Function and passed to the sender in
`x-request-id`, so one request reads alike in both places. No name,
address, message text, recipient or IP is ever logged.

The page language comes from the Referer path (`/ar` is Arabic, anything
else English); with no Referer it is `unknown`.

Send only to the company inbox. On the live Worker the mail binding is
restricted to one verified recipient and the host's invocation logs are
off. Both are set at upload by the lead, because the recipient address must
never be in this repository. In the code `to` is set from `CONTACT_TO` only,
and the unit tests check that the visitor's address appears only as
`replyTo`.

### Held messages (the KV outbox)

The Function writes each valid message to the KV namespace `OUTBOX` before
it answers, sends the e-mail in the background, and deletes the entry after
a good send. The sender's cron (every 5 minutes) delivers what is still
there once it is 2 minutes old: at most 20 a run, the oldest first.

- **Two prefixes.** `msg:` holds only messages still being tried, so an old
  `msg:` key always means the mail path is stuck. After 10 failed tries an
  entry moves to `dead:<same id>` (same value, same absolute expiry: deleted
  7 days after it was written), is never sent again, and the `msg:` key is
  deleted. If that delete fails a marker stops it being sent or counted
  again until the delete works.
- **Back-off.** The wait after try n is 10 min x 2^(n-1), capped at 12
  hours, so ten tries span about two days and an outage of a couple of hours
  does not give up the messages in it. At most 10 claim writes per message.
- **Alert for dead entries.** The sender e-mails ONE alert to the verified
  recipient for `dead:` entries not yet alerted: the count, the time, and
  the key ids (each a time and a random id) with their written times (20 at
  most, then "and N more"), and where to read them: Cloudflare dashboard,
  Workers & Pages, KV, the OUTBOX namespace, keys starting `dead:`. Never a
  name, address or message text. The sender lists `dead:` only while an
  alert is pending (`deadPending` in `health`).
- **Slow drain.** When the oldest `msg:` entry is older than 15 minutes the
  sender e-mails one alert for it, and no more for the same message.
- **Sent, delete failed.** If the send worked but the delete did not, the
  entry is marked sent and logged as `contact.sent-delete-failed`; if the
  delete fails again it moves to `dead:` (already alerted: it was
  delivered). No run sends it again.
- **Time.** A message sent by the cron carries the time the visitor wrote
  (kept in the key), not the cron time.
- **Health.** The sender writes the key `health` (time of the last good cron
  send, messages held, the message already alerted), and only when that
  changes. The monitor Worker also lists the outbox and reports "held
  messages not draining" when the oldest entry is older than 15 minutes.
- **KV write fails.** The Function sends inside the request instead, and
  says 200 only if that send worked.

Known limit: KV is not atomic, so a send that timed out but did go can be
sent a second time by the cron. The design prefers a rare duplicate to a
lost message.

KV free plan, whole account, per day (Cloudflare's pricing page, checked
4 Dec 2026): 1,000 writes, 1,000 deletes, 1,000 list requests, 100,000
reads. Lists are the tight one (a cron every 5 minutes is 288 runs a day):

| Day | Sender lists | Monitor lists | Total (limit 1,000) |
| --- | --- | --- | --- |
| Normal | 288 (one per run: the sweep) | 288 | 576 |
| Mail down all day, messages held | 288 (the sweep still lists once; what is held comes from it) + at most 288 for `dead:` while an alert is pending | 288 | at most 864 |

The sender never makes a second list for the held count, and lists `dead:`
only while an alert is pending. Other daily use: 1 write and 1 delete per
contact message; 288 reads of `health` and 288 of the monitor's `state`;
`health` and `state` are written only when they change (a handful a day).
A message that keeps failing costs at most 10 claim writes, 1 write and 1
delete to move it to `dead:`, and 1 for the alert mark. If the daily write limit is reached, the Function sends inside
the request instead.

### Build

```bash
pnpm build:functions   # artefacts/functions/: Functions artefacts (see below)
pnpm build:sender      # workers/contact-sender/dist/index.js (dry run, no upload)
```

`build:functions` runs `wrangler pages functions build` (Wrangler 4.165.0,
pinned) with `--minify`, `--outfile` for the bundle and `--output-config-path` for the
routing file, then writes `_routes.json` itself with `/api/*`. Wrangler
resolves `--outdir` relative to the config file, which is why the sender
writes into its own folder. Verified in the installed Wrangler source and
by running both builds; nothing is deployed.

### Set-up for the lead (not done by the code)

1. Sender Worker `mubinflow-contact`: upload `workers/contact-sender/dist/
   index.js` as module `index.js` with `compatibility_date` 2026-10-15 and
   bindings `{"type":"send_email","name":"EMAIL"}` and
   `{"type":"secret_text","name":"CONTACT_TO","text":"<owner inbox>"}`.
   Keep the workers.dev subdomain off. Not verified: the exact API call for
   the subdomain setting.
2. Pages project: add the service binding in Settings, Bindings, Add,
   Service binding, variable name `CONTACT_SENDER`, service
   `mubinflow-contact`. Redeploy afterwards; the Pages docs say the binding
   takes effect only after a redeploy. Not verified: the exact
   `deployment_configs` JSON for a Direct Upload project.
3. Pages deployment, "create deployment" multipart form (field names
   verified in Wrangler 4.165.0's deploy code):

   | Field | File |
   | --- | --- |
   | `manifest` | JSON map of static paths to hashes (the static upload) |
   | `_worker.bundle` | `artefacts/functions/_worker.bundle` (multipart Worker body) |
   | `_routes.json` | `artefacts/functions/_routes.json` |
   | `functions-filepath-routing-config.json` | `artefacts/functions/functions-filepath-routing-config.json` |
   | `_headers`, `_redirects` | the site build output, as before |

### Rate limit

The sender enforces 5 demo requests per 60 seconds per visitor IP, with the
Workers Rate Limiting binding `RATE_LIMIT`. The Function passes the IP from
`CF-Connecting-IP` in the `x-visitor-ip` header; with no IP, all such
requests share one key. The IP is never logged and never put in the e-mail.
Counts are approximate and per Cloudflare location. Only 10 or 60 second
windows exist, so the limit is 5 per 60 seconds.

The limit fails open, on purpose: if the binding is absent, or the limiter
itself errors, delivery still works and the request logs a warning
(`contact.rate-limit-unbound` or `contact.rate-limit-error`, no IP). Binding block for the API upload
(`namespace_id` must be unused on the account; `wrangler.jsonc` has 1001):

```json
{"type":"ratelimit","name":"RATE_LIMIT","namespace_id":"1001",
 "simple":{"limit":5,"period":60}}
```

Not verified: whether this account's plan accepts the binding. The deploy
decides it; if refused, remove the block and the limit is off.

## Deploy and roll back

Deploying is the lead's job, on the owner's word; nothing in this
repository deploys by itself.

1. Upload the sender Worker first (`pnpm build:sender`, then the upload
   with its bindings and its cron).
2. Then deploy the Pages project (static output in `dist/`, Functions
   artefacts in `artefacts/functions/`), with its KV and service bindings.
3. Then the monitor Worker (`pnpm build:monitor`), last.
4. Check the form once on the live address.

This order held for the outbox release (4 Dec 2026): the new sender accepts
the old Function, and the new Function also works with the old sender (it
only counts the visitor twice). Check that again for any later change to the
payload or to the /admit path.

Roll back:

- Pages: redeploy the previous deployment, from the dashboard (Deployments,
  the earlier one, "Rollback") or with the API.
- Sender Worker: re-upload the previous version (Workers, the Worker,
  Deployments, the earlier version).
- Roll back in the reverse order: monitor, then Pages, then the sender.

The launch switch is `launch.json`. While it says `false` every page asks
not to be indexed and `robots.txt` hides the sitemap. The lead sets it to
`true`, on the owner's word, as the first step of `docs/LAUNCH.md`.

See also `docs/SECRETS.md`, `docs/INCIDENT.md` and `docs/LAUNCH.md`.

## Pre-commit hook (site/ only)

`pnpm install` in `site/` installs a git pre-commit hook (`prepare` runs
`scripts/install-hook.mjs`; `pnpm hooks:install` does it by hand). It
touches nothing outside `site/` and the repository's own hooks folder, and
it never overwrites a pre-commit hook it did not write (it tells you
instead). It is skipped in CI, where the same checks run anyway.

On each commit that stages files under `site/` it runs, in this order:

1. `pnpm typecheck`;
2. `eslint --max-warnings=0` on the changed files only;
3. `vitest related` on the changed files (only the tests that import them).

A commit with no `site/` files (docs elsewhere, other packages) is not
slowed down. A failing step prints its own output and stops the commit.
There is no switch, flag or environment variable to skip it. Git itself
lets `git commit --no-verify` past any hook; the same checks run again on
every pull request in `.github/workflows/site.yml`, so a skipped hook cannot
reach the main branch unnoticed.

## Uptime monitor and scans

- `workers/monitor/` is a separate Worker that checks the live site every 5
  minutes and e-mails only when the state changes. See its README; it runs
  on Cloudflare itself, so it cannot report a Cloudflare-wide outage.
- `.github/workflows/site-scan.yml` (manual, plus weekly) runs gitleaks over
  the whole history, an OWASP ZAP baseline of the live site, and
  `playwright.live.config.ts` (WebKit and Firefox, no submission) against
  the live address. ZAP findings judged false positives, with the reason,
  go in `.zap/rules.tsv`.

## Tooling note

The site pins TypeScript 6.0.3, not the repo's 7.0.2: `astro check` and
`typescript-eslint` do not support TypeScript 7 yet.

## Real product screens

`public/product/` holds real screens of the product, captured from the
repository's own web demo with its fictional sample data. To refresh
them, from the repository root:

    pnpm --filter @payroll/web build
    (cd apps/web && npx vite preview --port 4173 --strictPort)
    (cd site && node scripts/capture-product.mjs)

The script writes AVIF (1280 and 2000 wide) and WebP (1280) per screen
and language, and `src/data/screens.json`. Which modules get a screen,
and why the others do not, is in `docs/MODULES.md`.

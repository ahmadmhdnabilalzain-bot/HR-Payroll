# mubinflow-monitor

A small Worker that checks `mubinflow.ae` every 5 minutes and e-mails the
verified recipient when the site goes down and when it comes back. It
sends nothing on a healthy run.

## What it checks

1. `GET https://mubinflow.ae/`: status 200 and a `<title>` that names MubinFlow.
2. `GET https://mubinflow.ae/ar/`: status 200.
3. `POST https://mubinflow.ae/api/contact` with no consent: must answer 422.
   The form refuses before it stores or sends anything, so this never
   delivers an e-mail.

4. The held messages: one KV list of the `msg:` prefix of the contact outbox
   (binding `OUTBOX`, read only, no visitor data read). The oldest entry must
   be younger than 15 minutes, else "held messages not draining". Entries the
   sender has given up on live under `dead:` and are not looked at, so they
   cannot hold the monitor in "down". Skipped without the binding.

Every request has a 10 second timeout; one that does not answer counts as a
failure. The page body is never put in an e-mail or a log.

## State and notices

State is one KV key (`state`: status, since, failed runs in a row, healthy
runs in a row). The site is called **down after 2 failed runs in a row** (5 to
10 minutes), so one slow answer sends nothing, and **up again only after 2
healthy runs in a row**. It e-mails once when it goes down and once when it is
back up, never on every run. The state is written only when it changes: a
normal day is 0 KV writes (1 on the very first run), an outage about 3.
Per day it also reads `state` 288 times and lists the outbox 288 times (free
plan: 100,000 reads and 1,000 lists a day, shared with the sender). A first run with no history is taken as up and
sends nothing. If an e-mail cannot be sent, the state is not saved, so the
next run tries again.

## Limit

**This runs on Cloudflare itself, so it cannot report a Cloudflare-wide
outage**: if Workers or the network are down, this monitor is down too. For
that case use a monitor outside Cloudflare.

## Set-up for the lead (not done by the code)

- KV namespace `mubinflow-monitor-state` (free). Its id is in `wrangler.jsonc`.
- Upload `pnpm build:monitor` output with bindings: KV `STATE`; KV `OUTBOX` (the sender's namespace, id in
  `wrangler.jsonc`); `send_email`
  `EMAIL` restricted to the one verified recipient; secret `MONITOR_TO` with
  that address; cron `*/5 * * * *`; keep the workers.dev subdomain off and
  invocation logs off.
- Deploy it last, after Pages and the sender (see `site/README.md`).
- The first run must record "up" and send no e-mail.

## Build

```bash
pnpm build:monitor   # dry run, writes workers/monitor/dist/, no upload
```

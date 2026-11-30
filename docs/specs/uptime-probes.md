# Uptime probes (`/healthz`, `/readyz`)

Specified for the external uptime monitor (LEDGER 24al). Both routes sit
outside the product route table (`x-outside-route-table` in the OpenAPI
file); `withHealth` in `packages/api/src/monitor/health.ts` answers them
before the app. No sign-in, no company data.

| Route | Meaning | Answer |
| --- | --- | --- |
| `GET /healthz` | The process is up. Does no work. | 200 `{status:"ok", build}` |
| `GET /readyz` | The database answers within 2 seconds. | 200 `ok` or 503 `fail`, with `build` |

`build` is the git sha of the release, or `unknown`.

## Rules

- `/readyz` asks the database at most once every 5 seconds whatever the
  call rate; one query in flight at a time; others wait for its answer.
- Only a real database check is written to the uptime record (one entry
  per check, target `readyz`). `/healthz` checks nothing, so it is never
  written down and never counts as "up". A caller cannot add entries.
- The record is a ring of the last 1440 checks in process memory; a
  restart starts it again. The external monitor keeps the long history.
- The IT seat reads the summary at `GET /v1/monitor/uptime` (status, up
  share, incidents). Nothing in it is company data.

## Monitor settings (outside the product)

Probe `/readyz` every minute from two places; page when two checks in a
row fail. Probe `/healthz` only to tell a dead process from a dead
database. Nothing here claims an uptime promise to any client.

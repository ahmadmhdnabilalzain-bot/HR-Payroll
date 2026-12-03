# Secrets and bindings

Names only. No value of any secret is in this repository, in a log, or
in this file. If you find one anywhere in the repository, treat it as an
incident (`INCIDENT.md`).

| Name | Kind | Where it lives | Used by | Last set | Rotation |
|---|---|---|---|---|---|
| `CONTACT_TO` | secret | on the sender Worker `mubinflow-contact`, Cloudflare | `workers/contact-sender` (the receiving inbox) | 3 Dec 2026 | on any suspicion, and at least yearly |
| `EMAIL` | `send_email` binding, restricted to one verified recipient | on the sender Worker | `workers/contact-sender/src/send.ts` | 3 Dec 2026 | re-check the restriction at every upload |
| `CONTACT_SENDER` | service binding to `mubinflow-contact` | on the Pages project | `functions/api/contact.ts` | 3 Dec 2026 | none (not a secret) |
| `RATE_LIMIT` | rate-limit binding, 5 per 60 s per visitor | on the sender Worker | `workers/contact-sender/src/ratelimit.ts` | 3 Dec 2026 | none (not a secret) |

Owner of all four: the lead, on the owner's Cloudflare account.

Rules:

- The receiving address is typed into Cloudflare by the lead at upload.
  It is never written in code, a commit, a test, a log line or a
  document here.
- Invocation logs on the sender Worker stay off (`wrangler.jsonc`
  matches the live setting), because they would record request headers.
- To rotate `CONTACT_TO`: set the new value on the Worker, send one test
  request through the form, then remove access to the old inbox if it
  changed. Write the date in the table above.

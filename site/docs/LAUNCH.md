# Launch day checklist

For the lead, on the owner's word. One step at a time; each has its way
back.

| # | Step | Check | Way back |
|---|---|---|---|
| 1 | Set `launch.json` to `{ "launched": true }` on the launch branch and commit | `pnpm check` green | revert the commit |
| 2 | `pnpm build` and `pnpm build:functions` | `dist/_headers` has no `X-Robots-Tag`; `dist/robots.txt` names the sitemap | rebuild from the previous commit |
| 3 | Deploy Pages, then upload the sender Worker | the form sends one test message on the preview address | redeploy the previous Pages deployment; re-upload the previous Worker |
| 4 | Attach `mubinflow.ae` to the Pages project | `https://mubinflow.ae/` answers 200 with the site | detach the domain |
| 5 | Redirect `www.mubinflow.ae`, `mubinflow.com` and `www.mubinflow.com` to `https://mubinflow.ae` (301, path kept) | each old address lands on the same path at `.ae` | remove the redirect rules |
| 6 | Verify live: security headers, `/robots.txt`, `/sitemap.xml`, `/.well-known/security.txt`, an unknown address answers 404, `/ar/` unknown answers the Arabic 404 | all as on the preview | step 3's way back |
| 7 | Send the form once from `mubinflow.ae` in each language | two messages arrive, with the consent line | remove the `CONTACT_SENDER` binding until fixed |
| 8 | Mail records for the sending domain (SPF, DKIM, DMARC) | a test message passes all three | none needed: fix the record |
| 9 | Add the site to Google Search Console and Bing Webmaster Tools; submit the sitemap | both accept the sitemap | remove the property |
| 10 | Uptime monitor on `https://mubinflow.ae/` and on the form endpoint's 405 answer to GET | an alert reaches the lead | delete the monitor |
| 11 | Tag the release in git and write the tag and the two deployment ids in the ledger | tag pushed | delete the tag |

After launch: the monthly deletion task in `INCIDENT.md`, and the
`security.txt` expiry (a unit test fails when under 60 days remain).

## Later

Accepted for now and deliberately not built:

- an error-tracking service;
- mutation testing;
- an import-boundary lint rule;
- a pre-commit hook;
- per-environment configuration;
- a load test;
- retries anywhere in the mail path (a retry can send a mail twice).

# Hosting and data residency

State on 2026-11-30. This note says how the product can be run and what
it needs. It makes no statement about any hosting provider, its
location, or its certification. Where the data is kept is the client's
choice and the client's statement; the product's Data residency page
(Setup) records that statement and moves nothing.

## The two supported shapes

1. Hosted in the UAE by the provider the client chooses. The client
   (or its adviser) picks the provider and the region, and confirms
   with the provider where the data is held.
2. The client's own server, in the client's premises or in space the
   client rents and controls.

The demonstration host is not for client data. Do not put real company
or staff records into it.

## What the product needs from either shape

- PostgreSQL 16, one database for the product.
- The database roles in `deploy/init-roles.sql`: `payroll_owner`
  (migrations), `payroll_runtime` (the API), `payroll_backup`
  (backups) and `payroll_app` (no login). The runtime login must not
  be a superuser and must not own tables; the API refuses to start
  otherwise.
- A reverse proxy that ends TLS, with `TRUST_PROXY_HOPS` set to the
  number of proxies in front of the API.
  The API must be reachable only through that trusted proxy: if a client
  can reach it directly, a client-written `X-Forwarded-For` passes the
  sign-in network list. `TRUST_PROXY_HOPS` must equal the real number of
  proxies in front of the API.
- A private directory for encrypted receipt files (`RECEIPTS_DIR`,
  absolute path).
- Secrets set by the deployment: `PAYROLL_MASTER_KEY`, the database
  passwords. Run `node deploy/check-env.mjs` before starting.
- Outbound hosts the API may call, only for the features the client
  turns on: the messaging and e-mail providers the client configures
  (see `packages/api/src/config-channels.ts`), and the client's own
  single sign-on provider if used. A client with none of these needs
  no outbound access beyond package or monitoring hosts it chooses.
- A backup location the client controls, and a restore drill (see
  `docs/ops/runbook.md`). Backups are data too: they stay where the
  client says the data stays.

## Checklist the client fills

- [ ] Shape chosen: hosted (UAE, by the client's provider) / own server
- [ ] Provider or server owner named: ______________________
- [ ] Where the provider confirmed in writing the data is held:
      ______________________
- [ ] Database location and who administers it: ______________________
- [ ] Backup location and who holds the keys: ______________________
- [ ] Outbound hosts allowed (list): ______________________
- [ ] Master key and passwords held by: ______________________
- [ ] Data residency page in the product filled in, and by whom
- [ ] Reviewed by the client's own adviser: ______________________

## What is not claimed

- No provider is named, endorsed, located or certified here.
- The Data residency setting is a company statement. The product does
  not check it, enforce it, or move data because of it.
- Nothing here says the product or any hosting meets a law, a
  standard, or an authority's rules. That is for the client and its
  adviser to decide.

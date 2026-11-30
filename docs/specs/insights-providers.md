# Insights providers

Status: the connect step is a Demo connection. This page says what that
means and how a real provider would be added later.

## What exists today

- No live platform call exists in this product. The browser makes no
  network request for Insights.
- Choosing Connect on `#/insights/social/connect/<platform>` or
  `#/insights/website/connect` writes a `connect` line to the append-only
  insights log with the account name `Demo account`. The dashboards then
  show sample (fictional) data from `demoData.ts`.
- The screen is labelled "Demo connection". Nothing is sent to or fetched
  from any platform. No partnership with any platform is claimed.
- Scopes are page insights only. Social: followers, posts with their
  reach and engagement counts, post times. Website: visit totals,
  sources, pages, sign-up counts. Never: messages, private profiles,
  followers' names, any person's data; no tracking code or cookie is
  added to any site.

## The interface

`apps/web/src/insights/providers.ts` declares `InsightsProvider`:
`id`, `platform` (a social platform or `website`), `kind`, `mode`
(`demo` or `oauth`), `label`, `reads` and `neverReads` (word keys, English
and Arabic, shown on the consent screen) and `describe()` (the account
name and whether it is a demo). `PROVIDERS` holds one demo provider for
each of instagram, facebook, x, tiktok, snapchat, youtube, linkedin and
the website. `providerFor(kind, platform)` finds one. There is no
registration function and no module state: the registry is a constant.

## Adding a real OAuth provider later

1. Implement `InsightsProvider` with `mode: "oauth"` for the platform.
2. Add it to `PROVIDERS` ahead of the platform's demo entry (the first
   match wins).
3. The consent screen reads its `reads` and `neverReads` lists, so what
   people are told is exactly what is asked. Ask for page-insights scopes
   only.
4. Tokens would live on a server and never in the browser store. The log
   keeps the account name and the fact of the connection only.
5. The screens, the log, the reducer and the dashboards do not change.

OAuth providers are declared by the interface; none is implemented.

## Disconnecting

Disconnecting removes that account's sample data from the dashboards. The
privacy page lists each connection and links to the module.

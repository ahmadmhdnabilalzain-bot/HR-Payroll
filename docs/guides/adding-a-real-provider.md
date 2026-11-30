# Adding a real provider later

Today the only provider is the 'Demo model'. It answers offline from the
documented rule table and calls nothing. No real model is in the
product. This guide says how a real provider could be added later
without changing a screen. Read `docs/specs/ai-provider-and-mcp.md`
first.

Do not start this work without the owner's go-ahead. It is a contract
matter as well as a code matter.

## 1. Decide where it runs

- On a server only. A browser build must never hold a key.
- Keys come from the environment's secret store. They are never in the
  repository, the bundle, a test or a log.
- The web app today is browser-only. A real provider needs a server
  route that the provider adapter calls. That route is new work and is
  outside this guide.

## 2. Implement `AiProvider`

The type is in `packages/ai/src/types.ts`.

```ts
import type { AiProvider } from "@payroll/ai";

export const myProvider: AiProvider = {
  info: {
    id: "my-provider",
    // The label wording is the owner's call: see step 8.
    label: { en: "Demo model", ar: "النموذج التجريبي" },
    kind: "external",
    calls: "network",
  },
  async answer(req) {
    // req.prompt is RedactedText: the only text you may send.
    // req.seat, req.lang, req.hideAmounts steer the answer.
    // Return a ProviderAnswer: path, lines, records, steps, nearest.
    throw new Error("not built");
  },
};
```

- `kind` is `"external"` and `calls` is `"network"`.
- `answer(req)` receives only the redacted prompt. The type is a brand,
  so a raw question does not compile.
- Return a `ProviderAnswer`. Use `path: { kind: "none" }` when there is
  no answer. Do not invent a rule id.

## 3. Facts come from the MCP tool set

- Get facts through the read-only tool set of `@payroll/mcp`. It
  applies the same seat and masking rules as the web.
- Never pass records, names, IDs or amounts in a prompt. The redactor
  removes identifiers it knows, but the rule is not to send them.
- Keep one seat per call. The seat is set by the host, never by the
  model.
- The web never imports `@payroll/mcp`. Any link between a provider
  and the tools lives on the server.

## 4. Register it and set the per-client switch

- Add the provider to the list given to `createRegistry` in
  `apps/web/src/assist/ai/ask.ts`. A duplicate id throws.
- Set `providerId` in `AiSettings` for the client. The default stays
  `DEFAULT_AI_SETTINGS`: enabled, with `providerId: "demo-model"`.
- No screen changes. A screen calls `askAssistant` and nothing else.

## 5. Output goes through the output filter

`runGuarded` filters every answer: it masks money for the IT seat and
when Hide amounts is on, and removes identifiers from the text. A
provider cannot opt out. Do not write a second path that skips it.

## 6. Failure path

If `answer` throws, or returns something the filter cannot read, the
guard stops with code `provider-failed`. No error text is shown and
none is stored. The audit line records the code. Do not catch errors
inside the provider and show them as an answer.

## 7. Tests every provider must pass

Run these, and add a test file for the provider next to them.

- `packages/ai/tests/guard.test.ts` and `packages/ai/tests/redact.test.ts`
- the other files in `packages/ai/tests/`
- `packages/mcp/tests/seats.test.ts` and
  `packages/mcp/tests/masking.test.ts`
- `apps/web/tests/unit/assist-ai-*.test.ts`
- `apps/web/e2e/assist-ai.spec.ts`

A provider test must show: the prompt holds no identifier or amount;
the IT seat gets no pay; Hide amounts masks; a throw gives
`provider-failed`; one audit line per question with no words in it.

## 8. Wording rule

- The product says 'Demo model' for today's adapter.
- A new label may name its provider only when the owner approves the
  wording, in English and Arabic.
- Never claim accuracy, compliance or acceptance by any authority.
- Never say or imply that the answer is checked by a person.

## 9. Go-live checklist

- Data-processing terms signed with the client.
- Regional hosting question answered: where is the provider, and is
  that acceptable to the client?
- A cost cap set, with what happens when it is reached.
- The per-client switch default decided (on or off) with the client.
- Rollback: switch the client off (`enabled: false`). The guard then
  stops with `switched-off` and no provider is called.
- Secrets are in the secret store and have an owner.
- The audit lines reach the client's log, with no question text.

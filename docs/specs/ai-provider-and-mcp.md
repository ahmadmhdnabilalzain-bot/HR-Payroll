# AI provider interface and read-only MCP server

Status: built for task 30 (LEDGER 24cv, 24dm). Owner of the code:
`packages/ai`, `packages/mcp`, `apps/web/src/assist`.

This page says how a question reaches an answer, what is checked on
the way, and what is not done. There is no real model call anywhere in
the product. The answers come from the documented rule table.

## The layers

```
screen (Assistant)
  -> askAssistant            apps/web/src/assist/ai
    -> guard pipeline        @payroll/ai
      -> provider            today: the Demo model
```

- The screen never calls a provider. It calls `askAssistant`.
- `askAssistant` runs the guard pipeline of `@payroll/ai` around the
  provider that the company's setting names (`AiSettings.providerId`).
- The Demo model is the only provider. It answers offline from the rule
  table in `apps/web/src/assist` (`respond.ts`, `rules*.ts`). It makes
  no network call. Its `ProviderInfo` is `kind: "demo"`,
  `calls: "none"`.
- The 'Rules used' drawer shows `AiResponse.path`: which rule answered,
  or why the question was refused or not matched.

The MCP server is a separate read-only process.

```
desktop MCP client -> stdio -> @payroll/mcp (one seat per process)
                                 -> fictional demo data
```

- It uses the same seat rules and the same amount masking as the web.
- It does not call the guard pipeline or a provider. From `@payroll/ai`
  it reuses the `Seat` list, `redactIdentifiers`, `maskAmountsText` and
  `MONEY_MASK`, so both sides mask the same way. It also reads
  `@payroll/demo-data` and `@payroll/engine`.
- The web never imports `@payroll/mcp`.

## Data flow for one question

In this order:

1. Switch. If `AiSettings.enabled` is false, stop with guard code
   `switched-off`. Nothing else runs.
2. Empty and length. An empty question stops with `empty`. One over
   `MAX_QUESTION_LENGTH` (500 characters) stops with `too-long`.
3. Provider lookup. A `providerId` that is not in the registry stops
   with `unknown-provider`.
4. Redaction. `redact()` removes emails, phone numbers, Emirates IDs,
   IBANs, card numbers, passport numbers, long digit runs and amounts
   from the text. The result is a `RedactedText`. Only counts are kept.
5. Provider call. The provider gets an `AiRequest`: request id, seat,
   language, the redacted prompt and the `hideAmounts` flag. A throw
   becomes `provider-failed`. No error text is shown.
6. Output filter. Money is masked (`MONEY_MASK`) for the IT seat and
   when Hide amounts is on, in money lines and in free text. Personal
   identifiers are taken out of the answer text too. This step is part
   of `runGuarded` and cannot be skipped.
7. Audit. One `AiAuditRecord` is written for the question, also when
   a guard stops it. The demo's date (`on`) is passed in: the package
   has no clock.

The whole sequence is `runGuarded` in `packages/ai/src/guard.ts`. The
guard adds a `GuardReport` (seat, switch, redaction counts, masked,
pay blocked) so the drawer can say what the guards did.

## Guarantees

- No personal data in a prompt. A provider takes `RedactedText`, a
  branded type, so a raw question does not compile as a prompt.
- IT sees no pay. The output filter removes money for the IT seat. The
  MCP tools refuse pay for IT (`TOOL_POLICY.explain_payslip.seats`
  has no `it`).
- Hide amounts masks. Every amount is masked in the web answer and in
  every MCP field and free text, for every seat.
- One audit line per question and one per MCP tool call. The line holds
  ids, the demo date, counts and flags. It never holds the question,
  the prompt, an argument or any answer text.
- MCP has no write tools. A test lists the tool names and checks that
  each is read-only.
- Never returned by any tool to any seat: Emirates ID, IBAN, passport
  number, salary components, labour card number.

## What is not done

- No real model call. No provider in the repository reaches a network.
- No keys, tokens or vendor names in the repository or the bundle.
- No claim in the product that a real model answers. The label is
  'Demo model'.
- The web does not depend on `@payroll/mcp`.
- Render builds only `@payroll/web` and its dependencies.
  `@payroll/ai` has no dependencies, so it is safe in that build.
  `@payroll/mcp` is not part of it.
- The MCP server has no network listener, no login and no write path.
  It reads fictional demo data.

## Adding a real provider later

See `docs/guides/adding-a-real-provider.md`. The steps touch no screen:
implement `AiProvider`, register it, set `providerId` per client.

## Where things are

- Contract: `packages/ai/src/types.ts`, `packages/mcp/src/contract.ts`.
- Tests: `packages/ai/tests`, `packages/mcp/tests`,
  `apps/web/tests/unit/assist-ai-*.test.ts`,
  `apps/web/e2e/assist-ai.spec.ts`.
- Guard pieces and the MCP server: see `packages/ai/README.md` and
  `packages/mcp/README.md` for the file lists.
- Web side: `apps/web/src/assist/ai/contract.ts` (`AskAssistant`).

# @payroll/ai

The AI provider interface and its guards. No dependencies, no clock, no
network. Safe in a browser bundle.

There is no real model in this package or in the product. The one
provider today is the 'Demo model' in `apps/web/src/assist/ai`: it
answers offline from the documented rule table.

Design: `docs/specs/ai-provider-and-mcp.md`. Adding a real provider
later: `docs/guides/adding-a-real-provider.md`.

## Files

- `src/types.ts`: the contract. `AiProvider`, `AiRequest`,
  `AiResponse`, `RedactedText`, `AiSettings`, `AiAuditRecord`,
  `GuardCode`. Types only.
- `src/redact.ts`: `redact()` takes identifiers and amounts out of a
  question. `redactIdentifiers()` does identifiers only.
  `MAX_QUESTION_LENGTH` is 500.
- `src/mask.ts`: `MONEY_MASK`, `maskAmountsText()`, `replaceAmounts()`.
  Money in running text.
- `src/registry.ts`: `createRegistry()`. Providers by id. A duplicate
  id throws.
- `src/guard.ts`: `runGuarded()`. The whole pipeline.
- `src/audit.ts`: `auditRecordOf()`. One audit record, ids and flags
  only.
- `src/index.ts`: re-exports all of the above.

## The pipeline

`runGuarded(deps, input)` does, in order: switch, empty and length,
provider lookup, redaction, provider call, output filter, audit. It
never throws. A stop returns an `AiResponse` whose `path` is
`{ kind: "guard", code }`. The codes are `switched-off`, `empty`,
`too-long`, `unknown-provider` and `provider-failed`.

```ts
import { createRegistry, runGuarded, DEFAULT_AI_SETTINGS }
  from "@payroll/ai";
import type { AiProvider } from "@payroll/ai";

const echo: AiProvider = {
  info: { id: "demo-model", kind: "demo", calls: "none",
    label: { en: "Demo model", ar: "النموذج التجريبي" } },
  async answer(req) {
    // req.prompt is RedactedText: no email, phone, ID, IBAN or amount.
    return { path: { kind: "none" }, lines: [], records: [],
      steps: [], nearest: [] };
  },
};

const res = await runGuarded(
  { providers: createRegistry([echo]), settings: DEFAULT_AI_SETTINGS,
    on: "2026-10-27", audit: (r) => console.log(r) },
  { requestId: "r1", seat: "hr", lang: "en", hideAmounts: false,
    question: "Who is on leave?" },
);
res.guard.redactionTotal; // 0
```

- The IT seat is treated as if Hide amounts were on: money is masked
  and `guard.payBlocked` says so.
- `on` is the demo's date, passed in. The package reads no clock.
- `audit` gets one `AiAuditRecord` per question, also for a guard stop.
  It holds request id, date, seat, provider id, path kind, rule id,
  guard code, counts and flags. It never holds the question or any
  answer text. A throw inside `audit` is ignored.

Redaction on its own:

```ts
import { redact, maskAmountsText, MONEY_MASK } from "@payroll/ai";

const r = redact("Email a@b.ae about AED 12,500.00");
r.text;   // "Email [email] about [amount]" (a RedactedText)
r.counts; // { email: 1, amount: 1, ... }
maskAmountsText("Net 12,500.00"); // "Net AED ••••••"
```

## Tests

```
pnpm --filter @payroll/ai test
pnpm --filter @payroll/ai typecheck
```

Test files: `tests/redact.test.ts`, `tests/guard.test.ts`. The web side
is tested in `apps/web/tests/unit/assist-ai-*.test.ts` and
`apps/web/e2e/assist-ai.spec.ts`.

## Limits

- Redaction is pattern based. It cannot find a name in free text, so
  the rule for a real provider is still: do not send records.
- Money in text is found by shape. A short whole number in a sentence
  is not recognised (see the note at the top of `src/mask.ts`).
- Fictional data only.

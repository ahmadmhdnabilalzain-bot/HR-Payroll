# Task 27: ports wiring (30 Nov 2026)

Branch claude/build-ports-wiring, merged with build-crm-sales and
build-purchase (conflicts in registry lists, seats, e2e leak-route lists,
shards, contract registries resolved by union).

Built: kernel `effects` and `install` hooks (kernel/define.ts,
registry.ts, demo/state.tsx), the wiring module and four adapters
(see docs/specs/module-wiring-map.md), purchase journals in the ledger
hook, and tests `tests/unit/wiring-*.test.ts` (each port on and off).

Gates: see the LEDGER 24dq note and the last commit.

Decisions and findings:
- Purchase and payables: the supplier is not created from purchase data
  (purchase holds only a Payables supplier id); a hand-off to an unknown
  supplier is refused whole.
- Double posting found between stock's receipt movement and purchase's
  goods-received journal; fixed at the hook (ledger/books.ts).
- Stock port reads (`hasItem`, CRM stock advice) use module-level
  snapshots refreshed by effects; advice only, never used in a posting.

Remains: sales quote screen does not yet show free stock
(`stockForLine` exists); Arabic for no new screen strings (none added);
e2e not run for this task (no new screens).

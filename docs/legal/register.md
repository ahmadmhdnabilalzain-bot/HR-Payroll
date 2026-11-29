# Legal register (UAE only)

Purpose: one row per legal question. Neither Claude nor the advisor can certify
UAE law. A verdict is a consistency check of a ruling against the primary text
a research agent read, not legal advice. The "no compliance claim" screen rule
stays until counsel signs. Default gate when the text is silent or unread: build
behind a tenant flag that is OFF, and never show it to a client as lawful.

Verdicts: supported by the text read / text silent / conflicts with the text
read / needs counsel / not checked.
Labels (from the research notes): VERIFIED, SECONDARY, NOT FOUND.

| ID | Rule or question | Source and article | Label | Verdict | Gate |
|----|------------------|--------------------|-------|---------|------|
| L01 | Is a clock-in selfie biometric data (PDPL Art 1: "facial images ... which allows the identification or confirmation of the unique identification of the Data Subject")? | Federal Decree-Law 45/2021, definitions; docs/research/2026-11-26-pdpl-primary.md lines 99-103 | VERIFIED (text); application NOT FOUND | advisor decision (no lawyer, LEDGER 24t): conservative design. Purpose of a selfie check-in is to confirm who clocked in, which points toward biometric even with no matching; storing without matching is the lower-risk design | Off by default for real tenants; on for demo tenants; no face matching; explicit consent line; retention period mandatory |
| L02 | Does consent hold when the employer requires it? | PDPL Art 6(1): consent must be provable, clear, simple, in writing or electronically, easy to withdraw; "freely given" not in the text | VERIFIED (text); employee test NOT FOUND | advisor decision: do not make the photo mandatory; non-photo path always works | Treat as a risk: offer a non-photo alternative path (reason list, manager confirmation) so clock-in never depends on the photo |
| L03 | Is there a lawful basis for processing employee data without consent? | PDPL Art 4(8) employment obligations "to the extent permitted by such Laws", 4(9) contract; no general legitimate-interests basis | VERIFIED | text silent on photo and location capture at clock-in | Do not rely on 4(8) for the photo; consent plus necessity and minimisation (Art 5) |
| L04 | Retention | PDPL Art 5(7): not kept after the purpose is exhausted unless anonymised | VERIFIED | supported: tenant retention period mandatory | Enforce retention job (real backend) |
| D01 | Does reading a document by a third-party service move personal data out of the client's systems? | Finance spec 3.15 cites PDPL Arts 22 and 23 and the CBUAE outsourcing rules; not re-read for this slice | SECONDARY; application NOT FOUND | advisor decision (24t): conservative design | Service reader off for real tenants; demo reader only; contract note and retention period required to switch on |
| D02 | Employee identity documents sent to a reading service | PDPL Art 5 (minimisation), not re-read here | NOT FOUND | advisor decision: exclude | Identity documents excluded from the service by default; opened by HR and the person only |
| D03 | A decision made from automated reading | Not found in text read | NOT FOUND | advisor decision: a person always decides | Reading only drafts; a second person signs off; no automatic booking; no accuracy claim |
| D04 | Retention of read documents and their text | PDPL Art 5(7) (see L04) | VERIFIED (text) | supported | Demo: bytes never stored, "Remove this reading"; live: retention period mandatory, audit keeps the hash only |

# Independent review instructions

You are an independent reviewer. You change NO code and push no code.
No sub-agents. Do NOT use the send_message tool. No pull request.

Your brief gives: the branches (or commit ranges) to review, what each
claims to do, and your report file and branch.

## How to review

For each branch: `git fetch origin <branch>`; read its report under
docs/verification/; then read the WHOLE diff against its base
(`git diff <base>...origin/<branch>`), not only the report. Trust the
code, not the report.

Look for, in this order:

1. Security: a guard, role check, switch, sign-in step or masking rule
   made weaker; a page or action opened to a seat that could not open
   it before; money or personal data shown where it was hidden; an
   audit line removed; a private key or sign-in value copied into text
   or logs.
2. Tests made weaker: a test deleted, skipped or loosened; an
   expectation changed to something less specific; an allow-list or
   baseline entry added; `as any` or ts-ignore added.
3. Correctness: the change does not do what it claims; an obvious edge
   case is wrong (empty lists, the day not over, a switched-off
   feature, a second click, undo); state that is not cleared.
4. Figures: any change that could alter a money figure or a headline
   count on a default page.
5. Product rules: the word "approved" in text a user reads; a
   compliance or authority-acceptance claim; American spelling; a line
   over 80 characters; hover-only access.

For each finding give: severity (HIGH = must fix before merge or
release, MEDIUM = fix soon, LOW = note), file:line, what is wrong, a
concrete failure scenario, and the smallest fix. Do not pad: if a
branch is clean, say so in one line and say what you checked.

Where a finding depends on behaviour you can test cheaply, test it (run
the one unit test file, in the foreground) and say what you ran.

## Output

Report file as named in your brief, on your own branch created from the
first branch you review; commit ONLY that file. First line
`STATUS: DONE` or `STATUS: NOT DONE: <why>`. Then a table of findings
most severe first, then per-branch notes. Push at least every 20
minutes and as your last step.

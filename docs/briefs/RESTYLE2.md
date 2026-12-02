# Restyle, second wave (pages outside the first fourteen sessions)

Read docs/briefs/RESTYLE.md on this branch FIRST: every rule in it
applies (look only, text stays, kit only, tokens, tests, foreground
checks, one commit per folder, report format). This file adds what is
different for the second wave.

## Your base

    git fetch origin claude/join-final
    git checkout -B <your branch> origin/claude/join-final

Use the head of claude/join-final at the moment you start; write the
commit in your report.

## Your work list

An audit already classified every routed screen. Read its report:

    git fetch origin claude/design-audit
    git show origin/claude/design-audit:docs/verification/design-audit/REPORT.md

Find the sections for the folders you OWN (named in your brief). Each
row gives the page address, the component file, MIXED or OLD, and what
is old about it. Your job is to bring every screen in those sections to
NEW: page shell and header from the kit templates; cards, stat tiles,
tables, lists, forms, buttons, chips, tabs, empty states, sheets and
dialogs from the kit; the old private card and layout CSS removed.
"MIXED" pages already use some kit pieces: finish them, do not start
over. Screenshots of some of your screens are in the audit branch
under docs/verification/design-audit/shots/ : look at them.

Typical old leftovers to remove (seen on these pages): cards with a
dark outline instead of the kit card; black filled pills for a
selected sub-tab; underlined text used as tabs; ad-hoc stat boxes
instead of the kit stat tile; one-off button styles; old empty-state
blocks.

## Shared pieces are NOT yours

Do not edit anything under apps/web/src/shell, apps/web/src/ui (the
shared components and the kit itself), apps/web/src/nav, or the word
files of other modules. Other sessions own the top bar, rail, tab
strip, sign-in, command bar, toasts, sheets and the kit. If a kit
component lacks something you need, do not fork it: use the nearest
kit piece and note the gap in your report.

## Other sessions are changing behaviour in some of your files

Usability fixes are landing on claude/join-final while you work
(forms that start empty, declines that ask for a reason, letters with
one status, one attendance definition, new rail labels). So, BEFORE
you finish:

    git fetch origin claude/join-final
    git merge --no-ff origin/claude/join-final

Resolve conflicts yourself: keep THEIR behaviour (logic, state,
validation, new buttons and fields, wording) and YOUR look (kit
markup and CSS) for the same element. Never drop a field, button,
check or message that came from their side. Then re-run your checks.
If the merge is too large to resolve safely for a file, keep their
version of that file, restyle it again on top, and say so.

## Size

If your list is too long to finish, finish whole folders in the order
your brief gives and stop; say exactly which are done. A folder that
is finished and pushed is useful; a half-converted folder is not.

STATUS: NOT DONE: Arabic, dark theme and the pip detail screen are not verified or shot; no-dead-clicks has 10 failing checks on other screens; golden, leak-bank and the full unit suite were not run

Restyle r1b (perf/competency, perf/pip, perf/switches). Branch claude/restyle-r1b, base a8cfc09f.

| Screen (address) | File(s) | Kit template and components | Done |
|---|---|---|---|
| #/perf-extras (switches) | perf/switches/Switches.tsx, switches.module.css | Card, SectionHeader, StatusChip, PageHead, Empty | Yes |
| #/perf-pip (plans list) | perf/pip/PipList.tsx, pip.module.css | Card, Avatar, StatusChip, PageHead, Empty, Sheet | Yes |
| #/perf-pip/<id> (plan detail) | perf/pip/PipDetail.tsx | Card, SectionHeader, StatusChip, Avatar, PageHead, Button | Yes (not shot) |
| Plan panel on employee profile | perf/pip/PipPanel.tsx | Card, SectionHeader, StatusChip | Yes (lives on people/Profile.tsx, outside folder) |
| #/perf-competency (framework) | perf/competency/Framework.tsx, competency.module.css | Card, IconChip, RowLink, PageHead, Empty | Yes |
| #/perf-competency/<id> (detail) | perf/competency/Detail.tsx | Card (informational), SectionHeader, PageHead | Yes |
| #/perf-competency/<id>/edit, /new | perf/competency/Editor.tsx | Card (container), buttons from ui/Button | Yes (not shot) |
| #/perf-competency/assess | perf/competency/Assess.tsx | Card, SectionHeader, Avatar, table | Yes (not shot) |
| #/perf-competency/gaps | perf/competency/Gaps.tsx | Card, SectionHeader, Avatar, StatusChip | Yes |

Strings added: none. Strings changed: none.

Tests changed: none. Unit tests and e2e specs find content by role, label, text and data attributes, all kept.

Outside the folders (not edited):
- apps/web/src/tenant/NotOn.tsx: the "not on for your company" page PerfGate shows while a feature is off. Still the old look. Owner to restyle.

Gates (real exit codes):
- pnpm -r typecheck: exit 0 (0 errors)
- pnpm lines: exit 0 ("line length ok (max 80)")
- vitest, 14 perf and security unit files: exit 0, 192 tests passed
- e2e shard perf (desktop and phone, --workers=1): exit 0, 70 passed
- e2e shard phone-sideways: exit 0, 24 passed
- e2e shard nodead-clicks (desktop): exit 1, 195 passed and 10 failed. The failing checks are on people (1/2, 2/2), dedbasis/dimport/doc/docgaps/docread/einvoice, intel, leaveadv/loanask/mailmerge/me and parttime/payables/payelements screens, none on perf pages. The base commit's report already lists no-dead-clicks as not done, so these are probably pre-existing; I did not verify that on the base commit.

Not run: golden shard (golden text files untouched; the switches copy is unchanged), leak-bank-* shards, the full apps/web unit suite, the conformance command (no rows for these perf screens in ui-conformance.baseline.json, so no rows updated).

Screenshots (docs/design/visual-v2/restyle/r1b/, JPEG q70, each under 85 KB):
- perf-extras-1440x900.jpg, perf-extras-390x844.jpg
- perf-pip-1440x900.jpg, perf-pip-390x844.jpg (390 shows the empty plans state for the HR seat)
- perf-competency-1440x900.jpg, perf-competency-390x844.jpg
- perf-competency-detail-1440x900.jpg, perf-competency-detail-390x844.jpg
- perf-competency-gaps-1440x900.jpg, perf-competency-gaps-390x844.jpg

Looked at: perf-competency-gaps at 1440 and perf-extras and perf-pip at 390. The plan detail, Arabic and dark-theme views were not shot.

Judgement calls:
- Avatar shows initials as visible text. This is the kit's monogram; the initials are not in words.ts.
- The pip History list is not a Timeline, since Timeline needs date and title columns that would reshape the existing sentences.
- Competency Framework and the editor blocks have no SectionHeader (no visible block title existed, and a legend must stay a direct child of its fieldset).

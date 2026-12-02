import { decisionsFor } from "../demo/approvals";
import { isBlocking, openIssues, personOf }
  from "../demo/derive";
import { useRunApproval } from "../demo/actions";
import { useDemo } from "../demo/state";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { Card } from "../ui/kit/Card";
import { SectionHeader } from "../ui/kit/SectionHeader";
import { followHref } from "../ui/RowLink";
import s from "./WaitingList.module.css";

/** Rows on the phone's first screen. */
const ROWS = 3;

const KIND: Record<string, MessageKey> = {
  leave: "home.kindLeave", expense: "home.kindExpense",
  "pay-run": "home.kindPayRun", overtime: "people.lineOvertime",
};

interface Row {
  key: string;
  personId: string;
  name: string;
  what: string;
  open(): void;
}

/**
 * The phone's short list of what waits for the viewer, at most three
 * rows with faces: decisions that are theirs first, then the open
 * items they can act on (the ones that stop pay first). A row opens
 * its item further down Home. Nothing waiting: no list.
 */
export function WaitingList() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const me = personOf(data, state.role);
  // The pay run waits for the viewer only once nothing holds it back
  // (until then it is not sent: the same rule as the strip's card).
  const held = useRunApproval().blockedBy.length > 0;
  const decide: Row[] = decisionsFor(data, state)
    .filter((a) => a.checkerId === me && !(held && a.kind === "pay-run"))
    .map((a) => {
      const id = a.employeeId ?? a.makerId;
      return { key: a.id, personId: id,
        name: data.employee(id).name[lang],
        what: a.kind === "pay-run" ? t("home.kindPayRun")
          : `${t(KIND[a.kind] ?? "home.kindLeave")} · ${a.title[lang]}`,
        open: () => followHref(itemHref("decision", a.id)) };
    });
  const issues = state.role !== "hr" ? [] : openIssues(data, state)
    .filter((i) => i.employeeId !== null)
    .sort((a, b) => Number(isBlocking(b)) - Number(isBlocking(a)));
  const fix: Row[] = issues.map((i) => {
    const id = i.employeeId ?? "";
    return { key: i.id, personId: id, name: data.employee(id).name[lang],
      what: i.title[lang],
      open: () => followHref(itemHref("pay-issue", i.id)) };
  });
  const rows = [...decide, ...fix].slice(0, ROWS);
  if (rows.length === 0) return null;
  return (
    <Card as="section" labelledBy="waiting-you" pad="md" container
      className={s.box}>
      <SectionHeader id="waiting-you" title={t("home.waitingYou")} />
      <ul className={s.list}>
        {rows.map((r) => (
          <li key={r.key}>
            <button type="button" className={s.row} onClick={r.open}>
              <Avatar id={r.personId} name={data.employee(r.personId)
                .name.en} />
              <span className={s.text}>
                <span className={s.name}>{r.name}</span>
                <span className={s.what}>{r.what}</span>
              </span>
              <Icon name="chevronEnd" size={18} />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

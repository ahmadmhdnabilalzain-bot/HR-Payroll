import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { endOf, rowsOf, startBlock, statusText } from "./model";
import s from "./resign.module.css";

/**
 * A person's resignation in a line, for the profile: "Resignation
 * submitted" (or "accepted") with the last working day. Nothing for
 * a person with none. Read from the same rows as every other screen.
 */
export function ResignBadge(p: { id: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const e = endOf(data, state, p.id);
  if (e === null) return null;
  return (
    <a className={s.status} href={hrefOf("resign", e.id)}>
      <StatusChip tone={e.word === "accepted" ? "positive" : "attention"}>
        {e.word === "accepted" ? t("resign.statusAccepted")
          : t("resign.statusSubmitted")}</StatusChip>
      <span>{t("resign.lastDayOn", { day: formatDate(e.lastDay, lang) })}
      </span>
    </a>
  );
}

/** The word for the People list pill, or null. */
export function useResignWord(): (id: string) => string | null {
  const { t } = useLocale();
  const { data, state } = useDemo();
  return (id) => {
    const e = endOf(data, state, id);
    return e === null ? null : e.word === "accepted"
      ? t("resign.statusAccepted") : t("resign.statusSubmitted");
  };
}

/**
 * The card in "Request something": the way to resign, with where the
 * person's own resignation stands once sent.
 */
export function ResignCard() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const own = rowsOf(data, state).find((r) => r.employeeId === me &&
    r.source === "employee");
  const open = startBlock(data, state, me) === null;
  return (
    <Card as="section" labelledBy="ask-g-resign" pad="md" container>
      <SectionHeader level={2} id="ask-g-resign"
        title={t("resign.groupTitle")} />
      <ul className={s.list}>
        <li>
          <Card variant="flat" pad="md"
            href={hrefOf("resign", open || own === undefined ? "new"
              : own.id)}>
            <span className={s.cardBody}>
              <span className={s.cardName}>{t("resign.cardName")}</span>
              <span className={s.muted}>{t("resign.cardText")}</span>
              <span className={s.muted}>{own === undefined
                ? t("resign.cardRoute") : statusText(data, own, t)}</span>
            </span>
          </Card>
        </li>
      </ul>
    </Card>
  );
}

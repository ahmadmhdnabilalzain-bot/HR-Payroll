import { useId } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../i18n/format";
import { Button } from "../ui/Button";
import {
  Card,
  SectionHeader,
  StatTile,
  StatusChip,
  type KitTone,
} from "../ui/kit";
import { Money } from "../ui/Money";
import { Empty } from "../ui/templates";
import { filsOf } from "./amount";
import {
  hasLive,
  isOpen,
  yearOf,
} from "./catalogue";
import { isEligible, personTotal, type BenefitRecord } from "./model";
import s from "./benefits.module.css";
import { type BenWordKey, useBenWords } from "./words";

const STATUS_KEY: Record<BenefitRecord["status"], BenWordKey> = {
  requested: "stRequested", "signed-off": "stSigned",
  declined: "stDeclined", ended: "stEnded",
};
const STATUS_TONE: Record<BenefitRecord["status"], KitTone> = {
  requested: "attention", "signed-off": "positive",
  declined: "critical", ended: "neutral",
};

/**
 * The benefits panel of one person's record (People > Benefits). Shows
 * the person's records, what they may request at their grade, and this
 * year's total. Actions need `canEdit`: HR and the General manager.
 */
export function PersonBenefits(p: { id: string; canEdit: boolean }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const w = useBenWords();
  const recordId = useId();
  const availId = useId();
  const today = data.people.asOf;
  const x = data.people.person(p.id);
  if (x === null) return null;
  const who = x.name.en;
  const grade = data.grades.of(p.id)?.grade ?? null;
  const mine = state.benRecords.filter((r) => r.employeeId === p.id);
  const open = grade === null ? [] : state.benItems.filter((i) =>
    isOpen(i, today) && isEligible(i, grade) &&
    !hasLive(state.benRecords, p.id, i.code));
  const total = personTotal(state.benRecords, state.benItems, p.id,
    yearOf(today));
  const ro = !p.canEdit || state.readOnly;
  const name = (code: string): string => {
    const i = state.benItems.find((x2) => x2.code === code);
    return i === undefined ? code : lang === "ar" ? i.nameAr : i.name;
  };
  const enName = (code: string): string =>
    state.benItems.find((x2) => x2.code === code)?.name ?? code;
  return (
    <div>
      <p className={s.meta}>{w("pbLede")}</p>
      <Card as="section" labelledBy={recordId} container pad="md">
        <SectionHeader id={recordId} level={3} title={w("pbOnRecord")} />
        {grade === null && <p className={s.meta}>{w("pbNoGrade")}</p>}
        {mine.length === 0 ? <Empty compact title={w("pbNone")} /> : (
          <ul className={s.list}>
            {mine.map((r) => (
              <li key={r.id} className={s.row}>
                <span className={s.rowText}>
                  <strong>{name(r.code)}</strong>
                  <span className={s.meta}>
                    <StatusChip tone={STATUS_TONE[r.status]}>
                      {w(STATUS_KEY[r.status])}</StatusChip> · {w(
                      "range", { start: formatDate(r.start, lang),
                        end: r.end === null ? w("endOpen") : formatDate(r.end,
                          lang) })}
                  </span>
                </span>
                <span className={s.rowActions}>
                  {r.status === "requested" && (<>
                    <Button variant="primary" disabled={ro}
                      onClick={() => dispatch({ type: "ben-decide",
                        recordId: r.id, outcome: "signed-off",
                        benefitName: enName(r.code), personName: who,
                        by: state.role, on: today })}>{w("pbSignOff")}</Button>
                    <Button variant="secondary" disabled={ro}
                      onClick={() => dispatch({ type: "ben-decide",
                        recordId: r.id, outcome: "declined",
                        benefitName: enName(r.code), personName: who,
                        by: state.role, on: today })}>{w("pbDecline")}</Button>
                  </>)}
                  {r.status === "signed-off" && (
                    <Button variant="secondary" disabled={ro}
                      onClick={() => dispatch({ type: "ben-end-record",
                        recordId: r.id, benefitName: enName(r.code),
                        personName: who, by: state.role, on: today })}>
                      {w("pbEndRecord")}</Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card as="section" labelledBy={availId} container pad="md">
        <SectionHeader id={availId} level={3} title={w("pbAvailable")} />
        {open.length === 0 ? <Empty compact title={w("pbNoneOpen")} /> : (
          <ul className={s.list}>
            {open.map((i) => (
              <li key={i.id} className={s.row}>
                <span className={s.rowText}>
                  {lang === "ar" ? i.nameAr : i.name}
                </span>
                <Button variant="secondary" disabled={ro}
                  onClick={() => dispatch({ type: "ben-request",
                    itemId: i.id, benefitName: i.name, employeeId: p.id,
                    personName: who, grade: grade ?? 0, by: state.role,
                    on: today })}>{w("pbRequest")}</Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <div className={s.stats}>
        <StatTile flat label={w("pbTotal")}
          value={<Money value={filsOf(total)} size="md" />} />
      </div>
    </div>
  );
}

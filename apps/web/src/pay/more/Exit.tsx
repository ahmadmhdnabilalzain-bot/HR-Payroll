import { useState } from "react";
import { settlementLabel, settlementTotal } from "../../demo/figures";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { sessionExits } from "../../resign/exits";
import { LeaverTab, settlementHref } from "../../resign/Leaving";
import { useLife } from "../../resign/life-words";
import { acceptedRows } from "../../resign/model";
import { useDemo } from "../../demo/state";
import { itemsNow } from "../../people/moves/view";
import { Checklist } from "../../people/moves/Checklist";
import { Settlement } from "../../people/moves/Settlement";
import { SettleDocPanel } from "../../exitdocs/Panel";
import { DifcPanel } from "../../settle-difc/Lines";
import { useDifc } from "../../settle-difc/use";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { FilterList, RecordTabs } from "../../ui/templates";
import { usePay } from "../load";
import { NotFound, Status } from "../parts";
import s from "../pay.module.css";
import { usePayMore } from "./load";
import type { PayMoreSource } from "./source";

type Flow = PayMoreSource["exits"][number];
const LIST = hrefOf("pay-run", "more", "exit");

/**
 * R34: people leaving, each with one flow from resignation to pay.
 * People whose resignation was accepted in the session (resign/) join
 * the seeded leaver; they have no checklist or settlement figure yet.
 */
export function ExitList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const seeded = usePayMore().exits;
  const exits = [...seeded, ...sessionExits(data, state, seeded)];
  return (
    <FilterList title={t("swPay.exitTitle")} lede={t("swPay.exitLede")}
      rows={exits} rowKey={(x) => x.employeeId}
      searchText={(x) => x.name}
      rowHref={(x) => hrefOf("pay-run", "more", "exit", x.employeeId)}
      columns={[
        { key: "who", label: t("swPay.shPerson"), render: (x) => x.name },
        { key: "last", label: t("swPay.setLastDay"),
          render: (x) => x.lastDay },
        { key: "chk", label: t("swPay.exitToCheck"), end: true, render: (x) =>
          t("swPay.exitNToCheck", { count:
            x.flags.filter((f) => f.word === "Check").length }) },
      ]}
      empty={t("swPay.exitEmpty")} />
  );
}

/** One person's exit: steps, flags and the settlement. */
export function ExitRecord(p: { id: string }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const seeded = usePayMore().exits;
  const flow = [...seeded, ...sessionExits(data, state, seeded)]
    .find((x) => x.employeeId === p.id);
  if (flow === undefined) {
    return <NotFound what={t("swPay.exitNoun")}
      back={{ label: t("swPay.exitTitle"), href: LIST }} />;
  }
  return <Flow flow={flow} />;
}

function Flags(p: { flow: Flow }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const l = data.moves.leavers().find((x) => x.employeeId ===
    p.flow.employeeId);
  const open = l === undefined ? [] : itemsNow(l.id, l.items, state)
    .filter((x) => x.state !== "done");
  return (
    <Card variant="flat" pad="none" informational>
      <ul className={s.list} aria-label={t("swPay.exitFlags")}>
        {open.length > 0 && (
          <li className={s.row}>
            <span className={s.rowText}>{t("swPay.exitStepsOpen")}
              <small>{open.map((x) => x.item.label).join("; ")}</small>
            </span>
            <span className={s.rowEnd}>
              <Status tone="check">{t("swPay.exitCheck")}</Status>
            </span>
          </li>
        )}
        {p.flow.flags.map((f) => (
          <li key={f.id} className={s.row}>
            <span className={s.rowText}>{f.title}
              <small>{f.text}</small>
              {f.basis !== null && <small>{t("swPay.exitReading",
                { basis: f.basis })}</small>}
            </span>
            <span className={s.rowEnd}>
              <Status tone={f.word === "Check" ? "check" : "neutral"}>
                {f.word === "Check" ? t("swPay.exitCheck") : f.word}</Status>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Flow(p: { flow: Flow }) {
  const f = p.flow;
  const pay = usePay();
  const { data, state } = useDemo();
  const settlement = pay.settlements.find((x) => x.employeeId ===
    f.employeeId);
  const l = data.moves.leavers().find((x) => x.employeeId === f.employeeId);
  const [tab, setTab] = useState("steps");
  const onRecord = l !== undefined;
  const mine = onRecord ? undefined : acceptedRows(data, state)
    .find((x) => x.employeeId === f.employeeId);
  const { t } = useLocale();
  const life = useLife();
  const dz = useDifc(f.employeeId);
  return (
    <RecordTabs title={f.name} lede={`${f.jobText}. ${f.noticeText}.`}
      back={{ label: t("swPay.exitTitle"), href: LIST }} tab={tab}
      onTab={setTab}
      actions={onRecord ? (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("pay-run", "settlements", f.employeeId)}>
          {t("swPay.exitOpenSettlement")}
        </a>
      ) : mine === undefined ? undefined : (
        <a className={`${b.btn} ${b.primary}`} href={settlementHref(mine)}>
          {life.openSettlement}
        </a>
      )}
      stats={[
        { label: t("swPay.setLastDay"), value: f.lastDay },
        { label: t("swPay.setPayBy"), value: f.payBy },
        { label: settlementLabel(state, f.employeeId),
          value: settlement === undefined
          ? t("swPay.setNotWorked") : <Money value={dz.total(
            settlementTotal(settlement.total, state, f.employeeId))}
            size="lg" /> },
      ]}
      tabs={[
        { id: "steps", label: t("swPay.revSteps"), render: () => l === undefined
          ? mine === undefined
            ? <p className={s.muted}>{t("resign.noSteps")}</p>
            : <LeaverTab row={mine} />
          : <Checklist listId={l.id} items={l.items} subject={f.name} /> },
        { id: "flags", label: t("swPay.exitToCheck"),
          render: () => <><Flags flow={f} />
            <DifcPanel employeeId={f.employeeId} /></> },
        ...(l === undefined ? [] : [{ id: "settlement",
          label: t("swPay.setNounCap"),
          render: () => <Settlement leaver={l} /> }]),
        ...(settlement === undefined ? [] : [{ id: "settle-doc",
          label: t("exitdoc.tab"), render: () => (
            <SettleDocPanel settlement={settlement} />) }]),
      ]} />
  );
}

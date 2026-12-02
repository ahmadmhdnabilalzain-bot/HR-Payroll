import { SendNotice } from "./notice/SendNotice";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { RowDeclineDecision } from "./RowDeclineDecision";
import { personOf } from "../demo/derive";
import { useGoesIntoText } from "../hrflags/GoesInto";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import {
  FilterList,
  KeyValues,
  RecordTabs,
} from "../ui/templates";
import { dayMonth, whoIs } from "./derive";
import { usePay } from "./load";
import { NotFound, Status } from "./parts";
import type { FineChoice, FineDecision } from "./pay-state";
import g from "./v2Group.module.css";
import s from "./pay.module.css";
import type { FineView } from "./types";

const LIST = hrefOf("pay-run", "fines");
const CHOICE: Record<FineChoice, MessageKey> = {
  bank: "swPay.finChoiceBank", recover: "swPay.finChoiceRecover",
};

function FineStatus(p: { d: FineDecision | undefined }) {
  const { t } = useLocale();
  return p.d === undefined
    ? <Status tone="check">{t("swPay.finToDecide")}</Status>
    : <Status tone="done">{t(CHOICE[p.d.choice])}</Status>;
}

/** Who pays a fine, on its row: the same buttons as the record. */
function FineRow(p: { f: FineView }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const toast = useToast();
  const d = state.fineDecisions[p.f.id];
  const goes = useGoesIntoText();
  const by = personOf(data, state.role);
  const on = data.payCalendar().asOf;
  const bank = (): void => {
    dispatch({ type: "fine-decide", id: p.f.id,
      decision: { choice: "bank", by, on } });
    toast.show(t("swPay.finNotedBank"),
      () => dispatch({ type: "fine-undo", id: p.f.id }));
  };
  const recover = (reason: string): void => {
    dispatch({ type: "fine-decide", id: p.f.id,
      decision: { choice: "recover", reason, by, on } });
    toast.show(t("swPay.finNotedRecover", { goes }),
      () => dispatch({ type: "fine-undo", id: p.f.id }));
  };
  return (
    <RowDeclineDecision open={d === undefined} mine
      yes={{ label: t("swPay.finCompanyPays"), run: bank }}
      decline={{ label: t("swPay.finRecover"), submit: t("paydecline.submit"),
        title: t("paydecline.fineTitle"), onDecline: recover }}
      undo={() => dispatch({ type: "fine-undo", id: p.f.id })} />
  );
}

/** R24: traffic fines on company cars, waiting for a decision. */
export function Fines() {
  const { state } = useDemo();
  const { t } = useLocale();
  const pay = usePay();
  const d = state.fineDecisions;
  return (
    <FilterList title={t("swPay.finTitle")} lede={t("swPay.finLede")}
      rows={pay.fines} rowKey={(f) => f.id}
      searchText={(f) => `${f.name} ${f.offence}`}
      rowHref={(f) => hrefOf("pay-run", "fines", f.id)}
      rowActions={(f) => <FineRow f={f} />}
      avatar={(f) => ({ id: f.employeeId, name: f.name })}
      segments={[
        { id: "open", label: t("swPay.finToDecide"), match: (f) =>
          d[f.id] === undefined },
        { id: "all", label: t("swPay.shAll"), match: () => true },
      ]}
      columns={[
        { key: "who", label: t("swPay.finDriver"), render: (f) => f.name },
        { key: "what", label: t("swPay.finOffence"), render: (f) => f.offence },
        { key: "on", label: t("swPay.shDate"), render: (f) => f.date },
        { key: "amt", label: t("swPay.shAmount"), end: true, render: (f) =>
          <Money value={f.amount} size="sm" /> },
        { key: "st", label: t("swPay.shStatus"), render: (f) =>
          <FineStatus d={d[f.id]} /> },
      ]}
      empty={t("swPay.finEmpty")} />
  );
}

export function FineRecord(p: { id: string }) {
  const pay = usePay();
  const { t } = useLocale();
  const f = pay.fines.find((x) => x.id === p.id);
  if (f === undefined) {
    return <NotFound what={t("swPay.finNoun")}
      back={{ label: t("swPay.finTitle"), href: LIST }} />;
  }
  return <FinePage f={f} />;
}

function FinePage(p: { f: FineView }) {
  const f = p.f;
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const d = state.fineDecisions[f.id];
  const goes = useGoesIntoText();
  const by = personOf(data, state.role);
  const on = data.payCalendar().asOf;
  const bank = (): void => {
    dispatch({ type: "fine-decide", id: f.id,
      decision: { choice: "bank", by, on } });
    toast.show(t("swPay.finNotedBank"),
      () => dispatch({ type: "fine-undo", id: f.id }));
  };
  const recover = (reason: string): void => {
    dispatch({ type: "fine-decide", id: f.id,
      decision: { choice: "recover", reason, by, on } });
    toast.show(t("swPay.finNotedRecover", { goes }),
      () => dispatch({ type: "fine-undo", id: f.id }));
  };
  return (
    <RecordTabs title={f.name}
      lede={t(d?.choice === "recover" ? "swPay.finLedeGoes"
        : "swPay.finLedeOne", { offence: f.offence, date: f.date, goes })}
      back={{ label: t("swPay.finTitle"), href: LIST }}
      actions={(
        <>
          <SendNotice kind="fine" subject={`${f.name}: ${f.offence}`}
            href={hrefOf("pay-run", "fines", f.id)} />
          {d === undefined ? (
            <>
              <DeclineControl label={t(CHOICE.recover)}
                className={`${b.btn} ${b.secondary}`}
                title={t("paydecline.fineTitle")}
                submitLabel={t("paydecline.submit")} onDecline={recover} />
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={bank}>
                {t(CHOICE.bank)}</button>
            </>
          ) : (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "fine-undo", id: f.id })}>
              {t("swPay.partsTakeBackDecision")}</button>
          )}
          <DeclineReason reason={d?.choice === "recover" ? d.reason : null}
            className={s.muted} />
        </>
      )}
      stats={[
        { label: t("swPay.shAmount"),
          value: <Money value={f.amount} size="lg" /> },
      ]}
      tabs={[{ id: "details", label: t("swPay.shDetails"), render: () => (
        <Card variant="flat" pad="md">
        <div className={g.stack}>
          <KeyValues items={[
            { label: t("swPay.shStatus"), value: <FineStatus d={d} /> },
            { label: t("swPay.finNumber"), value: f.number },
            { label: t("swPay.shDate"), value: f.date },
            { label: t("swPay.finDriver"), value: f.name },
            ...(d === undefined ? [] : [{ label: t("swPay.finDecided"),
              value: t("swPay.finDecidedValue", { choice: t(CHOICE[d.choice]),
                who: whoIs(data, d.by), date: dayMonth(d.on, lang) }) }]),
          ]} />
          <p className={g.note}>{f.recoveryNote}</p>
          <p className={g.note}>{f.numberNote}.</p>
        </div>
        </Card>
      ) }]} />
  );
}

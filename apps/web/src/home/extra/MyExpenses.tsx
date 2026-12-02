import { useState } from "react";
import { useGoesIntoText } from "../../hrflags/GoesInto";
import { fils, type Fils } from "@payroll/engine";
import { DropBar } from "../../docread/DropDocument";
import { askHref, askRows, chainFor, claimRouteText, stepsFor }
  from "../../asks/model";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { parseAmountInput } from "../../i18n/amount-input";
import { useLocale } from "../../i18n/LocaleProvider";
import { dayText } from "../../people/words";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { useMaskText } from "../../ui/mask";
import { Card, StatusChip, type KitTone } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { ApprovalForm, FilterList } from "../../ui/templates";
import e from "./extra.module.css";
import a from "./after.module.css";
import { fill, X } from "./words";
import { customRoute, customRouteText } from "../../workflow/asks-hook";
import { MileageClaimButton } from "../../mileage";

const W = X.claim;

type Now = "waiting" | "agreed" | "declined" | "closed";
const TONE: Record<Now, KitTone> = { waiting: "attention", agreed: "positive",
  declined: "neutral", closed: "neutral" };

interface Row {
  id: string;
  title: string;
  date: string;
  amount: Fils;
  now: Now;
  /** The status as words ("Step 1 of 3: Waiting for Arjun Menon"). */
  word: string;
  href: string | null;
}

/**
 * E08, My expenses: the claims the viewer made. A new claim follows the
 * who-signs table (line manager, then HR, then the General manager
 * above the limit): nobody picks who signs, the form says where it
 * goes, and the request tracker shows each step after sending. Claims
 * sent before this keep their one decision on Home.
 */
export function MyExpenses() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const mask = useMaskText();
  const goes = useGoesIntoText();
  const [open, setOpen] = useState(false);
  const me = personFor(data, state.role);
  const myName = data.people.person(me)?.name.en ?? "";
  const nameOf = (id: string): string => data.people.person(id)?.name.en
    ?? id;
  const nowOf = (id: string): Now => {
    const v = state.decided[id];
    return v === undefined ? "waiting" : v === "approve" ? "agreed"
      : "declined";
  };
  const asked = askRows(state).filter((a) => a.type === "expense" &&
    a.employeeId === me && a.claim !== undefined);
  const rows: Row[] = [
    ...asked.map((a): Row => {
      const st = a.progress.state;
      return { id: a.id, title: a.claim!.note === "" ? a.claim!.kind
        : `${a.claim!.kind}, ${a.claim!.note}`, date: a.claim!.date,
      amount: a.claim!.amount, href: askHref(data, state, a),
      now: st === "waiting" || st === "returned" ? "waiting"
        : st === "ready" ? "agreed" : st === "declined" ? "declined"
          : "closed",
      word: st === "ready" ? "Signed off, repaid with the next pay run"
        : a.stepText === "" ? a.statusText
          : `${a.stepText}: ${a.statusText}` };
    }),
    ...data.approvalsInbox().filter((a) => a.kind === "expense" &&
      a.employeeId === me).map((a): Row => ({ id: a.id, title: a.title.en,
      date: a.requestedOn, amount: a.amountFils ?? fils(0n),
      now: nowOf(a.id), href: null, word: nowOf(a.id) === "waiting"
        ? fill(W.waiting, { name: nameOf(a.checkerId) })
        : nowOf(a.id) === "agreed" ? W.agreed : W.declined })),
  ];
  // A claim prepared from a document: the form opens with it filled in.
  const pending = state.drafts.find((d) => d.target === "expense" &&
    d.state === "draft" && d.by === me);
  const pv = pending?.values ?? {};
  const chain = chainFor(data, state, "expense", me);
  // A custom route (Setup, Workflow builder) replaces the fixed chain
  // only while it is switched on; otherwise nothing here changes.
  const routeText = customRouteText(data, state, "expense", me) ??
    claimRouteText(chain);
  return (
    <>
      {pending !== undefined && !open && (
        <Card container pad="md">
          <p className={e.note} role="status">
            {t("swMisc.homeClaimReady")} <button type="button"
              className={`${b.btn} ${b.secondary}`}
              onClick={() => setOpen(true)}>
              {t("swMisc.homeOpenClaim")}</button></p>
        </Card>)}
      <FilterList title={W.title} lede={W.lede} rows={rows}
        rowKey={(r) => r.id} searchText={(r) => r.title}
        segments={[
          { id: "all", label: W.all, match: () => true },
          { id: "open", label: W.open, match: (r) => r.now === "waiting" },
          { id: "closed", label: W.closed, match: (r) =>
            r.now !== "waiting" },
        ]}
        rowHref={(r) => r.href ?? undefined}
        actions={(
          <>
            <MileageClaimButton />
            <button type="button" className={`${b.btn} ${b.primary} ${e.tap}`}
              onClick={() => setOpen(true)}>{W.add}</button>
          </>)}
        columns={[
          { key: "c", label: W.title, render: (r) => (
            <span className={e.name}>
              <span>{r.title}</span>
              <span className={e.sub}>{dayText(r.date, "en")}</span>
            </span>) },
          { key: "a", label: W.amount, end: true, render: (r) =>
            <Money value={r.amount} size="sm" /> },
          { key: "s", label: W.status, render: (r) => (
            <StatusChip tone={TONE[r.now]} quiet>{r.word}</StatusChip>) },
        ]}
        empty={W.empty} />
      {/* The receipt reader is a secondary action, collapsed by default:
          the claim above is the main one. */}
      <div className={a.after}>
      <details>
        <summary className={`${b.btn} ${b.secondary}`}>
          {t("swMisc.homeFromReceipt")}</summary>
        <DropBar target="expense" />
      </details>
      </div>
      {open && (
        <ApprovalForm open title={W.form} maker={myName}
          checker="" route={`${mask(routeText)} ${goes}`}
          submitLabel={W.submit} onClose={() => setOpen(false)}
          fields={[
            { key: "kind", label: W.kind, kind: "select", required: true,
              initial: data.more.expenseKinds.includes(pv.docType ?? "")
                ? pv.docType ?? "" : "",
              options: [{ value: "", label: W.chooseKind },
                ...data.more.expenseKinds.map((k) => ({ value: k,
                  label: k }))] },
            { key: "date", label: W.date, kind: "date", required: true,
              initial: pv.issueDate ?? data.people.asOf },
            { key: "amount", label: W.amount, kind: "text", required: true,
              money: true, initial: (pv.total ?? "").replace(/,/g, ""),
              help: W.limitHelp },
            { key: "vat", label: W.vat, kind: "text", money: true,
              initial: (pv.vat ?? "").replace(/,/g, ""),
              help: W.vatHelp },
            { key: "note", label: W.note, kind: "textarea",
              initial: pending === undefined ? "" : [pv.supplier, pv.number]
                .filter((x) => x !== undefined && x !== "").join(", "),
              help: W.receiptHelp },
          ]}
          onSubmit={(v) => {
            let amount: bigint;
            try { amount = parseAmountInput(v["amount"] ?? ""); } catch {
              return W.badAmount;
            }
            // The VAT shown on the receipt, only when the person enters
            // it: it is never worked out here (LEDGER 24bn).
            let vat = 0n;
            const vatText = (v["vat"] ?? "").trim();
            if (vatText !== "") {
              try { vat = parseAmountInput(vatText); } catch {
                return W.badVat;
              }
              if (vat > amount) return W.badVat;
            }
            const input = { kind: v["kind"] ?? "", date: v["date"] ?? "",
              amount, note: (v["note"] ?? "").trim() };
            const err = data.more.checkClaim(input);
            if (err !== null) return err;
            const custom = customRoute(data, state, "expense", me, amount);
            const sent = custom === null ? data.signing.chain("expense", me,
              stepsFor(data, state, "expense"), amount)
              : { steps: custom.chain, workingDays: custom.workingDays,
                warnings: custom.route.warnings };
            if (sent.steps.length === 0) return sent.warnings[0] ?? W.noRoute;
            dispatch({ type: "ask-new", draft: { templateId: "expense-claim",
              name: t("swMisc.homeExpenseClaim"), body: "", letterhead: "plain",
              showsPay: false, type: "expense", employeeId: me, choices: {},
              addressee: "", chain: sent.steps,
              workingDays: sent.workingDays, sentOn: data.signing.asOf,
              by: me, role: state.role, claim: { kind: input.kind,
                date: input.date, amount: fils(amount),
                note: input.note,
                ...(vat > 0n ? { vat: fils(vat) } : {}) },
              ...(custom === null ? {} : { wf: custom.route }) } });
            if (pending !== undefined) {
              dispatch({ type: "docread-handover", draftId: pending.id,
                ref: null });
            }
            toast.show(`${fill(W.sent, { name: sent.steps[0]!.name })} ` +
              goes);
            return null;
          }} />)}
    </>
  );
}

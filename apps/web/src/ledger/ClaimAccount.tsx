import { resolveExpenseMap, type Fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { KeyValues } from "../ui/templates";
import { useAcct } from "./bits";
import { categoryName, categoryOfLabel } from "./claims";
import { overridesFor } from "./mapLog";
import { useSay, type WordKey } from "./words";
import s from "./ledger.module.css";

/**
 * On an expense claim's page: the ledger account its category names,
 * the VAT code it starts on and the VAT shown on the receipt, which is
 * held (never decided here). HR and the General manager see it; the IT
 * manager and everyone else see nothing, as with the rest of the ledger.
 *
 * `claimId` is the id the ledger knows the claim by (claims.ts);
 * `signedOff` is true once the last signer has signed it off.
 */
export function ClaimAccount(p: { claimId: string; label: string;
  vat: Fils | null; signedOff: boolean; earlier?: boolean }) {
  const { data: d, state } = useDemo();
  const say = useSay();
  const acct = useAcct();
  const { lang } = useLocale();
  if (state.role !== "hr" && state.role !== "gm") return null;
  const code = categoryOfLabel(p.label);
  const e = resolveExpenseMap(code, d.payCalendar().asOf,
    overridesFor(state.ledgerLog, p.signedOff ? p.claimId : null));
  const vat = p.vat;
  const unmapped = e.findings.some((f) => f.code === "CATEGORY_NOT_MAPPED");
  const status = p.earlier === true ? say("cl.earlier") : p.signedOff
    ? say("cl.posted") : say("cl.waiting");
  return (
    <Card as="section" ariaLabel={say("cl.title")} pad="lg">
    <div className={s.stack}>
      <h2 className={s.h2}>{say("cl.title")}</h2>
      <KeyValues items={[
        { label: say("cl.category"), value: categoryName(code, lang) ??
          p.label },
        { label: say("cl.account"), value: acct(e.account) },
        { label: say("cl.vatCode"), value: e.vat === "none"
          ? say("em.vat.none") : say(`em.vat.${e.vat}` as WordKey) },
        { label: say("cl.vat"), value: vat !== null && vat > 0n
          ? <><Money value={vat} size="sm" /> {say("cl.vatHeld")}</>
          : say("cl.vatNone") },
        { label: say("j.status"), value: p.signedOff && p.earlier !== true
          ? <a className={s.link} href={hrefOf("ledger", "journals",
            `auto:claim:${p.claimId}`)}>{status}</a> : status },
      ]} />
      {unmapped && <p className={s.note}>{say("cl.noEntry")}</p>}
      <p className={s.note}>{say("cl.confirm")}{" "}
        <a className={s.link} href={hrefOf("ledger", "expense-map")}>
          {say("cl.map")}</a></p>
    </div>
    </Card>
  );
}

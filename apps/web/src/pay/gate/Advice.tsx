import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { formatDate, formatList } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { useCellMoney as useMoney } from "./cell-money";
import {
  PayrollBank,
  payrollBank,
  SalaryFile,
  salaryFile,
} from "../../tenant/say";

/**
 * R12: the payment advice behind the salary file, one line per person,
 * to print. It reads the file's own lines, so its total is the Pay
 * step's. A salary held by choice is out of the file and named below.
 */
export function Advice() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const { m } = useMoney();
  const d = useRunDetail();
  const f = d.file;
  const held = new Map(state.salaryHolds.map((h) => [h.employeeId, h]));
  const onHold = d.people.filter((p) => held.has(p.id) && !p.inFile)
    .map((p) => p.name);
  const out = d.people.filter((p) => !p.inFile && !held.has(p.id))
    .map((p) => p.name);
  const dated = formatDate(f.dated, lang);
  const rows = f.records.map((r) => {
    return [r.name, r.account, m(r.total), dated, "Pay"];
  });
  const heldCount = onHold.length;
  return (
    <ReportPage title={`${SalaryFile()} list`}
      period={`October 2026, file ${f.fileName}, to ${f.bank}`}
      figure={{ label: `${f.people} people in the ${salaryFile()}`,
        value: <Money value={f.total} size="lg" tween={false} /> }}
      columns={[{ label: "Person" }, { label: "Account (IBAN)" },
        { label: "Amount", end: true }, { label: "Value date" },
        { label: "Advice" }]}
      rows={rows} csvName="salary-file-list-2026-10.csv"
      note={[`Each line is the ${salaryFile()}'s own line, so the total ` +
        "is the file's.", out.length === 0 ? "" : `${formatList(out, lang)} ` +
        `${out.length === 1 ? "is" : "are"} not in the file: no IBAN ` +
        "that passes its check yet.",
      heldCount === 0 ? "" : `${formatList(onHold, lang)} ` +
        `${heldCount === 1 ? "is" : "are"} on hold by choice and not in ` +
        `the ${salaryFile()}; release the hold to pay.`,
      `${PayrollBank()} checks the file again on upload.`]
        .filter((x) => x !== "").join(" ")} />
  );
}

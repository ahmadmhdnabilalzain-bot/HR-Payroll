import { useMemo } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { usePension } from "../../pension/use";
import { runOfTenant } from "../../pension/source";
import { Money } from "../../ui/Money";
import { PageHead, ReportPage } from "../../ui/templates";
import { useReportCrumbs } from "../fmt";
import { dewsTable, pensionTable, type Table } from "./tables";
import { useWords } from "./words";

/** Both settings' empty state: a plain line and no figure. */
function Off(p: { title: string; line: string }) {
  const crumbs = useReportCrumbs();
  return (
    <div>
      <PageHead title={p.title} crumbs={crumbs} />
      <p>{p.line}</p>
    </div>
  );
}

function Page(p: { title: string; t: Table; figure: string; csv: string }) {
  const crumbs = useReportCrumbs();
  return (
    <ReportPage title={p.title} period={p.t.period} crumbs={crumbs}
      figure={{ label: p.figure,
        value: <Money value={p.t.figure} size="lg" tween={false} /> }}
      columns={p.t.columns} rows={p.t.rows} total={p.t.total}
      note={p.t.note} csvName={p.csv} />
  );
}

/** X-pension: UAE nationals' GPSSA contributions, as we read them. */
export function PensionContributionsScreen() {
  const { lang } = useLocale();
  const say = useWords();
  const v = usePension();
  const t = useMemo(() => pensionTable(v, lang), [v, lang]);
  if (t.off) return <Off title={say("p.title")} line={t.note} />;
  return <Page title={say("p.title")} t={t} figure={say("p.figure")}
    csv={`pension-contributions-${v.year}-${String(v.month)
      .padStart(2, "0")}.csv`} />;
}

/** DEWS statement: DIFC employer contributions, as we read them. */
export function DewsStatementScreen() {
  const { lang } = useLocale();
  const say = useWords();
  const v = usePension();
  const t = useMemo(() => {
    const day = new Map(runOfTenant().people.map((x) =>
      [x.employeeId, x.input.employee.joiningDate]));
    return dewsTable(v, lang, (id) => day.get(id) ?? "-");
  }, [v, lang]);
  if (t.off) return <Off title={say("d.title")} line={t.note} />;
  return <Page title={say("d.title")} t={t} figure={say("d.figure")}
    csv={`dews-statement-${v.year}-${String(v.month)
      .padStart(2, "0")}.csv`} />;
}

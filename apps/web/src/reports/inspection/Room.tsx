import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { FilterList, PageHead } from "../../ui/templates";
import { DownloadPdf } from "../../pdf";
import { PackBody, packPdf } from "./Pack";
import { RemediesList } from "./Remedies";
import type { AuditData } from "./data";
import { useLivePack } from "./live";
import { useAuditData } from "./load";
import s from "./audit.module.css";

type View = { page: string; month: string };

/** The month's evidence as an official PDF (the auditor's copy). */
function PackDownload(p: { pack: AuditData["packs"][string];
  month: string }) {
  const live = useLivePack(p.pack, p.month);
  const { t } = useLocale();
  return (
    <div className={s.gate}>
      <DownloadPdf menu={false} doc={() => packPdf(live, t)} />
    </div>
  );
}

/**
 * The auditor's view, as a preview. The demo has no auditor sign-in,
 * so a person acting as the auditor opens pages here; each page opened
 * is written to the view log under the auditor's name. Read only.
 */
export function Room() {
  const d = useAuditData();
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const g = state.auditorGrant;
  const [view, setView] = useState<View | null>(null);
  const status = g === null ? null : state.auditorEnded !== null ? "ended"
    : d.status(g.fromIso, g.toIso);
  if (g === null || status !== "active") {
    return (
      <div className={s.page}>
        <PageHead title={t("swReports.ipAuditorView")}
          back={{ label: t("swReports.ipTitle"),
            href: hrefOf("reports", "inspection") }} />
        <div className={s.gate}>
          <p role="status">{g === null ? t("swReports.rmNoAuditor")
            : status === "ended" ? t("swReports.rmEnded")
              : status === "expired" ? t("swReports.rmExpired")
                : t("swReports.rmNotStarted")}{" "}
            {t("swReports.rmSees")}</p>
          <a className={`${b.btn} ${b.primary} ${s.tap}`}
            href={hrefOf("setup", "auditor")}>
            {t("swReports.rmOpenAccess")}</a>
        </div>
      </div>
    );
  }
  const open = (page: string, month: string): void => {
    const monthLabel = d.months.find((m) => m.key === month)?.label ?? "";
    const label = d.pages.find((x) => x.id === page)?.label ?? page;
    dispatch({ type: "auditor-view", page, by: g.name, on: d.asOfText,
      label: page === "pack" ? `${label}, ${monthLabel}` : label });
    setView({ page, month });
  };
  const at = view ?? null;
  return (
    <div className={s.page}>
      <PageHead title={t("swReports.ipAuditorView")}
        back={{ label: t("swReports.ipTitle"),
          href: hrefOf("reports", "inspection") }}
        lede={t("swReports.rmRoomLede", { name: g.name, firm: g.firm,
          date: d.dateText(g.toIso) })} />
      {at === null ? (
        <div className={s.gate}>
          <p>{t("swReports.rmChoose")}</p>
          <ul className={s.choices}>
            {d.pages.map((x, i) => (
              <li key={x.id}>
                <button type="button" className={`${b.btn} ${
                  i === 0 ? b.primary : b.secondary} ${s.tap}`}
                onClick={() => open(x.id, d.months.at(-1)!.key)}>
                  {t("swReports.rmOpenPage",
                    { page: x.label.toLowerCase() })}</button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <ul className={s.months} aria-label={t("swReports.rmPages")}>
            {d.pages.map((x) => (
              <li key={x.id}>
                <button type="button" className={`${s.month} ${s.tap}`}
                  aria-pressed={at.page === x.id}
                  onClick={() => open(x.id, at.month)}>{x.label}</button>
              </li>
            ))}
          </ul>
          {at.page === "pack" && (
            <>
              <ul className={s.months} aria-label={t("swReports.shMonth")}>
                {d.months.map((m) => (
                  <li key={m.key}>
                    <button type="button" className={`${s.month} ${s.tap}`}
                      aria-pressed={at.month === m.key}
                      onClick={() => open("pack", m.key)}>{m.label}</button>
                  </li>
                ))}
              </ul>
              <PackDownload pack={d.packs[at.month]!} month={at.month} />
              <PackBody pack={d.packs[at.month]!} month={at.month} />
            </>
          )}
          {at.page === "errors" && <RemediesList d={d} />}
          {at.page === "trail" && (
            <FilterList title={t("swReports.shAuditTrail")}
              lede={t("swReports.rmTrailLede")}
              rows={d.trail} rowKey={(r) => r.id}
              pdf={(shown) => ({ kind: "list",
                title: t("swReports.shAuditTrail"),
                subtitle: t("swReports.rmTrailPdfSub",
                  { name: g.name, firm: g.firm }),
                landscape: true, sections: [{ table: {
                  columns: [t("swReports.shWhatHappened"),
                    t("swReports.shWho"), t("swReports.shWhen")],
                  rows: shown.map((r) => [r.summary, r.who, r.when]),
                  align: ["start", "start", "end"] } }] })}
              searchText={(r) => `${r.who} ${r.action} ${r.summary}`}
              columns={[{ key: "w", label: t("swReports.shWhatHappened"),
                render: (r) => r.summary },
              { key: "u", label: t("swReports.shWho"),
                render: (r) => r.who },
              { key: "t", label: t("swReports.shWhen"), end: true,
                render: (r) => r.when }]}
              empty={t("swReports.rmNoEntries")} />
          )}
        </>
      )}
    </div>
  );
}

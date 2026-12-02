import { Suspense } from "react";
import { hrefOf, parseHash } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { canSee } from "../../demo/time-off";
import { mayOpen } from "../../nav/registry";
import { grantOf, seatOf, type GrantId } from "../../nav/seats";
import { useReportsSource } from "../../reports/load";
import { Card, SectionHeader } from "../../ui/kit";
import { Board } from "../board/Board";
import { seatAreas, seatBoards } from "./model";
import s from "./seat.module.css";

/** The audit trail's size and whether its chain checks out. */
function AuditLine() {
  const { state } = useDemo();
  const { t } = useLocale();
  const reports = useReportsSource();
  const trail = reports.auditWith(state.auditAdded);
  const chain = state.auditCheck ?? trail.verify(null);
  const open = mayOpen(seatOf(state), { section: "reports",
    rest: ["audit"] });
  return (
    <p className={s.line}>
      {open ? <a href={hrefOf("reports", "audit")}>
        {t("swMisc.seatAuditTrail")}</a> : t("swMisc.seatAuditTrail")}
      {`: ${t("swMisc.seatEntries", { count: trail.rows.length })}; ` +
        (chain.ok ? t("swMisc.seatChainOk")
          : t("swMisc.seatChainBroken", { entry: String(chain.brokenAt) }))}
    </p>
  );
}

function Opens(p: { grant: GrantId }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const g = grantOf(p.grant);
  const areas = seatAreas(data, state, p.grant);
  return (
    <Card as="section" container pad="md" className={s.opens}
      ariaLabel={`${g.label.en}: what it opens`}>
      <SectionHeader level={3} title={t("swMisc.seatOpens")} />
      <p className={s.meta}>{g.job}</p>
      {areas.length === 0 ? (
        <p className={s.meta}>{t("swMisc.seatNoPage")}</p>
      ) : (
        <ul className={s.areas}>
          {areas.map((a) => (
            <li key={a.id}><a href={a.href}>{a.label}</a></li>
          ))}
        </ul>
      )}
      <p className={s.meta}>
        {`Data: ${g.data.join(", ")}. ` +
          (g.pay === "none" ? "No pay." : "Company totals, never one " +
            "person's salary.")}
      </p>
    </Card>
  );
}

/**
 * Above the person's own pay day and leave: one board per seat held.
 * A tile's link that the seat cannot open is dropped (never a dead end).
 */
export function SeatBoards() {
  const { data, state } = useDemo();
  if (state.seatGrants.length === 0) return null;
  const seat = seatOf(state);
  // A person's profile is a page the route guard lets a seat reach, but
  // the profile itself is outside the view of a seat that does not see
  // that person (a PRO coordinator opening a visa case's employee).
  const open = (h: string | null | undefined): string | null => {
    if (h == null) return null;
    const r = parseHash(h);
    if (!mayOpen(seat, r)) return null;
    const who = r.section === "people" ? r.rest[0] : undefined;
    return who !== undefined && data.people.person(who) !== null &&
      !canSee(data, state, who) ? null : h;
  };
  return (
    <div className={s.wrap}>
      {seatBoards(data, state).map((b) => (
        <div key={b.grant} className={s.seat}>
          {b.tiles.length > 0 && (
            <Board id={`seat-${b.grant}`} title={b.title}
              tiles={b.tiles.map((t) => ({ ...t, href: open(t.href),
                worstHref: open(t.worstHref) }))} />
          )}
          {b.tiles.length === 0 && (
            <SectionHeader level={2} title={b.title} />
          )}
          {(b.grant === "compliance_officer" ||
            b.grant === "auditor_readonly") && (
            <Suspense fallback={null}><AuditLine /></Suspense>
          )}
          <Opens grant={b.grant} />
        </div>
      ))}
    </div>
  );
}

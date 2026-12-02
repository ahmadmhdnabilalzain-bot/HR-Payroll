import { useState } from "react";
import { useDemo } from "../demo/state";
import {
  annualNow,
  personFor,
  requestRows,
  usedHalves,
  leaveIds,
  ownLeaveOnly,
} from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { useRoll } from "../people/useRoll";
import { dayCountText, dayCountVars, dayVars } from "../people/words";
import b from "../ui/button.module.css";
import type { ViewProps } from "../views";
import { RequestSheet } from "./RequestSheet";
import { Requests } from "./Requests";
import { TeamCalendar } from "./TeamCalendar";
import p from "../people/page.module.css";
import { Footnote } from "../components/explain";
import { PageHead } from "../ui/templates";
import { hrefOf } from "../demo/route";
import { SectionHeader, StatTile } from "../ui/kit";
import { ShieldCheck, Wallet, Plane } from "../ui/kit/icons";
import v from "./TimeOffV2.module.css";

/**
 * Time off: your balance, the requests you may see (yours, your
 * team's, or everyone's), and who is off. One primary action.
 */
export function TimeOff(_p: ViewProps) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const me = personFor(data, state.role);
  const who = data.people.person(me);
  const lead = ownLeaveOnly(state)
    ? t("timeoff.leadMine", { name: who?.name[lang].split(" ")[0] ?? "" })
    : state.role === "manager" ? t("timeoff.leadTeam")
      : t("timeoff.leadAll");
  return (
    <div className={`${p.page} ${p.headed}`}>
      <PageHead title={t("timeoff.title")} lede={lead} actions={(
        <div className={v.requestSlot}>
          <button type="button" className={`${b.btn} ${b.primary} ${p.tall}`}
            onClick={() => setOpen(true)}>{t("timeoff.request")}</button>
        </div>
      )} />
      <div className={v.stack}>
        <Balances id={me} />
        <Requests fresh={fresh} />
        {leaveIds(data, state).length > 1 && <TeamCalendar />}
      </div>
      <RequestSheet open={open} onClose={() => setOpen(false)}
        onSent={(id) => setFresh(id)} />
      <Footnote />
    </div>
  );
}

function Balances(q: { id: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const rows = requestRows(data, state);
  const bal = annualNow(data, state, q.id);
  const sick = usedHalves(rows, q.id, "lt-sick");
  const unpaid = usedHalves(rows, q.id, "lt-unpaid");
  const d = (h: number): string => dayCountText(h / 2, t, lang);
  // Days left roll with GSAP when a request or decision moves them.
  const whole = bal !== null && Number.isInteger(bal.availableDays * 2);
  const rolled = useRoll(whole ? (bal?.availableDays ?? 0) * 2 : 0);
  const href = hrefOf("me", "leave");
  return (
    <section className={v.band} aria-labelledby="bal-title">
      <SectionHeader level={2} id="bal-title" title={t("timeoff.balances")} />
      <div className={v.balances}>
        <StatTile href={href} icon={Plane} label={t("timeoff.annual")}
          value={bal === null ? t("timeoff.notJoined")
            : whole ? t("timeoff.annualLeft", dayVars(rolled, lang))
              : t("timeoff.annualLeft", dayCountVars(bal.availableDays,
                lang))}
          sub={bal === null ? undefined : (bal.basis ??
            t("timeoff.annualMade", {
              accrued: d(bal.accruedHalves), taken: d(bal.takenHalves),
              pending: d(bal.pendingHalves) }))} />
        <StatTile href={href} icon={ShieldCheck} label={t("timeoff.sick")}
          value={t("timeoff.sickUsed", dayVars(sick, lang))}
          sub={t("timeoff.sickNote")} />
        <StatTile href={href} icon={Wallet} label={t("timeoff.unpaid")}
          value={t("timeoff.unpaidUsed", dayVars(unpaid, lang))}
          sub={t("timeoff.unpaidNote")} />
      </div>
    </section>
  );
}

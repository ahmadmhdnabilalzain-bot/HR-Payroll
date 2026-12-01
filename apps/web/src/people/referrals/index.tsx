import { lazy, Suspense } from "react";
import s from "./referrals.module.css";

/**
 * `#/people/moves/referrals`: the referral and agency ledger (P22).
 * Moves' guard (HR and the General manager) runs before this.
 */
const Screen = lazy(() => import("./Referrals")
  .then((m) => ({ default: m.Referrals })));

export function ReferralsPage() {
  return (
    <Suspense fallback={<p className={s.loading}>Loading…</p>}>
      <Screen />
    </Suspense>
  );
}

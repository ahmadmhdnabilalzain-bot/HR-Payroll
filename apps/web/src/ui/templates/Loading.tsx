import { Pending } from "../ProgressLine";
import { Skeleton, SkeletonGroup, SkeletonTable } from "../Skeleton";
import l from "./Loading.module.css";
import m from "./motion.module.css";
import s from "./templates.module.css";

/**
 * Loading, for a lazy chunk or data still on its way: the layout of
 * the page it stands in for (a 28 title, a 17 line, a table at the
 * density's row height) in the shared Skeleton, never a blank and
 * never a spinner. It shows within 100 ms (after a 60 ms grace so a
 * cached chunk does not flash it). Screen readers hear `label` once.
 * `page` (the default) sets it in the page column; false when it
 * already sits inside one.
 */
export function Loading(p: { label: string; rows?: number;
  page?: boolean }) {
  const rows = Math.max(1, Math.min(p.rows ?? 4, 8));
  const bones = (
    <SkeletonGroup label={p.label} className={m["skeleton"] ?? ""}>
      <Pending />
      <Skeleton type={28} width="min(320px, 60%)" />
      <Skeleton type={17} width="min(440px, 80%)" />
      <SkeletonTable rows={rows} widths={["34%", "18%", "22%", "14%"]}
        numeric={[3]} />
    </SkeletonGroup>
  );
  if (p.page === false) return bones;
  return (
    <div className={s["page"]}>
      <div className={l["card"]}>{bones}</div>
    </div>
  );
}

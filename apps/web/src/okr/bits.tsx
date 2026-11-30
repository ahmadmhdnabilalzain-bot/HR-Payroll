import { useLocale } from "../i18n/LocaleProvider";
import { okrHref } from "./parts";
import { useOkr } from "./store";
import s from "./okr.module.css";

/** The cycles as links: the open ones first, then the closed ones. */
export function CycleBar(p: { current: string; to?: (id: string) => string }) {
  const { t } = useLocale();
  const { view } = useOkr();
  const href = p.to ?? ((id: string) => okrHref("cycle", id));
  const order = [...view.cycles].sort((a, b) =>
    (a.state === "open" ? 0 : 1) - (b.state === "open" ? 0 : 1) ||
    b.start.localeCompare(a.start));
  return (
    <nav aria-label={t("swOkrOps.okrCyclesAria")}>
      <ul className={s.cycles}>
        {order.map((c) => (
          <li key={c.id}>
            <a className={s.cycleLink} href={href(c.id)}
              aria-current={c.id === p.current ? "page" : undefined}>
              {c.label}
              <span className={s.meta} style={{ color: "inherit" }}>
                {c.state === "open" ? t("swOkrOps.okrCycleOpen")
                  : t("swOkrOps.okrCycleClosed")}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A row of figures: a label under each number. */
export function Strip(p: { items: readonly (readonly [string, number |
  string])[] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <li key={label} className={s.stat}>
          <span className={`${s.statValue} tabular`}>{value}</span>
          <span className={s.statLabel}>{label}</span>
        </li>
      ))}
    </ul>
  );
}

import { useRef, useState, type ReactNode } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { hrefOf, useRoute } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { StatusPill, type StatusTone } from "../ui/templates";
import type { Ctx as ExplainCtx } from "./explain";
import type { Problem } from "./check";
import type { Health } from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

export const lhref = (...rest: string[]): string =>
  hrefOf("learning", ...rest);

/** The context every explanation is built in. */
export function useExplainCtx(subject: string): ExplainCtx {
  const { t, lang } = useLocale();
  const { view } = useLearning();
  return { t, lang, view, subject };
}

/** The sub-navigation: the pages of Learning this role may open. */
export function LearnNav() {
  const { t } = useLocale();
  const { viewer } = useLearning();
  const at = useRoute().rest[0] ?? "";
  const office = viewer.role === "hr" || viewer.role === "gm";
  const lead = office || viewer.role === "manager";
  const items: [string, MessageKey, string][] = lead ? [
    ["", office ? "learning.navOverview" : "learning.navTeam", ""],
    ["catalogue", "learning.navCatalogue", "catalogue"],
    ["paths", "learning.navPaths", "paths"],
    ["review", "learning.navReview", "review"],
    ["expiring", "learning.navExpiring", "expiring"],
    ["certificates", "learning.navCerts", "certificates"],
    ["reports", "learning.navReports", "reports"],
    ["mine", "learning.navMine", "mine"]] : [
    ["mine", "learning.navMine", "mine"],
    ["catalogue", "learning.navCatalogue", "catalogue"],
    ["paths", "learning.navPaths", "paths"],
    ["certificates", "learning.navCerts", "certificates"]];
  return (
    <nav aria-label={t("learning.navLabel")}>
      <ul className={s.nav}>
        {items.map(([key, label, path]) => (
          <li key={label + key}>
            <a className={s.navLink} href={path === "" ? lhref()
              : lhref(path)} aria-current={at === key ||
              (key === "catalogue" && at === "course") ||
              (key === "paths" && at === "path") ||
              (key === "" && (at === "person" || at === "assign"))
              ? "page" : undefined}>{t(label)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

export interface Fig { label: string; value: string | number;
  explain?: Explanation | undefined;
  /** The page that holds the people or rows the figure counts. */
  href?: string | undefined }

/**
 * A row of figures. A figure with `href` opens the page behind it (the
 * whole figure is the link); a figure with `explain` opens its working
 * in the explain drawer. A figure with neither only informs.
 */
export function Strip(p: { items: readonly Fig[] }) {
  return (
    <ul className={s.strip}>
      {p.items.map((f) => (
        <Card as="li" key={f.label} variant="flat" pad="sm">
          {f.href !== undefined ? (
            <a className={s.figLink} href={f.href}>
              <span className={`${s.statValue} tabular`}>{f.value}</span>
              <span className={s.statLabel}>{f.label}</span>
            </a>
          ) : (
            <>
              <Explainable explanation={f.explain}>
                <span className={`${s.statValue} tabular`}>{f.value}</span>
              </Explainable>
              <span className={s.statLabel}>{f.label}</span>
            </>
          )}
        </Card>))}
    </ul>
  );
}

const TONE: Record<Health, StatusTone> = { valid: "done", expiring: "warn",
  expired: "stop", review: "neutral", overdue: "stop", open: "neutral" };

export function HealthPill(p: { h: Health }) {
  const { t } = useLocale();
  return <StatusPill tone={TONE[p.h]}>{t(`learning.h_${p.h}`)}
  </StatusPill>;
}

export function Bar(p: { pct: number; label: string }) {
  return (
    <span className={s.bar} role="img" aria-label={p.label}>
      <span style={{ inlineSize: `${String(p.pct)}%` }} />
    </span>
  );
}

/** A refusal, in words, where the person is looking. */
export function Refusal(p: { problem: Problem | null }) {
  const { t } = useLocale();
  if (p.problem === null) return null;
  return <p className={s.error} role="alert">{t(p.problem.key,
    p.problem.vars)}</p>;
}

/** Choose a file for proof or a certificate. Only the file's name is
 * kept (the demo uploads nothing); a sample document stands in. */
export function ProofPicker(p: { name: string; onName(n: string): void;
  label: string; sample: string }) {
  const { t } = useLocale();
  const ref = useRef<HTMLInputElement>(null);
  const [id] = useState(() => `proof-${p.sample}`);
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{p.label}</label>
      <input id={id} ref={ref} type="file" className={s.input}
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={(e) => p.onName(e.target.files?.[0]?.name ?? "")} />
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            if (ref.current !== null) ref.current.value = "";
            p.onName(p.sample);
          }}>{t("learning.useSample")}</button>
        <span className={s.muted} data-testid="proof-name">
          {p.name === "" ? t("learning.noFile")
            : t("learning.fileChosen", { name: p.name })}</span>
      </div>
    </div>
  );
}

export function Section(p: { id: string; title: string;
  children: ReactNode }) {
  return (
    <Card as="section" labelledBy={p.id} pad="md">
      <SectionHeader level={2} id={p.id} title={p.title} />
      {p.children}
    </Card>
  );
}

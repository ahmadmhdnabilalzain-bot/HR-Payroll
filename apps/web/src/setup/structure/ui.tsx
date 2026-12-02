import { useId, type ReactNode } from "react";
import { Loading as Skeleton, PageHead } from "../../ui/templates";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import s from "./structure.module.css";

export type Tone = "ok" | "warn" | "danger" | "none";

/** The row tone, mapped onto the kit's status tones. */
const KIT_TONE: Record<Tone, KitTone> = {
  ok: "positive", warn: "attention", danger: "critical", none: "neutral",
};

/** Status is an icon and a word, never colour alone (kit StatusChip). */
export function Status(p: { tone: Tone; children: ReactNode }) {
  return (
    <StatusChip tone={KIT_TONE[p.tone]} quiet>{p.children}</StatusChip>
  );
}

export interface RowSpec {
  key: string;
  title: ReactNode;
  help?: ReactNode;
  value?: ReactNode;
}

/**
 * An information list on a kit card (informational: no row opens
 * anything). With `title` it is a titled card with its heading.
 */
export function Rows(p: { label: string; rows: RowSpec[];
  empty?: string; title?: string }) {
  const { t } = useLocale();
  const headId = useId();
  const titled = p.title !== undefined;
  if (p.rows.length === 0) {
    return (
      <Card informational pad="md">
        <p className={s.note}>{p.empty ?? t("swSetup.stNothing")}</p>
      </Card>
    );
  }
  return (
    <Card as={titled ? "section" : "div"} informational pad="none"
      labelledBy={titled ? headId : undefined}>
      {p.title !== undefined && (
        <div className={s.head}>
          <SectionHeader id={headId} title={p.title} />
        </div>
      )}
      <ul className={s.list} aria-label={p.label}>
        {p.rows.map((r) => (
          <li key={r.key} className={s.row}>
            <span className={s.text}>
              <span>{r.title}</span>
              {r.help !== undefined && <small>{r.help}</small>}
            </span>
            {r.value !== undefined && (
              <span className={s.value}>{r.value}</span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Loading() {
  const { t } = useLocale();
  return <Skeleton label={t("reports.loading")} page={false} />;
}

/** IT opens Setup but never sees anyone's pay (DEMO.md, WP10). */
export function useMaySeePay(): boolean {
  return useDemo().state.role !== "it";
}

export function NotFound(p: { back: string; label: string }) {
  const { t } = useLocale();
  return (
    <PageHead title={t("swSetup.stNotFound")}
      lede={t("swSetup.stNotFoundLede")}
      back={{ label: p.label, href: p.back }} />
  );
}

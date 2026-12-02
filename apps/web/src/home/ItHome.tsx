import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { formatDayMonth, formatLongDay, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import {
  Card, ProgressBar, SectionHeader, StatTile, StatusChip,
} from "../ui/kit";
import type { KitTone } from "../ui/kit";
import {
  IdCard, ListChecks, ShieldCheck, Wrench,
} from "../ui/kit/icons";
import { useToast } from "../ui/Toast";
import { Inbox } from "./inbox/Inbox";
import { areaHref } from "./inbox/model";
import s from "./Self.module.css";
import it from "./ItHome.module.css";

/** The words the IT Home adds (English; the rest are inbox.* keys). */
const W = {
  tiles: "Access and connections",
  failing: "failing",
  of: "of {n}",
  reviewLabel: "Last access review",
  reviewSub: "{checked} users checked, {narrowed} role narrowed",
  keysLabel: "API keys", keysUnit: "read only",
  importUnit: "rows ready",
  importSub: "{warn} to review, {err} to fix",
  chainTitle: "Audit chain",
  chainSub: "Every entry carries a fingerprint of the one before it, so " +
    "an entry changed after the fact shows at once.",
  notChecked: "Not checked yet",
  checkedAgain: "Audit chain checked again.",
  open: "Open",
};

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

type Tone = "bad" | "good" | "wait";

/** The kit tone of each check state: a word and an icon, never colour. */
const TONE: Record<Tone, KitTone> = { bad: "critical", good: "positive",
  wait: "neutral" };

/** A link that is absent when the role may not open the area. */
const hrefOrNone = (h: string | null): string | undefined =>
  h ?? undefined;

/**
 * A tile with no link (the role may not open its area) is information
 * only: it carries data-static, which the dead-click check reads as "no
 * control expected".
 */
const infoIfNoLink = (href: string | undefined): { "data-static"?: "" } =>
  href === undefined ? { "data-static": "" } : {};

/** A figure, large, with its unit beside it. */
function Figure(p: { figure: string; unit?: string | undefined }) {
  return (
    <>
      <span className="tabular">{p.figure}</span>
      {p.unit !== undefined && <span className={it.unit}>{p.unit}</span>}
    </>
  );
}

/** The chain's words: they open the audit trail when the role may. */
function ChainText(p: { href: string | null; children: ReactNode }) {
  return p.href === null ? <div className={it.chainText}>{p.children}</div>
    : <a className={`${it.chainText} ${it.chainLink}`} href={p.href}>
      {p.children}</a>;
}

/**
 * The IT manager's Home: four tiles (connections, the last access
 * review, API keys, the import from the old system), then the audit
 * chain with its one action, the check, and its state in words: not
 * checked yet, every entry matches, or where it breaks. No company pay.
 */
export function ItHome() {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  // The same check as the Audit trail page and the IT dashboard.
  const chain = state.auditCheck;
  const o = data.home.it();
  const c = { data, state };
  const failing = o.hooks.filter((h) => h.status === "failing");
  const imp = o.importSummary;
  const key = o.keys[0];
  const chainState: { tone: Tone; word: string } = chain === null
    ? { tone: "wait", word: W.notChecked }
    : chain.ok ? { tone: "good", word: t("inbox.itChainOk",
      { count: chain.checked }) }
      : { tone: "bad", word: t("inbox.itChainBroken",
        { at: chain.brokenAt ?? 0 }) };
  const importFigure = `${formatNumber(imp.ready, lang)} ` +
    fill(W.of, { n: formatNumber(imp.rows, lang) });
  return (
    <div className={s.page}>
      <header className={s.lead}>
        <p className={s.date}>
          {t("home.dateLine", { date: formatLongDay(data.payCalendar().asOf,
            lang), company: data.companyName[lang] })}
        </p>
        <h1 key={failing.length} className={s.sentence}>
          {failing.length === 0 ? t("inbox.itTitle") : failing.length === 1
            ? t("inbox.itFailingOne") : t("inbox.itFailing", {
              count: failing.length })}
        </h1>
      </header>
      <ul className={it.tiles} aria-label={W.tiles}>
        <li className={it.tile}
          {...infoIfNoLink(hrefOrNone(areaHref(c, "setup.hooks")))}>
          <StatTile icon={Wrench} label={t("inbox.itConnections")}
            value={<Figure figure={formatNumber(failing.length, lang)}
              unit={`${fill(W.of, { n: o.hooks.length })} ${W.failing}`} />}
            href={hrefOrNone(areaHref(c, "setup.hooks"))} />
          {/* The hooks sit outside the tile's link, as before, so the
            link's name stays the label and the figure. */}
          <span className={it.hooks}>
            {o.hooks.map((h) => (
              <span key={h.id} className={it.hook}>
                <StatusChip quiet tone={h.status === "failing"
                  ? TONE.bad : TONE.good}>
                  {h.status === "failing" ? t("inbox.hookFailing")
                    : t("inbox.hookWorking")}</StatusChip>
                <span className={it.hookName}>{h.name}</span>
              </span>
            ))}
          </span>
        </li>
        <li className={it.tile}
          {...infoIfNoLink(hrefOrNone(areaHref(c, "setup.review")))}>
          <StatTile icon={ShieldCheck} label={W.reviewLabel}
            value={<Figure figure={formatDayMonth(o.review.on, lang)} />}
            sub={fill(W.reviewSub, { checked: o.review.checked,
              narrowed: o.review.narrowed })}
            href={hrefOrNone(areaHref(c, "setup.review"))} />
        </li>
        <li className={it.tile}
          {...infoIfNoLink(hrefOrNone(areaHref(c, "setup.keys")))}>
          <StatTile icon={IdCard} label={W.keysLabel}
            value={<Figure figure={formatNumber(o.keys.length, lang)}
              unit={W.keysUnit} />}
            sub={key === undefined ? undefined
              : t("inbox.itKeyUsed", { when: key.lastUsedText })}
            href={hrefOrNone(areaHref(c, "setup.keys"))} />
        </li>
        <li className={it.tile}
          {...infoIfNoLink(hrefOrNone(areaHref(c, "setup.import")))}>
          <StatTile icon={ListChecks} label={t("inbox.itImport")}
            value={<Figure figure={importFigure} unit={W.importUnit} />}
            sub={(
              <>
                <span className={it.bar}>
                  <ProgressBar label={importFigure} max={imp.rows}
                    value={imp.ready} />
                </span>
                <span>{fill(W.importSub, { warn: imp.warnings,
                  err: imp.errors })}</span>
              </>
            )}
            href={hrefOrNone(areaHref(c, "setup.import"))} />
        </li>
      </ul>
      <Card as="section" container pad="md" labelledBy="it-chain"
        className={it.chain}>
        <SectionHeader id="it-chain" level={2} title={W.chainTitle} />
        <div className={it.chainRow}>
          <ChainText href={areaHref(c, "reports.audit")}>
            <p className={it.figure}>
              <span className="tabular">
                {formatNumber(o.auditCount + state.auditAdded.length, lang)}
              </span>
              <span className={it.unit}>
                {t("inbox.itAuditBig", { count: o.auditCount +
                state.auditAdded.length })
                  .replace(/^\S+\s/, "")}</span>
            </p>
            <p className={it.state} role="status">
              <StatusChip tone={TONE[chainState.tone]}>
                {chainState.word}</StatusChip>
            </p>
            <p className={it.sub}>{W.chainSub}</p>
          </ChainText>
          <button type="button"
            className={`${b.btn} ${b.primary} ${b.large} ${it.check}`}
            onClick={() => {
              const r = o.verifyChain(state.auditAdded, state.auditTampered);
              dispatch({ type: "audit-check", result: r });
              // Said again even when nothing changed: it did check.
              toast.show(W.checkedAgain);
            }}>
            {chain === null ? t("inbox.itCheck") : t("inbox.itCheckAgain")}
          </button>
        </div>
      </Card>
      <Inbox />
    </div>
  );
}

import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Empty, Guide, PageFoot, PageHead, StatusPill, type StatusTone }
  from "../ui/templates";
import { mayRun, shownOn, visibleCases, type Shown }
  from "./model";
import type { Suspension } from "./state";
import { useS } from "./text";
import { CAT_KEY, STATUS_KEY } from "./words";
import s from "./suspension.module.css";

export const TONE: Record<Shown, StatusTone> = { open: "warn",
  suspended: "stop", signed: "stop", starts: "warn", declined: "neutral",
  "taken-back": "neutral", lifted: "done" };

/** `#/suspension`: HR's and the General manager's list. */
export function SuspensionList() {
  const x = useS();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const today = data.people.asOf;
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const all = visibleCases(data, state);
  const open = all.filter((k) => k.status === "open");
  const live = all.filter((k) => k.status === "signed");
  const past = all.filter((k) => k.status !== "open" &&
    k.status !== "signed");
  const block = (title: string, rows: Suspension[], id: string) => (
    <Card as="section" labelledBy={`sl-${id}`} pad="md" className={s.block}>
      <SectionHeader level={2} id={`sl-${id}`} title={title} />
      {rows.length === 0 ? <Empty compact title={x("none")} /> : (
        <ul className={s.list} data-testid={id}>
          {rows.map((k) => (
            <li key={k.id} className={s.line}>
              <a href={hrefOf("suspension", k.id)}>
                {`${nm(k.employeeId)} · ${k.reference}`}</a>
              <span className={s.lineEnd}>
                {`${x(CAT_KEY[k.category])} · ${formatDate(k.start,
                  lang)}`}</span>
              <StatusPill tone={TONE[shownOn(k, today)]}>
                {x(STATUS_KEY[shownOn(k, today)])}</StatusPill>
            </li>))}
        </ul>)}
    </Card>);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="sl-h">
      <PageHead id="sl-h" title={x("title")} lede={x("lede")}
        actions={(
          <>
            {mayRun(data, state, "") && (
              <a className={`${b.btn} ${b.primary}`}
                href={hrefOf("suspension", "new")}>{x("open")}</a>)}
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("suspension", "settings")}>
              {x("policyLink")}</a>
          </>)} />
      {all.length === 0 ? (
        <Guide title={x("gListT")} why={x("gListW")}
          steps={[x("gS1"), x("gS2"), x("gS3")]}
          way={{ label: x("policyLink"),
            href: hrefOf("suspension", "settings") }} />
      ) : (<>
        {block(x("waiting"), open, "susp-open")}
        {block(x("inForce"), live, "susp-live")}
        {block(x("history"), past, "susp-past")}</>)}
      <PageFoot />
    </section>
  );
}

import { useState } from "react";
import { hrefOf } from "../demo/route";
import { buttonClass } from "../ui/Button";
import { Card } from "../ui/kit";
import { Empty } from "../ui/templates";
import { LinkItem } from "../ui/RowLink";
import { Amt, Chip, Page, Rules, Tabs } from "./Bits";
import { countExplain } from "./explain";
import { choose, isPreset, NO_CHOICE, presetList, PRESETS, type Choice,
  type Preset } from "./filters";
import { KINDS, STATUSES, type Kind, type Status } from "./model";
import type { Contracts } from "./useContracts";
import type { WordKey } from "./words";
import s from "./contracts.module.css";

/** `#/contracts/register[/<preset>]`: every contract the seat may read,
 * narrowed by what a tile opened and by kind, status, owner and search. */
export function RegisterPage(p: { c: Contracts; preset?: string }) {
  const { c } = p;
  const { say, st } = c;
  const [pick, setPick] = useState<Choice>(NO_CHOICE);
  const preset: Preset = isPreset(p.preset) ? p.preset : "all";
  const base = presetList(c.list, c.counts, preset);
  const rows = choose(base, pick, c.today, st.settings.expiryLeadDays);
  const owners = [...new Set(c.list.map((x) => x.ownerId))];
  const label = say(`pre.${preset}` as WordKey);
  return (
    <Page title={say("reg.title")}>
      <Tabs at="register" c={c} />
      <p className={s.muted}>{say("reg.intro")}</p>
      <Rules say={say} ex={countExplain({ say, id: "contracts-register",
        title: say("reg.title"), subject: label,
        summary: say("reg.summary"), items: rows.map((x) =>
          `${x.ref} ${c.title(x)}`), rules: ["x.r.see", "x.r.status"],
        inputs: [{ label: say("x.today"), value: c.day(c.today) }] })} />
      <ul className={s.tabs} aria-label={say("reg.presets")}>
        {PRESETS.map((x) => (
          <li key={x}>
            <a href={hrefOf("contracts", "register", ...(x === "all" ? []
              : [x]))} aria-current={x === preset ? "page" : undefined}>
              {say(`pre.${x}` as WordKey)}</a>
          </li>))}
      </ul>
      {c.canWork && <div className={s.actions}>
        <a className={buttonClass("primary")}
          href={hrefOf("contracts", "new")}>{say("reg.new")}</a>
      </div>}
      <Card pad="md" className={s.filters}>
        <label className={s.field}>{say("reg.kind")}
          <select value={pick.kind} onChange={(e) =>
            setPick({ ...pick, kind: e.target.value as Kind | "" })}>
            <option value="">{say("reg.any")}</option>
            {KINDS.map((k) => <option key={k} value={k}>
              {say(`kind.${k}` as WordKey)}</option>)}
          </select></label>
        <label className={s.field}>{say("reg.status")}
          <select value={pick.status} onChange={(e) =>
            setPick({ ...pick, status: e.target.value as Status | "" })}>
            <option value="">{say("reg.any")}</option>
            {STATUSES.map((k) => <option key={k} value={k}>
              {say(`st.${k}` as WordKey)}</option>)}
          </select></label>
        <label className={s.field}>{say("reg.owner")}
          <select value={pick.owner} onChange={(e) =>
            setPick({ ...pick, owner: e.target.value })}>
            <option value="">{say("reg.any")}</option>
            {owners.map((o) => <option key={o} value={o}>{c.who(o)}</option>)}
          </select></label>
        <label className={s.field}>{say("reg.search")}
          <input value={pick.q} onChange={(e) =>
            setPick({ ...pick, q: e.target.value })} /></label>
      </Card>
      <p className={s.muted} role="status">{say("reg.count",
        { n: c.num(rows.length) })}</p>
      {rows.length === 0 && <Empty compact title={say("reg.none")} />}
      <Card pad="none">
      <ul className={s.list}>
        {rows.map((x) => {
          const href = hrefOf("contracts", "contract", x.id);
          const stt = c.status(x);
          return (
            <LinkItem key={x.id} href={href} className={s.row}>
              <div className={s.rowMain}>
                <a href={href}><strong>{x.ref}</strong> {c.title(x)}</a>
                <span>{x.counterparty}</span>
                <span className={s.muted}>{say("reg.line", {
                  kind: say(`kind.${x.kind}` as WordKey),
                  end: c.day(x.endOn), who: c.who(x.ownerId) })}</span>
              </div>
              <div className={s.rowSide}>
                <Chip state={stt} label={say(`st.${stt}` as WordKey)} />
                {x.value !== null && <Amt n={x.value} />}
              </div>
            </LinkItem>);
        })}
      </ul>
      </Card>
    </Page>
  );
}

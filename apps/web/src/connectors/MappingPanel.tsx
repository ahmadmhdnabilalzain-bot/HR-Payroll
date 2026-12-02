import { useState } from "react";
import { ACCOUNTS } from "../ledger/accounts";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Banner } from "./Banner";
import { resolveAccount, whyNotMap, type ConnectorInfo, type Source,
  type Why } from "./model";
import { useConn } from "./useConn";
import { useSay, whyWord, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./connectors.module.css";

type Draft = { code: string; name: string };

/** The tone of each source of a row; the word says it too. */
const SRC_TONE: Record<Source, KitTone> = {
  own: "accent", client: "info", starter: "neutral",
};

/**
 * The chart-of-accounts mapping of one connector. A row set here is used
 * for this connector only; otherwise the client's mapping of Setup,
 * Accounting is read, then our own code and name.
 */
export function MappingPanel(p: { info: ConnectorInfo }) {
  const { info } = p;
  const api = useConn();
  const say = useSay();
  const { lang } = useLocale();
  const [all, setAll] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [why, setWhy] = useState<Why | null>(null);
  const rows = ACCOUNTS.filter((a) => a.profile === undefined &&
    (all || a.payroll === true));
  const set = (ours: string, d: Draft | undefined): void => {
    setDrafts((x) => {
      const y = { ...x };
      if (d === undefined) delete y[ours];
      else y[ours] = d;
      return y;
    });
  };
  const save = (ours: string, d: Draft): void => {
    const client = { code: d.code.trim(), name: d.name.trim() };
    const w = whyNotMap(api.conn, info.id, ours, client);
    setWhy(w);
    if (w !== null) return;
    api.add({ kind: "map", connector: info.id, ours, client });
    set(ours, undefined);
  };
  const reset = (ours: string): void => {
    const w = whyNotMap(api.conn, info.id, ours, null);
    setWhy(w);
    if (w === null) api.add({ kind: "map", connector: info.id, ours,
      client: null });
    set(ours, undefined);
  };
  return (
    <Card as="section" ariaLabel={say("d.mapping")}>
      <SectionHeader title={say("d.mapping")} />
      <p className={s.note}>{say("d.mapLede", { name: info.name })}</p>
      {why !== null && <Banner tone="attention" role="alert">
        {say(whyWord(why))}</Banner>}
      <div className={s.scroll} role="region" tabIndex={0}
        aria-label={say("d.mapping")}>
        <table className={`${l.table} ${s.mapTable}`}>
          <thead><tr>
            {(["ours", "code", "acctName", "source"] as const).map((k) => (
              <th key={k} scope="col">{say(`d.${k}` as WordKey)}</th>))}
            <th scope="col"><span className={s.note}> </span></th>
          </tr></thead>
          <tbody>
            {rows.map((a) => {
              const r = resolveAccount(api.conn, info.id, api.client,
                a.code);
              const now = r?.account ?? { code: a.code, name: a.name };
              const d = drafts[a.code];
              const shown = d ?? now;
              const src: Source = r?.source ?? "starter";
              const changed = d !== undefined &&
                (d.code !== now.code || d.name !== now.name);
              return (
                <tr key={a.code}>
                  <td>{`${a.code} ${lang === "ar" ? a.nameAr : a.name}`}</td>
                  <td>
                    <input className={`${l.input} ${s.cellInput}`}
                      value={shown.code} disabled={!api.mayAct}
                      aria-label={say("d.codeFor", { code: a.code })}
                      onChange={(e) => set(a.code, { ...shown,
                        code: e.target.value })} />
                  </td>
                  <td>
                    <input className={`${l.input} ${s.cellInput}`}
                      value={shown.name} disabled={!api.mayAct}
                      aria-label={say("d.nameFor", { code: a.code })}
                      onChange={(e) => set(a.code, { ...shown,
                        name: e.target.value })} />
                  </td>
                  <td><StatusChip tone={SRC_TONE[src]} quiet>
                    {say(`d.src.${src}` as WordKey)}</StatusChip></td>
                  <td>
                    <div className={s.acts}>
                      <button type="button" className={`${b.btn} ${b.primary}`}
                        disabled={!api.mayAct || !changed}
                        aria-label={say("d.saveFor", { code: a.code })}
                        onClick={() => save(a.code, shown)}>
                        {say("d.save")}</button>
                      {src === "own" && (
                        <button type="button"
                          className={`${b.btn} ${b.secondary}`}
                          disabled={!api.mayAct}
                          aria-label={say("d.resetFor", { code: a.code })}
                          onClick={() => reset(a.code)}>
                          {say("d.reset")}</button>)}
                    </div>
                  </td>
                </tr>);
            })}
          </tbody>
        </table>
      </div>
      <div className={s.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-pressed={all} onClick={() => setAll(!all)}>
          {say(all ? "d.showPay" : "d.showAll")}</button>
      </div>
    </Card>
  );
}

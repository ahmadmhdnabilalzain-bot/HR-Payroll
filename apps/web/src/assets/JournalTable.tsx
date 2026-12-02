import { accountOf } from "../ledger/accounts";
import { hrefOf } from "../demo/route";
import { Amt, Block } from "./Bits";
import type { JLineIn } from "./run";
import type { Assets } from "./useAssets";
import s from "./assets.module.css";

const label = (code: string, lang: "en" | "ar"): string => {
  const x = accountOf(code);
  return `${code}: ${x === undefined ? "" : lang === "ar" ? x.nameAr
    : x.name}`;
};

/** A journal's lines as a table, and the link to it in the ledger. */
export function JournalTable(p: { a: Assets; id: string; title: string;
  lines: readonly JLineIn[] }) {
  const { a } = p;
  const { say } = a;
  return (
    <Block title={p.title} level={3} container variant="flat">
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("jr.account")}</th>
            <th className={s.num}>{say("jr.debit")}</th>
            <th className={s.num}>{say("jr.credit")}</th></tr></thead>
          <tbody>
            {p.lines.map((l, i) => (
              <tr key={`${l.account}${i}`}>
                <td>{label(l.account, a.lang)}</td>
                <td className={s.num}>{l.debit > 0n
                  ? <Amt n={Number(l.debit)} /> : ""}</td>
                <td className={s.num}>{l.credit > 0n
                  ? <Amt n={Number(l.credit)} /> : ""}</td></tr>))}
          </tbody>
        </table>
      </div>
      <p className={s.muted}><a href={hrefOf("ledger", "journals", p.id)}>
        {say("jr.open")}</a></p>
    </Block>
  );
}

export { label as accountLabel };

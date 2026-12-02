import { fils } from "@payroll/engine";
import { useState } from "react";
import { buttonClass } from "../ui/Button";
import { Card, StatusChip } from "../ui/kit";
import { RowChevron, RowLink } from "../ui/RowLink";
import { Money } from "../ui/Money";
import { Frame } from "./Common";
import { fixText } from "./fix";
import { CHECK_IDS, type CheckId, type Doc, type Finding } from "./model";
import type { EinvApi } from "./useEinv";
import type { WordKey } from "./words";
import x from "./einvoice.module.css";

export const numberOf = (d: Doc, api: EinvApi): string =>
  d.number === "" ? api.say("i.missing") : d.number;

/** The stated and the expected tax of a finding, as amounts. */
export function Pair(p: { f: Finding; api: EinvApi }) {
  const { f, api } = p;
  if (f.stated === undefined || f.expected === undefined) return null;
  return (
    <span className={x.note}>{api.say("k.col.stated")}{" "}
      <Money value={fils(BigInt(f.stated))} size="sm" tween={false} />
      {" / "}{api.say("k.col.expected")}{" "}
      <Money value={fils(BigInt(f.expected))} size="sm" tween={false} />
    </span>
  );
}

/** `#/einvoice/checks`: each invoice with something to fix. */
export function Checks(p: { api: EinvApi }) {
  const { api } = p;
  const { say, checked } = api;
  const [only, setOnly] = useState<CheckId | "all">("all");
  const shown = checked.docs.map((d) => ({ d,
    fs: checked.findings.filter((f) => f.docId === d.id &&
      (only === "all" || f.check === only)) }))
    .filter((r) => r.fs.length > 0);
  return (
    <Frame api={api} at="checks" title={say("k.title")}
      lede={say("k.lede")}>
      <p className={x.note}>{say("sample")}</p>
      <div className={x.filters} role="group" aria-label={say("k.col.check")}>
        {(["all", ...CHECK_IDS] as const).map((k) => (
          <button key={k} type="button" aria-pressed={only === k}
            className={buttonClass("quiet", "m", x.filter)}
            onClick={() => setOnly(k)}>
            {k === "all" ? say("k.all") : say(`c.${k}` as WordKey)}
          </button>))}
      </div>
      <Card as="section" ariaLabel={say("k.title")} pad="none" container>
        {shown.length === 0 && <p className={`${x.note} ${x.inset}`}>
          {say("k.none")}</p>}
        <ul className={x.rows}>
          {shown.map(({ d, fs }) => (
            <li key={d.id} data-doc={d.id}>
              <RowLink href={d.href} className={x.row}
                label={say("k.open", { number: numberOf(d, api) })}>
                <span className={x.rowMain}>
                  <strong>{numberOf(d, api)}</strong>
                  <span className={x.note}>{say(`kind.${d.kind}` as
                    WordKey)}</span>
                  <span className={x.note}>
                    {d.kind === "sales" ? d.buyer.name : d.seller.name}
                  </span>
                </span>
                <span className={x.rowMain}>
                  {fs.map((f, i) => (
                    <span key={`${f.code}-${f.n}-${i}`}>
                      <StatusChip tone="attention">
                        {say(`c.${f.check}` as WordKey)}</StatusChip>{" "}
                      {fixText(say, f)}{" "}
                      <Pair f={f} api={api} />
                    </span>))}
                </span>
                <span className={x.rowSide}>
                  <span>{say("k.count", { n: fs.length })}</span>
                  <RowChevron />
                </span>
              </RowLink>
            </li>))}
        </ul>
      </Card>
    </Frame>
  );
}

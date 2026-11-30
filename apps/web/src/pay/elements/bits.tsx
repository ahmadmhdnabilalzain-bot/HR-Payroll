import { PageHead } from "../../ui/templates";
import type { ReactNode } from "react";
import { Explainable } from "../../components/explain/Explain";
import type { Explanation } from "../../components/explain/types";
import { Money } from "../../ui/Money";
import type { Fils } from "@payroll/engine";
import s from "./elements.module.css";

export function Page(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

/** An amount, through <Money/> so Hide amounts masks it, and the
 * figure itself opens its working when one is given. */
export function Amt(p: { value: Fils; x?: Explanation | undefined }) {
  const m = <Money value={p.value} size="sm" tween={false} />;
  return p.x === undefined ? m
    : <Explainable explanation={p.x}>{m}</Explainable>;
}

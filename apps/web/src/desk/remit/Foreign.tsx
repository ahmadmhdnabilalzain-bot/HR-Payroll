import { useDemo } from "../../demo/state";
import { amountsHidden } from "../../ui/mask";
import s from "./remit.module.css";

const group = (digits: string): string =>
  digits.replace(/\B(?=(\d{3})+$)/g, ",");

/** An amount in the other currency (whole minor units, two places). It
 * follows Hide amounts exactly as <Money/> does for dirhams. */
export function Foreign(p: { code: string; minor: bigint }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const abs = p.minor < 0n ? -p.minor : p.minor;
  const text = hidden ? `${"•".repeat(6)} ${p.code}`
    : `${group(String(abs / 100n))}.${String(abs % 100n)
      .padStart(2, "0")} ${p.code}`;
  return <span className={s.money} dir="ltr">{text}</span>;
}

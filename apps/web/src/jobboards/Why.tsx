import { Drawer } from "../ui/Drawer";
import { pick, W, type Pair } from "./words";
import { useLocale } from "../i18n/LocaleProvider";
import { fill } from "./shared";

/** The drawer behind a figure's "Why this figure": the rule, in words. */
export interface WhyOpen { fig: string; rule: Pair }

export function WhyDrawer(p: { open: WhyOpen | null; onClose(): void }) {
  const { lang } = useLocale();
  const o = p.open;
  return (
    <Drawer open={o !== null} onClose={p.onClose}
      title={o === null ? "" : fill(pick(W.whyFor, lang), { fig: o.fig })}
      lede={pick(W.whyLede, lang)}>
      {o !== null && <p>{pick(o.rule, lang)}</p>}
    </Drawer>
  );
}

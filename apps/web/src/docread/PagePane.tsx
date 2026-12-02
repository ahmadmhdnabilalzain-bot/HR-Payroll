import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import s from "./docread.module.css";
import { maskAmounts } from "./mask";
import type { FieldKey, PageText, ReadField } from "./types";

/**
 * The left pane. A PDF cannot be rasterised without a library, so the
 * page is drawn from the text the reader found, where each piece sits
 * on the page, and the fields are outlined on it. Text is drawn as text
 * nodes only. While amounts are hidden, every figure on the page is
 * masked.
 */
export function PagePane(p: { pages: PageText[]; fields: ReadField[];
  focus: FieldKey | null; canSee: boolean;
  onPick: (k: FieldKey) => void }) {
  const { t } = useLocale();
  const [page, setPage] = useState(0);
  const pg = p.pages[Math.min(page, p.pages.length - 1)];
  if (pg === undefined) return null;
  const idx = Math.min(page, p.pages.length - 1);
  return (
    <Card pad="sm" container className={s.pane}>
      <figure className={s.figure}>
        <figcaption className={s.paneCap}>
          {t("swRecon.paneCaption")}
          {p.pages.length > 1 && (
            <span className={s.pager}>
              <button type="button" disabled={idx === 0}
                aria-label={t("swRecon.panePrevLabel")}
                onClick={() => setPage(idx - 1)}>
                {t("swRecon.paneBack")}</button>
              <span>{t("swRecon.panePage",
                { n: idx + 1, total: p.pages.length })}</span>
              <button type="button" disabled={idx >= p.pages.length - 1}
                aria-label={t("swRecon.paneNextLabel")}
                onClick={() => setPage(idx + 1)}>
                {t("swRecon.paneNext")}</button>
            </span>)}
        </figcaption>
        <svg viewBox={`0 0 ${pg.width} ${pg.height}`} role="img"
          aria-label={t("swRecon.paneSvgLabel")}
          className={s.svg}>
          <rect x="0" y="0" width={pg.width} height={pg.height}
            className={s.sheet} />
          {p.fields.filter((f) => f.region !== null &&
            f.region.page === idx).map((f) => (
            <rect key={f.key} x={f.region!.x} y={f.region!.y}
              width={f.region!.w} height={f.region!.h} rx="2"
              className={f.key === p.focus ? s.hlOn : s.hl}
              onClick={() => p.onPick(f.key)}>
              <title>{f.key}</title></rect>))}
          {pg.runs.map((r, i) => (
            <text key={i} x={r.x} y={r.y} fontSize={r.size}
              className={s.run}>
              {p.canSee ? r.text : maskAmounts(r.text)}</text>))}
        </svg>
      </figure>
    </Card>
  );
}

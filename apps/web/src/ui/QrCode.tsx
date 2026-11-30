import { useMemo } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { qrPath } from "./qr";
import s from "./QrCode.module.css";

/**
 * A QR code for `value`, drawn as one SVG path from the encoder in
 * ui/qr.ts: no network call, nothing to load. It always sits on a
 * light tile with dark modules (a scanner needs that in every theme),
 * the code's own colours being the fixed ink and paper. `caption` is
 * the line under it ("Scan to check this letter").
 */
export function QrCode(p: { value: string; caption?: string;
  size?: number }) {
  const { t } = useLocale();
  const qr = useMemo(() => {
    try {
      return qrPath(p.value);
    } catch {
      return null;
    }
  }, [p.value]);
  if (qr === null) return null;
  const px = p.size ?? 148;
  return (
    <figure className={s["qr"]} data-qr="">
      <svg width={px} height={px} viewBox={`0 0 ${qr.size} ${qr.size}`}
        role="img" aria-label={t("tpl.verifyQrLabel", { url: p.value })}
        shapeRendering="crispEdges">
        <rect width={qr.size} height={qr.size} className={s["tile"] ?? ""} />
        <path d={qr.d} className={s["mod"] ?? ""} />
      </svg>
      {p.caption !== undefined && <figcaption>{p.caption}</figcaption>}
    </figure>
  );
}

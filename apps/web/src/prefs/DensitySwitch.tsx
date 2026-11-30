import { Segmented } from "../ui/Button";
import { useLocale } from "../i18n/LocaleProvider";
import { DENSITIES } from "./density";
import { useDensity } from "./useDensity";

/**
 * Comfortable or Compact rows, as one segmented choice. It sets
 * <html data-density>, which every table and list reads through the
 * row tokens (prefs/density.css); kept per signed-in person.
 */
export function DensitySwitch(p: { className?: string }) {
  const { t } = useLocale();
  const { density, set } = useDensity();
  return (
    <Segmented label={t("kit.densityLabel")} value={density}
      {...(p.className === undefined ? {} : { className: p.className })}
      options={DENSITIES.map((d) => ({
        value: d,
        label: t(d === "compact" ? "kit.densityCompact"
          : "kit.densityComfortable"),
      }))}
      onChange={set} />
  );
}

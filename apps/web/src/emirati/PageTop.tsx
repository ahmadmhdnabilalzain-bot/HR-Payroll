import { useRoute } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { useGroupTabs } from "../shell/GroupTabs";
import { useMaskText } from "../ui/mask";
import { PageHeader } from "../ui/templates/PageHeader";
import css from "./pages.module.css";

/**
 * The head of an Emiratisation page (Visual v2): the kit header with
 * the same trail and state word as before, then the lede. No trail
 * under group tabs (the tabs already say where you are).
 */
export function PageTop(p: { title: string; lede: string }) {
  const { t } = useLocale();
  const route = useRoute();
  const mask = useMaskText();
  const underTabs = useGroupTabs(route) !== null;
  const crumbs = underTabs ? [] : [{ label: t("home.crumbHome"),
    href: "#/" }];
  return (
    <>
      <PageHeader crumbs={crumbs} title={p.title}
        state={{ word: t("tpl.stateOpen") }} />
      <p className={css.lede}>{mask(p.lede)}</p>
    </>
  );
}

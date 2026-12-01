import { isBlocking, openIssues } from "../../demo/derive";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Avatar, StatusChip } from "../../ui/kit";
import { useMaskText } from "../../ui/mask";
import { itemHref } from "./itemSeam";
import s from "./dash.module.css";

/**
 * Before sign-off, item by item: every open problem as a link to the
 * page where it is dealt with (the item page once it lands; the pay
 * run's Fix step until then), with what it is and a status chip:
 * stops pay first, then the checks. A person's item has their avatar.
 */
export function BeforeSignOffItems() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const mask = useMaskText();
  const list = openIssues(data, state);
  if (list.length === 0) {
    return <p className={s.itemMeta}>{t("swReports.itNothing")}</p>;
  }
  return (
    <ul className={s.items} aria-label={t("swReports.itAria")}>
      {list.map((i) => {
        const stops = isBlocking(i);
        const person = i.employeeId === null ? undefined
          : data.employee(i.employeeId);
        return (
          <li key={i.id}>
            <a className={s.item} href={itemHref("issue", i.id)}
              data-person={person === undefined ? undefined : ""}>
              {person !== undefined && (
                <Avatar id={person.id} name={person.name[lang]} size={32} />
              )}
              <span className={s.itemText}>
                <span className={s.itemTitle}>
                  {i.employeeId === null ? i.title[lang]
                    : `${data.employee(i.employeeId).name[lang]}: ` +
                      i.title[lang]}</span>
                <span className={s.itemMeta}>{mask(i.reason[lang])}</span>
              </span>
              <StatusChip tone={stops ? "critical" : "attention"}>
                {stops ? t("swReports.itStopsPay")
                  : t("swReports.acStatusToCheck")}</StatusChip>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

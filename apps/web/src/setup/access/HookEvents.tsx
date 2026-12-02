import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit";
import { useMaskText } from "../../ui/mask";
import { FilterList } from "../../ui/templates";
import type { AccessData } from "./data";
import { EVENT_INFO, examplePayload, serverTypeOf } from "./hookEvents";
import type { HookRow } from "./hookList";
import m from "./hookAccess.module.css";

/** Which endpoints send an event type (demo names map to server ones). */
export function sentBy(hooks: readonly HookRow[], type: string): string[] {
  return hooks.filter((h) => h.events.some((e) => e === type ||
    (e !== "ping" && serverTypeOf(e) === type))).map((h) => h.name);
}

export const eventsHref = (): string => hrefOf("setup", "connections",
  "events");

/** The event types the server sends, with what each one carries. */
export function HookEvents(p: { d: AccessData }) {
  const { t } = useLocale();
  const { data } = useDemo();
  const mask = useMaskText();
  const at = data.payCalendar().asOf;
  return (
    <>
      <FilterList title={t("webhookDemo.evTitle")}
        lede={t("webhookDemo.evLede")}
        rows={[...EVENT_INFO]} rowKey={(e) => e.type}
        searchText={(e) => `${t(e.name)} ${e.type}`}
        columns={[{ key: "n", label: t("swSetup.shName"),
          render: (e) => t(e.name) },
        { key: "c", label: t("swSetup.shSends"), render: (e) =>
          t(e.decision ? "webhookDemo.evCarryOutcome"
            : "webhookDemo.evCarryIds", { entity: t(e.entityKey) }) },
        { key: "s", label: t("webhookDemo.evSentBy"), end: true,
          render: (e) => {
            const names = sentBy(p.d.hooks, e.type);
            return names.length === 0 ? t("webhookDemo.evSentNone")
              : names.join(", ");
          } }]}
        empty={t("webhookDemo.evSentNone")} />
      <Card informational pad="none">
        <ul className={m.list}>
          {EVENT_INFO.map((e) => (
            <li key={e.type} className={m.row}>
              <span className={m.main}>
                <span>{t(e.name)}</span>
                <small className={m.note}>
                  {t("webhookDemo.evPreviewNote")}</small>
                <pre className={m.pre} dir="ltr">
                  {mask(examplePayload(e, at))}
                </pre>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

import { hrefOf } from "../../demo/route";
import type { StaffPosition } from "../../demo/data/team-types";
import { useDemo } from "../../demo/state";
import { Money } from "../../ui/Money";
import { FilterList } from "../../ui/templates";
import { profileHref, Status } from "./common";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import s from "./team.module.css";

const word = (x: StaffPosition, t: T): string => x.vacantSince === null
  ? x.statusText
  : `${x.statusText} ${t("team.posSince", { date: x.vacantSince.display })}`;

/** Who sits in a seat, or what is open about it. */
function whoText(x: StaffPosition, t: T): string {
  if (x.incumbentName !== null) return x.incumbentName;
  if (x.pendingHire !== null) return x.pendingHire;
  if (x.formerIncumbentName !== null) {
    return t("team.posWhoWas", { name: x.formerIncumbentName });
  }
  return t("team.posWhoOpen");
}

/**
 * P06, Positions and headcount: one row per seat. A filled seat opens
 * its person. The pay band is the company's grade band for the seat.
 */
export function Positions() {
  const { data } = useDemo();
  const rank = (x: StaffPosition): number => x.status === "filled" ? 1 : 0;
  const rows = [...data.team.positions()].sort((a, b) =>
    rank(a) - rank(b));
  const seats = data.team.seats();
  const open = seats.reduce((n, d) => n + d.vacant + d.onHold, 0);
  const { t } = useLocale();
  const tone = (x: StaffPosition) => x.status === "filled" ? "ok" as const
    : x.status === "on-hold" ? "plain" as const : "warn" as const;
  return (
    <FilterList title={t("team.posTitle")}
      lede={`${t("team.posLede")} ${t("team.posOpenCount",
        { n: open, count: open })}`}
      rows={rows} rowKey={(x) => x.id}
      searchText={(x) => `${x.title} ${x.departmentText} ${x.locationText} ` +
        whoText(x, t)}
      segments={[
        { id: "all", label: t("team.posAll"), match: () => true },
        { id: "filled", label: t("team.posFilled"),
          match: (x) => x.status === "filled" },
        { id: "vacant", label: t("team.posVacant"),
          match: (x) => x.status === "vacant" },
        { id: "hold", label: t("team.posHold"),
          match: (x) => x.status === "on-hold" },
      ]}
      // A seat nobody holds opens the vacancies, where it is filled.
      rowHref={(x) => x.incumbentId === null
        ? hrefOf("people", "moves", "vacancies")
        : profileHref(x.incumbentId)}
      columns={[
        { key: "seat", label: t("team.posSeat"), render: (x) => (
          <span className={s.name}>
            <span>{x.title}</span>
            <span className={s.sub}>
              {x.departmentText}, {x.locationText.split(",")[0]}
            </span>
          </span>) },
        { key: "who", label: t("team.posWho"), render: (x) => whoText(x, t) },
        { key: "st", label: t("team.posStatus"),
          render: (x) => <Status tone={tone(x)}>{word(x, t)}</Status> },
        { key: "band", label: t("team.posBand"), end: true, render: (x) => (
          <span>
            <Money value={x.basicMin.value} size="sm" tween={false} />
            {" "}{t("team.posBandTo")}{" "}
            <Money value={x.basicMax.value} size="sm" tween={false} />
          </span>) },
      ]}
      empty={t("team.posEmpty")} />
  );
}

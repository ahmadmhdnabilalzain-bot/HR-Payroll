import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { ClockCard } from "./ClockCard";
import s from "./clock.module.css";

/** `#/me/clock`: the clock on its own page, with the month one tap away. */
export function ClockPage() {
  return (
    <div className={s.page}>
      <PageHead title="Check in and out"
        lede="Start and end your day, and your breaks, here or from the
          button on your phone." />
      <ClockCard />
      <div className={s.row}>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("me", "attendance")}>My attendance</a>
      </div>
    </div>
  );
}

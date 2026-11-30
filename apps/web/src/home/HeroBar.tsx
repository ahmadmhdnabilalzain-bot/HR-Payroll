import { useEffect, useRef, useState } from "react";
import { useDemo } from "../demo/state";
import { formatMonthName } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { currentStepHref } from "./StepTracker";
import s from "./HeroBar.module.css";

/**
 * The hero folds to a 56 px bar once its figure has scrolled away: the
 * month's net pay and one way to the next step. It sticks under the
 * shell's top bar (whatever its height) and never takes room in the
 * flow. Under reduced motion it simply appears. Its content is
 * mounted only while shown, so the figure and the link exist once.
 */
export function HeroBar() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const [show, setShow] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fig = document.querySelector("[data-hero-figure]");
    if (fig === null || typeof IntersectionObserver !== "function") {
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => {
      setShow(e !== undefined && !e.isIntersecting &&
        e.boundingClientRect.top < 0);
    });
    io.observe(fig);
    return () => io.disconnect();
  }, []);
  // Under the shell's sticky bar, whatever its height.
  useEffect(() => {
    const el = box.current;
    const bar = [...document.querySelectorAll<HTMLElement>("header")]
      .find((x) => getComputedStyle(x).position === "sticky");
    if (el === null || bar === undefined) return undefined;
    const set = (): void => {
      el.style.setProperty("--bar-h", `${bar.offsetHeight}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);
  const h = data.headline();
  return (
    <div ref={box} className={s.anchor}>
      <div className={s.bar} data-show={show} aria-hidden={!show}
        inert={!show}>
        {show && (
          <>
            <span className={s.label}>
              {t("home.heroBarLabel", { month: formatMonthName(h.runMonth,
                lang) })}
            </span>
            <span className={s.fig}><Money value={h.netTotalFils}
              size="lg" /></span>
            <a className={s.next} href={currentStepHref(data, state)}>
              {t("home.heroBarNext")}
            </a>
          </>
        )}
      </div>
    </div>
  );
}

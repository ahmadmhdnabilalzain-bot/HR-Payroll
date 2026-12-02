import { useDemo } from "../../demo/state";
import { Board } from "./Board";
import {
  companyBoard,
  gmBoard,
  hrBoard,
  hrHandling,
  managerBoard,
  needsToday,
} from "./tiles";
import { K } from "./words";
import { useLocale } from "../../i18n/LocaleProvider";

/**
 * The role's priority board on Home. HR: every daily job, with the
 * "Needs you today" chips. GM: decisions first, then the company
 * today, with HR-owned items as one quiet line. Team manager: their
 * people today, their requests, reviews due. "company": the GM's
 * board read-only, for someone who watches the whole status.
 */
export function HomeBoard(p: { variant?: "company" }) {
  // The board's words follow the chosen language: the locale hook
  // re-renders the board when the language changes.
  const { t } = useLocale();
  const { data, state } = useDemo();
  if (p.variant === "company") {
    return <Board id="company-board" title={t(K.boardCompanyTitle)}
      tiles={companyBoard(data, state)}
      handling={hrHandling(data, state)} />;
  }
  if (state.role === "hr") {
    const tiles = hrBoard(data, state);
    return <Board id="hr-board" tiles={tiles} chips={needsToday(tiles)} />;
  }
  if (state.role === "gm") {
    const tiles = gmBoard(data, state);
    return <Board id="gm-board" tiles={tiles} chips={needsToday(tiles)}
      handling={hrHandling(data, state)} />;
  }
  if (state.role === "manager") {
    return <Board id="team-board" title={t(K.boardTeamTitle)}
      tiles={managerBoard(data, state)} />;
  }
  return null;
}

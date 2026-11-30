import { Page } from "./c-bits";
import { Headcount } from "./c-Headcount";
import { MoveForm } from "./c-MoveForm";
import { MoveList } from "./c-MoveList";
import { useC } from "./c-use";
import s from "./moves.module.css";

/**
 * `#/entities/moves`: staff moves between entities (append only: a
 * move is put right by a move back), and where everyone is on a date.
 * HR and the General manager record moves; other seats read.
 */
export function Moves() {
  const c = useC();
  return (
    <Page title={c.say("c.m.title")}>
      <p className={s.muted}>{c.say("c.m.lede")}</p>
      <MoveForm c={c} />
      <MoveList c={c} />
      <Headcount c={c} />
    </Page>
  );
}

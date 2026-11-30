import type { AssessEntry } from "./state";
import { DEFAULT_PASS_MARK, type Assign, type Card, type QSet,
  type Slot } from "./model";
import { SEED_ASSIGNS, SEED_CARDS, SEED_SETS, SEED_SLOTS } from "./seed";

export interface World {
  slots: Slot[];
  cards: Card[];
  sets: QSet[];
  assigns: Assign[];
  passMark: number;
}

/** The log folded into what the screens show, seed first when asked.
 * An entry taken back is left out. Pure. */
export function worldOf(log: readonly AssessEntry[], seed: boolean): World {
  const w: World = seed
    ? { slots: SEED_SLOTS.map((x) => ({ ...x })),
      cards: SEED_CARDS.map((x) => ({ ...x })),
      sets: SEED_SETS.map((x) => ({ ...x })),
      assigns: SEED_ASSIGNS.map((x) => ({ ...x })),
      passMark: DEFAULT_PASS_MARK }
    : { slots: [], cards: [], sets: [], assigns: [],
      passMark: DEFAULT_PASS_MARK };
  for (const e of log) {
    if (e.undone) continue;
    const o = e.op;
    switch (o.kind) {
      case "slot":
        w.slots.push({ id: `slot-${e.seq}`, candidateId: o.candidateId,
          ...(o.interviewId === undefined ? {}
            : { interviewId: o.interviewId }), startsAt: o.startsAt,
          link: o.link.trim(), panelIds: o.panelIds });
        break;
      case "link": {
        const slot = w.slots.find((x) => x.id === o.slotId);
        if (slot !== undefined) slot.link = o.link.trim();
        break;
      }
      case "card":
        w.cards.push({ id: `card-${e.seq}`, slotId: o.slotId,
          interviewerId: o.interviewerId, ratings: o.ratings,
          notes: o.notes, on: e.at });
        break;
      case "set":
        w.sets.push({ id: `set-${e.seq}`, title: o.title,
          questions: o.questions });
        break;
      case "assign":
        w.assigns.push({ id: `asg-${e.seq}`, setId: o.setId,
          candidateId: o.candidateId, answers: null, answeredOn: null });
        break;
      case "answers": {
        const a = w.assigns.find((x) => x.id === o.assignId);
        if (a !== undefined) {
          a.answers = o.answers;
          a.answeredOn = e.at;
        }
        break;
      }
      case "mark":
        w.passMark = o.value;
        break;
    }
  }
  return w;
}

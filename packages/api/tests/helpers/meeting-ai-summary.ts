import { runExtractions } from "../../src/meetings/summarise";
import { SEGMENTS, transcribedWorld } from "./meeting-ai";

/** Three proposals, one per segment (quotes from SEGMENTS). */
export const THREE_ITEMS = JSON.stringify({
  points: [{ text: "Budget by Thursday", quote: "send the budget by " +
    "Thursday", segmentFrom: 0, segmentTo: 0 }],
  actions: [
    { text: "Send the budget", quote: "send the budget by Thursday",
      segmentFrom: 0, segmentTo: 0, suggestedAssignee: null,
      suggestedDue: "Thursday" },
    { text: "Hold the report", quote: "send the report",
      segmentFrom: 1, segmentTo: 1, suggestedAssignee: null,
      suggestedDue: null },
    { text: "Book the room", quote: "book the room", segmentFrom: 2,
      segmentTo: 2, suggestedAssignee: null, suggestedDue: null }],
});

/**
 * `seedMeetingAi`: a recording stored, a transcript done and a summary
 * done with three proposed items. `sentinel` goes into the title, one
 * segment, a point and an item.
 */
export async function summarisedWorld(o: { sentinel?: string;
  third?: boolean } = {}) {
  const sentinel = o.sentinel;
  const segments = sentinel === undefined ? SEGMENTS : SEGMENTS.map(
    (s, i) => i === 0 ? { ...s, text: `${s.text} ${sentinel}` } : s);
  const w = await transcribedWorld({ segments,
    ...(sentinel === undefined ? {} : { title: `Review ${sentinel}` }),
    ...(o.third ? { third: true } : {}) });
  const out = sentinel === undefined ? THREE_ITEMS
    : THREE_ITEMS.replace(/"send the budget by Thursday"/g,
      `"send the budget by Thursday ${sentinel}"`)
      .replace('"Budget by Thursday"', `"Budget ${sentinel}"`)
      .replace('"Send the budget"', `"Send the budget ${sentinel}"`);
  w.meet.language.script(out);
  const r = await w.as("manager", "POST", "summary");
  if (r.status !== 201) throw new Error(`summary ${r.text}`);
  await runExtractions(w.enter, w.jobDeps);
  const g = await w.as("manager", "GET", "summary");
  const itemIds = (g.body.items as { id: string }[]).map((i) => i.id);
  if (itemIds.length !== 3) throw new Error(`items ${g.text}`);
  return { ...w, summaryId: r.body.id as string, itemIds };
}

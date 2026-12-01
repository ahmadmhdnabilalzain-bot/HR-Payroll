import { PollBuilder } from "./PollBuilder";
import { PollList } from "./PollList";
import { PollPage } from "./PollPage";

/**
 * The polls screens. `rest[0]` is the page: `polls` (the list),
 * `poll/<id>` (one poll) or `poll-builder[/<id>]` (HR's builder). Any
 * other page shows the list.
 */
export function PollsRoute(p: { rest: string[] }) {
  const [page, id] = p.rest;
  if (page === "poll") return <PollPage id={id ?? ""} />;
  if (page === "poll-builder") return <PollBuilder id={id} />;
  return <PollList />;
}

import { markLoadCrashed } from "../demo/persist";

/**
 * A page that could not start (a chunk that failed to load, a throw
 * above the app's own boundary) never stays blank: the static message
 * and Reload link in index.html (`#boot-fallback`) are shown at once.
 * The next load drops the kept story, in case it was the cause.
 */
export function showBootFailure(error: unknown, doc: Document = document)
  : void {
  console.error("The app could not start", error);
  markLoadCrashed();
  doc.getElementById("boot-fallback")?.setAttribute("data-show", "");
}

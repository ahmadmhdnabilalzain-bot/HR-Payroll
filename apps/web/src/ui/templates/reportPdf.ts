/**
 * Sharing a report: copy its link, or the system share sheet on a touch
 * screen. (The PDF itself is made by apps/web/src/pdf/.)
 */

/** A phone or tablet held by hand: the only place the share sheet
 * beats copying the link. */
function touch(): boolean {
  return typeof matchMedia === "function" &&
    matchMedia("(pointer: coarse)").matches;
}

/** The old way, for a browser without the async clipboard (or one
 * that refuses it): a hidden text box, selected and copied. */
function copyByHand(text: string): boolean {
  if (typeof document.execCommand !== "function") return false;
  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.style.position = "fixed";
  box.style.opacity = "0";
  box.style.insetBlockStart = "0";
  document.body.append(box);
  const was = document.activeElement;
  box.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  box.remove();
  if (was instanceof HTMLElement) was.focus();
  return ok;
}

/** Copy a link: the clipboard, else the hidden text box. */
export async function copyLink(url: string): Promise<boolean> {
  try {
    if (typeof navigator.clipboard?.writeText === "function") {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Refused (no permission, not focused): try the old way.
  }
  return copyByHand(url);
}

/** Share opens the system sheet here (else the button copies). */
export function sheetShare(): boolean {
  return typeof (navigator as { share?: unknown }).share === "function" &&
    touch();
}

/**
 * Share the report's link: on a touch screen with a system share
 * sheet, the sheet; everywhere else the link is copied. Returns what
 * happened, for the toast.
 */
export async function shareReport(title: string)
  : Promise<"shared" | "copied" | "cancelled" | "none"> {
  const url = location.href;
  const nav = navigator as Navigator & {
    share?: (d: { title: string; url: string }) => Promise<void>;
  };
  if (nav.share !== undefined && sheetShare()) {
    try {
      await nav.share({ title, url });
      return "shared";
    } catch (e) {
      // The person closed the sheet: nothing to say.
      if (e instanceof DOMException && e.name === "AbortError") {
        return "cancelled";
      }
    }
  }
  return await copyLink(url) ? "copied" : "none";
}

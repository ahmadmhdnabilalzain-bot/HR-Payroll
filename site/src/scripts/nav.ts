// Marks the header link of the section in view, and closes the phone
// menu after a choice, on Escape, and when focus or a tap leaves it. Neither changes layout.
const nav = document.querySelector<HTMLElement>(".site-nav[data-spy]");
const links = nav === null ? [] : [...nav.querySelectorAll<HTMLAnchorElement>("a")];
const targets = links
  .map((a) => {
    const hash = new URL(a.href, window.location.href).hash;
    return hash.length > 1 ? document.querySelector<HTMLElement>(hash) : null;
  })
  .filter((el): el is HTMLElement => el !== null);

if (targets.length > 0 && "IntersectionObserver" in window) {
  const seen = new Set<Element>();
  const mark = () => {
    const current = targets.filter((el) => seen.has(el)).at(-1);
    for (const a of links) {
      if (current !== undefined && a.hash === `#${current.id}`) {
        a.setAttribute("aria-current", "true");
      } else {
        a.removeAttribute("aria-current");
      }
    }
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      mark();
    },
    { rootMargin: "-40% 0px -50% 0px" },
  );
  for (const el of targets) observer.observe(el);
}

const menu = document.querySelector<HTMLDetailsElement>("details.menu");
menu?.addEventListener("click", (event) => {
  if ((event.target as HTMLElement).closest("a") !== null) menu.open = false;
});
// The menu is a disclosure, not a dialog: it does not trap focus, it
// closes when focus or a tap goes anywhere outside it.
menu?.addEventListener("focusout", (event) => {
  const next = event.relatedTarget;
  if (next instanceof Node && !menu.contains(next)) menu.open = false;
});
document.addEventListener("pointerdown", (event) => {
  if (menu?.open === true && event.target instanceof Node && !menu.contains(event.target)) {
    menu.open = false;
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu?.open === true) {
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }
});

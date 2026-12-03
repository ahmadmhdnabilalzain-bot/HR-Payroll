// Deep links for the module grid, and closing a panel from its own tile.
// The grid itself works without this: "Close" in each panel is a label.
const tiles = document.querySelector<HTMLElement>(".suite .tiles");

if (tiles !== null) {
  tiles.closest(".suite")?.classList.add("is-scripted");
  const none = tiles.querySelector<HTMLInputElement>("#m-none");
  const radio = (id: string) =>
    document.querySelector<HTMLInputElement>(`#m-${CSS.escape(id)}`);
  const current = () =>
    tiles.querySelector<HTMLInputElement>('input[name="module"]:checked');
  const remember = (input: HTMLInputElement | null) => {
    const hash = input === null || input.value === "" ? "" : `#module-${input.value}`;
    history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
  };
  const close = () => {
    if (none === null) return;
    none.checked = true;
    remember(none);
  };

  const openFromHash = (scroll: boolean) => {
    const match = /^#module-([a-z]+)$/.exec(window.location.hash);
    if (match === null) return;
    const input = radio(match[1] ?? "");
    if (input === null) return;
    const all = document.querySelector<HTMLInputElement>("#g-all");
    if (all !== null) all.checked = true;
    input.checked = true;
    if (scroll) {
      document
        .querySelector(`label[for="${input.id}"]`)
        ?.scrollIntoView({ block: "center" });
    }
  };

  openFromHash(true);
  window.addEventListener("hashchange", () => openFromHash(true));

  tiles.addEventListener("change", (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === "module") remember(input);
  });

  // A second tap on the open module's tile closes its panel.
  tiles.addEventListener("click", (event) => {
    const tile = (event.target as HTMLElement).closest<HTMLLabelElement>("label.tile");
    if (tile === null || current()?.id !== tile.htmlFor) return;
    event.preventDefault();
    close();
  });

  // A group that does not hold the open module closes it, so the grid
  // looks the same as at first load when the visitor returns to "All".
  document.querySelector(".suite .chips")?.addEventListener("change", (event) => {
    const group = (event.target as HTMLInputElement).value;
    const open = current();
    if (group !== "all" && open !== null && open !== none && open.dataset.group !== group) {
      close();
    }
  });
}

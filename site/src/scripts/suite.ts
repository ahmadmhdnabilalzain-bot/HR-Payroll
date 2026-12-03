// Deep links for the module grid. The grid itself works without this.
const tiles = document.querySelector<HTMLElement>(".suite .tiles");

if (tiles !== null) {
  tiles.closest(".suite")?.classList.add("is-scripted");
  const radio = (id: string) =>
    document.querySelector<HTMLInputElement>(`#m-${CSS.escape(id)}`);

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
    if (input.name !== "module") return;
    history.replaceState(null, "", `#module-${input.value}`);
  });

  // Choosing a group opens its first module, so a panel is always shown.
  document.querySelector(".suite .chips")?.addEventListener("change", (event) => {
    const group = (event.target as HTMLInputElement).value;
    const current = tiles.querySelector<HTMLInputElement>("input:checked");
    if (group === "all" || current?.dataset.group === group) return;
    const first = tiles.querySelector<HTMLInputElement>(
      `input[data-group="${group}"]`,
    );
    if (first !== null) first.checked = true;
  });
}

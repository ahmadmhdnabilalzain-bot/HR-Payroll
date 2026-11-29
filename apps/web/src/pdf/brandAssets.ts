/**
 * Brand logo files for the letterhead (owner ruling 24u). The bytes
 * are not committed until the repository is confirmed private, so the
 * lookup holds nothing yet and the letterhead draws the tenant's name
 * as a wordmark. When the files are added they sit in
 * `./brand-assets/` (git-ignored until then) and are registered here
 * by the id the tenant's `logoAssetId` names.
 *
 * Drawing an image is not built: the PDF writer writes ASCII only (no
 * binary streams), so a found file is reported but the wordmark is
 * still drawn. See the open point in LEDGER.md 24u.
 */
const BUNDLED: Readonly<Record<string, Uint8Array>> = {};

/** The logo file for an asset id, or null while the slot is empty. */
export function brandLogo(id: string | null): Uint8Array | null {
  return id !== null && Object.hasOwn(BUNDLED, id)
    ? BUNDLED[id] ?? null : null;
}

function saveBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Hands the viewer a file made in the browser (a Blob): nothing is
 * sent anywhere. Works in Safari 16 (an anchor with `download`).
 */
export function downloadText(name: string, body: string, type: string)
  : void {
  saveBlob(name, new Blob([body], { type }));
}

/** The same for bytes (an .xlsx file). */
export function downloadBytes(name: string, body: Uint8Array,
  type: string): void {
  saveBlob(name, new Blob([body as BlobPart], { type }));
}

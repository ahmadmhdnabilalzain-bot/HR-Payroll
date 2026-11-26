/** The text of every page of a PDF, through pdfjs (tests only). */
export async function pdfText(bytes: Uint8Array): Promise<{ text: string;
  pages: number; firstPage: { width: number; height: number } }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes),
    useSystemFonts: false }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    text += c.items.map((x) => ("str" in x ? x.str : "")).join(" ") + " ";
  }
  const v = (await doc.getPage(1)).getViewport({ scale: 1 });
  return { text, pages: doc.numPages,
    firstPage: { width: v.width, height: v.height } };
}

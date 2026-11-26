import type { ImportFormat } from "@payroll/contract";
import { ApiError } from "../http/errors";

const startsWith = (b: Uint8Array, sig: number[]) =>
  sig.every((x, i) => b[i] === x);

const notSupported = () => new ApiError("IMPORT_FILE_TYPE",
  "Upload a CSV or .xlsx file.");

/** True when the zip's bytes name the workbook part (local headers). */
function namesWorkbook(b: Uint8Array): boolean {
  const needle = new TextEncoder().encode("xl/workbook.xml");
  outer: for (let i = 0; i + needle.length <= b.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (b[i + j] !== needle[j]) continue outer;
    }
    return true;
  }
  return false;
}

/**
 * The upload's format from its bytes, never its name: a zip naming
 * `xl/workbook.xml` is XLSX; legacy or encrypted Office files (CFB) are
 * refused with a hint; otherwise strict UTF-8 text without NUL is CSV.
 */
export function sniffImport(bytes: Uint8Array): ImportFormat {
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) {
    throw new ApiError("IMPORT_FILE_TYPE",
      "Save the file as .xlsx or CSV and upload it again.");
  }
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    if (namesWorkbook(bytes)) return "xlsx";
    throw notSupported();
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw notSupported();
  }
  if (text.includes("\u0000")) throw notSupported();
  return "csv";
}

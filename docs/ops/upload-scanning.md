# Upload scanning hook

## What is built

A hook, not a scanner. Every file stored through `storeFile` (uploads
and generated letters) passes through an optional `UploadScanner`
before anything is written (`packages/api/src/files/scan.ts`).

- `HandlerDeps.uploadScanner` is optional. Unset, or the default
  `NoScanner` (`configured: false`), means files are not scanned and
  behaviour is unchanged. Audit and logs then never say "scanned".
- The scanner sees the sniffed, size-limited bytes, the type and the
  name. It returns `clean`, `infected` or `error`.
- `infected`: 422 `FILE_REJECTED_SCAN`. The answer says only that the
  file was refused. No signature text reaches the client. Nothing is
  stored: no row, no blob.
- `error`, a throw, or no answer within 15 seconds: 503
  `FILE_SCAN_UNAVAILABLE` with `Retry-After`. The upload fails closed.
- Rejections and outages are written to the structured log as
  `file.scan` with the outcome class, the scanner label and the size.
  They are not audit rows: the request rolls back, and an audit row
  written in it would roll back too. Neither the name nor the bytes
  are logged. The signature is logged server side only.
- With a scanner configured, the `file.uploaded` audit row also holds
  `scanner` (the scanner's label). Without one the row is unchanged.
- `TestMarkerScanner`, `ThrowingTestScanner` and `HangingTestScanner`
  are TEST ONLY. They match the standard EICAR test string (split in
  the source) and an optional marker. They detect nothing else.

## Plugging in a real scanner

Implement the interface and pass it as `uploadScanner` where the
deployment builds its deps:

```ts
interface UploadScanner {
  readonly configured: boolean;   // true for a real scanner
  readonly label: string;         // short, [a-z0-9-], goes to audit
  scan(bytes: Uint8Array, info: { mime: string; name: string }):
    Promise<{ verdict: "clean" | "infected" | "error";
              signature?: string }>;
}
```

Return `error` (or throw) when the engine cannot give an answer. No
product is bundled, named or endorsed here, and there is no
environment wiring to one.

## Residual risk

- With no scanner configured, uploads are not scanned at all.
- A scanner only finds what its engine and signatures know about. A
  `clean` verdict is not a statement that a file is safe.
- Files are limited to PDF, PNG and JPEG by content sniffing, and
  photo metadata is stripped, which reduces but does not remove risk.
- Files already stored before a scanner was configured are not
  rescanned.
- Fail-closed means a scanner outage blocks uploads until it returns.

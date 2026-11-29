# Document intelligence: attach a document, review the draft

Status: spec for the build in `apps/web/src/docread/` and
`packages/demo-data/src/docread-*.ts`. Written 29 Nov 2026.
Status word (LEDGER 24c): this is a DEMO SCENE. Backed and verified come
only with the real reader, the files service, the contract schema, the
audit route and row-level security.

Sources read: LEDGER 24 (Document intelligence), 24b, 24c, 24l, 24m, 24s,
24t; finance spec 3.15 and the Decision 13 paragraph in 3.7;
docs/legal/register.md; the code listed under "Existing seams".

## 1. The job

A person attaches a document (an IT supplier's invoice, a garage bill, a
fine notice, a visa copy). The app reads it, names what it is, fills the
matching entry as a DRAFT, shows what it is unsure of, and stops. A named
person signs off. Nothing is booked, paid or changed by the reading.

Manual steps removed (24b rule 6; counted by walking the job, recount when
built):

- Expense claim from a receipt: before 9 (kind, date, amount, VAT, note,
  attach, route look, check, send), after 4 (drop, check marked fields,
  send, done).
- Supplier invoice to a payable draft: before 14 (finance spec 3.15),
  after 4 (drop, check marked fields, confirm, hand over).
- PRO quotation into the case: before 8, after 3.
- Fine notice to its fine: before 6 (find the fine, compare number,
  amount and date, attach, note), after 2 (drop, confirm the match).
- IT supplier invoice to the request cost: before 6, after 3.
- Visa or passport copy to the expiry feed: before 7, after 3.

## 2. Targets and where each draft lands

One reading has one target. The target is the place the document was
dropped; the reader's class guess is shown beside it and a mismatch is a
warning, never a silent switch.

- `expense` (receipt, supplier invoice): lands in the My expenses form.
  The form opens with the fields filled; sending it is the existing
  `ask-new` claim and its who-signs chain.
- `payable` (supplier invoice): lands in the "Documents read" list as a
  DRAFT. Finance posting is a later slice (finance spec slice B). The
  draft waits for a finance seat, HR or the General manager to sign off
  or decline. Booking is not built; the screen says so.
- `pro-quote` (quotation, PRO fee invoice): lands in the PRO case. A quote
  of kind quotation or invoice is added (`pro-quote`), recorded with the
  attacher's name, fees net of VAT with the printed VAT in the
  description; the existing decision (`pro-decide`) signs it off. That
  existing flow lets the same HR person decide; this slice does not
  change it (limit, see section 5).
- `fine` (fine notice): matched to the fine in Fleet by notice number,
  else plate and date. A match is attached with its amount compared. No
  match: the draft stays in the list ("no fine on file"). The list shows
  the notice amount against the amount on file. Sign-off records the
  notice as seen and changes no fine. Fleet has no "new fine" event;
  none is added here.
- `it-cost` (supplier invoice): a draft cost note held in the docread
  slice and shown read only on the request. IT has no cost event; none
  is added. The IT role sees and edits no amounts; an IT attacher may
  prepare the draft without a total and finance completes it.
- `employee-doc` (passport, visa, Emirates ID, labour card): proposes the
  new end date for the person's row in Documents expiring. HR or the
  General manager (not the person who attached it) signs off;
  sign-off records the file against the row (`expiry-upload`) and shows
  the proposed date. The feed's own date is not rewritten by the demo.

## 3. Design

### 3.1 The port

One port, extending the receipt reader seam (`ReceiptReader` in
packages/api; finance spec 3.15 `DocumentReader`):

```ts
interface DocumentReader {
  readonly id: string;
  readonly kind: "demo" | "service";
  /** Shown on screen next to every reading. */
  readonly statement: string;
  read(req: { bytes: Uint8Array; mime: string; name: string }):
    Promise<ReadResult>;
}
type ReadResult =
  | { ok: true; docClass: DocClass; classBasis: string;
      language: "en" | "ar" | "other"; pages: PageText[];
      fields: ReadField[]; lines: ReadLine[]; notes: string[] }
  | { ok: false; reason: "image" | "encrypted" | "no-text" | "empty"
      | "too-big" | "not-a-pdf"; message: string };
interface ReadField {
  key: FieldKey; value: string;
  /** Marks, not percentages, until measured (finance spec section 9). */
  confidence: "sure" | "check" | "unsure";
  basis: string;           // how it was found, in words
  source: "xml" | "text-layer" | "ocr" | "manual";
  region: { page: number; x: number; y: number; w: number; h: number }
    | null;                // PDF points, origin top left
}
```

Output is untrusted: it is checked by a hand-written schema guard
(`parseReadResult`) before it reaches the store, and it is rendered only
as text nodes. A reader that throws or returns nonsense is treated as
"could not read".

Confidence is derived from how a field was found, never from an invented
number: `sure` = a label matched and the value passed its own format test
(15-digit TRN, `AE` IBAN of 23, a date that parses); `check` = found by
position or pattern only, or two candidates; `unsure` = a guess, or an
arithmetic check disagrees with it. A field that was not found is absent
and shown empty, never filled.

Class guess (`invoice`, `quotation`, `receipt`, `fine-notice`,
`identity-document`, `unknown`) comes from words in the text layer, with
the words shown as the basis. Language: Arabic script present gives `ar`
(the demo reader then says the text is not read; Arabic stays hidden in
the UI).

### 3.2 Adapters

- `DemoDocumentReader`: the only reader in the browser build. Parses real
  text from PDFs it can parse (section 3.3). Statement on screen: "Demo
  reader: reads the sample documents and text PDFs; the live product uses
  a document-AI service."
- `ServiceDocumentReader` (SKETCH, not wired): posts bytes to a configured
  endpoint and schema-checks the answer. No vendor is chosen or named.
  Reached only through `readerFor(tenant)`, which returns the service
  reader only when ALL of these hold: the tenant is real and its
  data-protection gate record says on (real tenants default off), a
  contract note id and a retention period are set, and the class is
  not in the excluded list (employee identity documents stay excluded by
  default). Otherwise the demo reader answers, and for a real tenant the
  answer is "reading is off for this company".

### 3.3 The demo reader is honest

It parses what the file contains and nothing else. It never looks at the
file name or at which sample a file is; a sample goes through the same
bytes path as a drop (a test feeds a non-sample text PDF, a PNG and a
renamed text file).

PDF text extractor, no library:

- Streams are cut by `/Length` when a number, else by `endstream`;
  `/FlateDecode` streams are inflated with `DecompressionStream("deflate")`
  (injectable for tests); other filters (`DCTDecode`, `LZWDecode`,
  `ASCII85Decode`, `/Encrypt` in the trailer) end in "could not read".
- Content operators handled: `BT ET Tf Td TD Tm T* TL Tj TJ ' "` with
  literal and hex strings, WinAnsi decode. Positions give a run's x, y,
  size; runs on one baseline are joined into lines.
- Fonts with `/Identity-H` or a `/Type0` composite font with no
  `/ToUnicode` give glyph ids, not text: refused. A reading that is mostly
  unprintable is refused. Images only (a scan, a PNG, a JPEG): refused
  with "I could not read this file: enter the details".
- Limits: 12 MB per file, 40 pages, 2 million inflated bytes per stream.

The left pane cannot rasterise a PDF without a library. It draws the
page as SVG from the positioned text runs, titled "The text the reader
found, drawn where it sits on the page". Regions are highlighted on it.
Image files show as themselves with no regions. This deviation from "page
image" is stated on screen and in the report.

ZIP bundles: central directory read, entries stored or `deflate-raw`
(`DecompressionStream("deflate-raw")`); caps: 40 entries, 12 MB per entry,
40 MB total; names with `..`, absolute paths, encrypted entries, ZIP64 and
nested zips are skipped and listed as skipped with the reason. Each file is
read separately; one review list.

### 3.4 Fields

Invoice and receipt: supplier, TRN, address, invoice number, issue date,
due date, currency, lines (description, quantity, unit, amount), subtotal,
VAT, total, IBAN, PO reference. Fine notice: notice number, plate, date,
place, amount, issuer. Identity document: holder, document type, number,
issue date, end date. Money is parsed to fils (`bigint`), never floats.

### 3.5 Checks that never use the reader

- Lines add to the subtotal; subtotal plus VAT equals the total.
- VAT is 5 percent of the net within 5 fils: a FLAG ("the VAT line is not
  5 percent of the net amount"), never a ruling, never "compliant".
- TRN has 15 digits. IBAN length and prefix; the check digit is not
  claimed.
- Duplicate: supplier + number + total + date matches an earlier reading
  that was not declined; same file hash is a second, stronger flag; same
  supplier and total within 14 days is a "near match". A duplicate blocks
  "Prepare draft" until a person gives a reason (kept on the draft).
- Class mismatch between the guess and the target.
- Supplier verification hook (`SupplierCheck` port): input name, TRN,
  address; output a list of items to verify (name, TRN, address, risk) with
  state `not-checked`. The demo adapter checks only TRN format and says the
  rest waits for the finance slice (FTA Decision 13 of 2026 payables
  control, from the rulebook summary in finance spec 3.7; the article-level
  field list is not copied here). It states no compliance.

### 3.6 Review screen

Split view. Left: the page (text drawn where it sits) with regions
highlighted; the focused field's region is outlined. Right: fields, the
doubtful ones first, each with a mark and a word ("Sure", "Check this",
"Unsure"; marks are a filled, half and empty circle, ink and grey), the
basis in small text ("found beside the label Invoice No"), and one tap on
the value to correct it (an input; a corrected field becomes `manual`,
sure). Below the fields: the checks, the supplier items, the duplicate
result, then the target and one primary button, "Prepare draft". On a
phone the page folds under the fields. An unreadable file shows "I could
not read this file: enter the details" and the same form, empty.

### 3.7 Roles and masking

- Attach: `expense` managers and employees (HR and the GM have no claim
  form; Expenses is their list); `payable`,
  `pro-quote`, `fine` HR and General manager, plus a finance seat for
  `payable` (grant `finance_officer` or `accountant`); `it-cost` IT, HR,
  General manager; `employee-doc` HR and the employee for their own
  documents. Employee identity documents are never opened by the finance
  seat or by IT.
- Sign off or decline: `payable`: finance seat, HR or General manager, and
  never the person who attached it (maker is not checker, enforced in the
  reducer and tested by direct dispatch). `pro-quote` and `expense` follow
  their existing flow. `employee-doc`: HR.
- Hide amounts and the IT role mask every money field by field type (not
  by regex over text): inputs show the mask and are read-only, the page
  drawing masks runs that were read as amounts, region labels never carry
  a value. An IT attacher picks no amount; the draft carries the figures
  for finance without the IT role seeing them.
- Document text is untrusted: text nodes only, no HTML, no links made from
  it.

### 3.8 State, audit, retention

- `DemoState` holds readings (name, size, hash, class, target, who, when,
  read result, edits, status) and drafts. File bytes never enter state;
  they live for the length of the read.
- Audit entry: action, who, target, class, file hash, size. No supplier,
  number, amount, file name or text. Taking back a step is its own entry.
- Retention (demo): "Remove this reading" deletes the reading from
  memory and writes an entry. Live: retention period per tenant, mandatory
  to switch the service reader on; the file hash stays in the audit trail
  only.
- Counters: none of this is an approval. The HR "Waiting for a decision"
  count stays as it is; the area has its own count ("to review").

### 3.9 Legal gate (register rows, advisor decision per 24t)

Rows D01 to D04 added to docs/legal/register.md: the reader sends a
document to a third party (PDPL Arts 22 and 23 as the finance spec cites
them; cross-border and bank outsourcing rules NOT FOUND in text read for
this slice), employee identity documents (excluded by default), automated
reading without a decision (a person always decides), retention. Default
gate: the service reader is off for real tenants; the demo reader never
receives a client's real documents. The product states no compliance.

## 4. Existing seams reused

`docs/` viewer and `DocumentPort`; `pay/Expenses`, `home/extra/MyExpenses`
and `ask-new`; `pro/` quote forms and `pro-quote`, `pro-decide`; fleet
fines; `expiry-upload`; `api/mock/sha256.ts`; `lib/xlsx.ts` (`crc32`,
`zipStored`) for the sample bundle; `ui/mask.ts`.

## 5. Honest limits

- A browser-only demo cannot read scans or photos. They answer "could not
  read". The live product needs a document-AI service, to be chosen with a
  data-protection check because documents leave the client's systems.
- The demo reads text PDFs with simple fonts. Scanned PDFs, composite
  fonts without a text map, encrypted files and Arabic text are refused.
- Region boxes are estimates (character width times size).
- No accuracy figure is claimed; marks only.
- Booking is not built; a payable draft is a draft.

- The PRO hand-off follows the existing case flow: the person who attached
  the quote may also decide it there.
- Tenant settings this module adds (24m): `docread.enabled` (module flag),
  `docread.service` (off for real tenants), `docread.contractNote`,
  `docread.retentionDays` (required to switch the service on),
  `docread.allowIdentityDocuments` (off), and the per-target seats in
  section 3.7. None is built as a screen; they are the `ReaderGate`.

## 6. Before and after (manual steps outside the build)

Before: choose a reader vendor with a data-protection check, a DPA and a
retention period; security review of the upload and the reader port (24c);
the legal checklist; native Arabic review. After: measure accuracy on a
real sample, then (only then) replace marks with a figure.

## 7. Tests

Unit: PDF extractor (uncompressed, Flate, `TJ` arrays, escapes, refused
cases), ZIP reader (stored, deflate, caps, traversal), fields, checks,
duplicate, masking, access, the six samples (each parses to its expected
fields), reducer (maker is not checker). End to end on port 4332: drop a
sample, review, correct, prepare draft, sign off as another role; a PNG
says "could not read"; counter stays 4; masks.

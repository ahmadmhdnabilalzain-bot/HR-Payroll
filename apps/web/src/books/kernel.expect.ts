/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "books.statements", "books.close", "books.recurring", "books.import",
    "books.payables", "books.integrity",
  ],
  sections: [
    "books",
  ],
  reducers: [
    "books-log",
  ],
  stateKeys: [
    "booksLog", "nextBooks",
  ],
  slices: 1,
};

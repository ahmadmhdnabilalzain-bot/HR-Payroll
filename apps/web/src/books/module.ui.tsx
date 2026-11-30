import { defineUi } from "../kernel/ui";
import { BooksView } from "./BooksView";

export default defineUi({
  id: "books",
  views: () => ({ books: BooksView }),
});

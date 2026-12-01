import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const BooksView = lazyNamed(
  () => import("./BooksView"), "BooksView");

export default defineUi({
  id: "books",
  views: () => ({ books: BooksView }),
});

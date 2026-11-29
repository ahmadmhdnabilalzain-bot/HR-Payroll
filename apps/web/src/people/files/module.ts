import { defineModule, slice } from "../../kernel/define";
import {
  FILES_INITIAL,
  type FilesOp,
  type FilesSlice,
  reduceFiles,
} from "../../demo/files-state";

type FilesAction = { type: "files"; op: FilesOp };

declare module "../../demo/state" {
  interface DemoState extends FilesSlice {}
  interface ActionMap { files: FilesAction }
}

export default defineModule({
  id: "people-files",
  slices: () => [
    slice<FilesAction>({ id: "files", initial: FILES_INITIAL,
      types: {
        "files": true,
      },
      reduce: (s, a) => reduceFiles(s, a.op) }),
  ],
});

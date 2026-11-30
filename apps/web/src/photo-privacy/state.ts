/**
 * The count log of the Photo privacy page. Append only: one line for
 * each picture stripped on the page. It holds no file name and no
 * picture data, only the day, the role, whether a location was found
 * and the two sizes.
 */
export interface PhotoLine {
  seq: number;
  /** ISO day of the demo. */
  on: string;
  role: string;
  gpsFound: boolean;
  bytesBefore: number;
  bytesAfter: number;
}

export interface PhotoSlice {
  photoLog: PhotoLine[];
}

export type PhotoAction = {
  type: "photo-stripped";
  line: Omit<PhotoLine, "seq">;
};

export const PHOTO_INITIAL: PhotoSlice = { photoLog: [] };

export function reducePhoto<S extends PhotoSlice>(s: S, a: PhotoAction)
  : S {
  switch (a.type) {
    case "photo-stripped":
      return { ...s, photoLog: [...s.photoLog,
        { ...a.line, seq: s.photoLog.length + 1 }] };
  }
}

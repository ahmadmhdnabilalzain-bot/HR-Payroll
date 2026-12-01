import type { FenceReading as Reading } from "../api/contract";

/**
 * The side effects of a clock event, as ports: the live front camera,
 * one location fix and the encrypted file service the photo goes to.
 * The flow (flow.ts) takes these as arguments, so tests pass fakes and
 * nothing reads a device on its own.
 */

/** Why a device read failed: the person said no, or there is none. */
export type DeviceFail = "refused" | "missing";

export class DeviceError extends Error {
  constructor(readonly why: DeviceFail) {
    super(`device ${why}`);
  }
}

/** A live camera: the stream to show, one still, and a way to stop. */
export interface CameraSession {
  stream: MediaStream;
  /** One still with the label burned into it, as a data URL. */
  snap(label: string): Promise<string>;
  stop(): void;
}

export interface CameraPort { open(): Promise<CameraSession> }

export interface PlacePort { read(): Promise<Reading> }

/** What is kept with a photo: never the coordinates. */
export interface PhotoMeta { label: string; time: string;
  site: string | null; accuracyM: number | null; deviceTime: boolean }

/**
 * The seam to the encrypted file service. The real product stores the
 * photo there, under the tenant's key and retention period, and every
 * read is checked and logged by the service. It is not the general
 * document viewer. The browser adapter below keeps the bytes in this
 * tab's memory only: not in the store, not in storage, not in any
 * export.
 */
export interface FileServicePort {
  put(dataUrl: string, meta: PhotoMeta): Promise<string>;
  get(ref: string): Promise<{ dataUrl: string; meta: PhotoMeta } | null>;
  remove(ref: string): Promise<void>;
}

export function memoryFileService(): FileServicePort {
  const held = new Map<string, { dataUrl: string; meta: PhotoMeta }>();
  let n = 0;
  // The story outlives a reload (demo/persist.ts) but the photos do not:
  // a stamp of this page load keeps an old event's ref from naming a
  // new photo.
  const page = Math.random().toString(36).slice(2, 8);
  return {
    put: async (dataUrl, meta) => {
      n += 1;
      const ref = `clockphoto-${page}-${n}`;
      held.set(ref, { dataUrl, meta });
      return ref;
    },
    get: async (ref) => held.get(ref) ?? null,
    remove: async (ref) => { held.delete(ref); },
  };
}

/** The one vault of this tab. */
export const VAULT: FileServicePort = memoryFileService();

/* --------------------------- Browser adapters -------------------- */

const FOOT = 34;

/** Burn the label into the bottom of the picture, in plain text. */
function burn(video: HTMLVideoElement, label: string): string {
  const w = video.videoWidth || 640;
  const h = video.videoHeight || 480;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g === null) return "";
  g.drawImage(video, 0, 0, w, h);
  g.fillStyle = "rgba(0,0,0,0.7)";
  g.fillRect(0, h - FOOT, w, FOOT);
  g.fillStyle = "#ffffff";
  g.font = "16px sans-serif";
  g.textBaseline = "middle";
  g.fillText(label, 10, h - FOOT / 2, w - 20);
  return c.toDataURL("image/jpeg", 0.8);
}

/** Live front camera only: no file picker, no gallery. */
export const browserCamera: CameraPort = {
  open: async () => {
    const md = typeof navigator === "undefined" ? undefined
      : navigator.mediaDevices;
    if (md === undefined || typeof md.getUserMedia !== "function") {
      throw new DeviceError("missing");
    }
    let stream: MediaStream;
    try {
      stream = await md.getUserMedia({ audio: false,
        video: { facingMode: "user" } });
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      throw new DeviceError(name === "NotAllowedError" ||
        name === "SecurityError" ? "refused" : "missing");
    }
    return {
      stream,
      snap: async (label) => {
        const v = document.createElement("video");
        v.muted = true;
        v.playsInline = true;
        v.srcObject = stream;
        await v.play();
        const url = burn(v, label);
        v.pause();
        v.srcObject = null;
        return url;
      },
      stop: () => stream.getTracks().forEach((t) => t.stop()),
    };
  },
};

/** One fix, now. Never watched, never repeated. */
export const browserPlace: PlacePort = {
  read: () => new Promise<Reading>((ok, fail) => {
    const g = typeof navigator === "undefined" ? undefined
      : navigator.geolocation;
    if (g === undefined) return fail(new DeviceError("missing"));
    g.getCurrentPosition((p) => ok({ lat: p.coords.latitude,
      lng: p.coords.longitude, accuracyM: p.coords.accuracy }),
    (e) => fail(new DeviceError(e.code === 1 ? "refused" : "missing")),
    { enableHighAccuracy: false, maximumAge: 0, timeout: 10000 });
  }),
};

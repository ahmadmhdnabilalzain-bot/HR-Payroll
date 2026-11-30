// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

/**
 * SEC-014: Photo privacy. Everyone may read the page; HR, the General
 * manager and employees can try a picture on their own device. Nothing
 * here says the company meets any law.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.photo-privacy", section: "setup", group: "data",
    label: { en: "Photo privacy", ar: "خصوصية الصور" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager", "employee", "it"],
    route: { section: "photo-privacy" },
    keywords: "photo picture image exif gps location metadata strip " +
      "privacy upload camera" },
];

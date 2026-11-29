/**
 * The four font files an Arabic PDF is drawn with, from the
 * `@fontsource/ibm-plex-sans-arabic` package the app already uses for
 * its screens (SIL Open Font License 1.1; nothing is copied into the
 * repository, the files stay in node_modules). They are inlined as data
 * URLs so a file is made with no request at all and the offline demo
 * keeps working. This module is only ever loaded on the first Arabic
 * file (fonts.ts imports it dynamically), so English users never fetch
 * it.
 *
 * `plex-files` is an alias for that package's `files` folder (see
 * vite.config.ts and vitest.config.ts). The package splits each weight
 * into an Arabic and a Latin subset; the Arabic subset has no digits or
 * Latin punctuation, so both are needed.
 */
import arabicRegular from
  "plex-files/ibm-plex-sans-arabic-arabic-400-normal.woff?inline";
import arabicBold from
  "plex-files/ibm-plex-sans-arabic-arabic-700-normal.woff?inline";
import latinRegular from
  "plex-files/ibm-plex-sans-arabic-latin-400-normal.woff?inline";
import latinBold from
  "plex-files/ibm-plex-sans-arabic-latin-700-normal.woff?inline";

export const FONT_DATA = { arabicRegular, arabicBold, latinRegular,
  latinBold };

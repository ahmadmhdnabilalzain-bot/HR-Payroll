/**
 * The Arabic catalogue is loaded on demand in the app (src/i18n/t.ts).
 * Unit tests read it synchronously, so every test file loads it first.
 */
import { loadArabic } from "../../src/i18n/t";

await loadArabic();

import type { Locale } from "@/lib/model";
import entries from "./catalog.json";
export const codes: Locale[] = ["en", "fr", "es", "it", "ar"];
const map: Record<string, string[]> = Object.fromEntries(
  entries.map((v) => [v[0], v]),
);
export const tr = (locale: Locale, s: string) =>
  map[s]?.[codes.indexOf(locale)] ?? s;

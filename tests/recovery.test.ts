import { it, expect } from "vitest";
import { isStaleAsset, mayReload } from "@/lib/recovery";
it("identifies retired JavaScript assets without treating application failures as deploy errors", () => {
  expect(
    isStaleAsset({
      name: "ChunkLoadError",
      message: "Loading chunk 237 failed.",
    }),
  ).toBe(true);
  expect(
    isStaleAsset({
      name: "TypeError",
      message: "Failed to fetch dynamically imported module",
    }),
  ).toBe(true);
  expect(
    isStaleAsset({
      name: "TypeError",
      message: "Cannot read properties of undefined",
    }),
  ).toBe(false);
});
it("allows a single automatic reload and prevents a repeated reload loop", () => {
  const now = 500000;
  expect(mayReload(null, now)).toBe(true);
  expect(mayReload(String(now), now + 1000)).toBe(false);
  expect(mayReload(String(now), now + 30000)).toBe(true);
});

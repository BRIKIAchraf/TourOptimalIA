import { test as base, expect } from "@playwright/test";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const root = resolve("out");
const types: Record<string, string> = {
  ".html": "text/html",
  ".txt": "text/x-component",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};
export const test = base.extend({
  page: async ({ page }, providePage) => {
    if (!process.env.TOUR_TEST_URL) {
      await page.route("https://touroptima.test/**", async (route) => {
        const url = new URL(route.request().url());
        let path = resolve(root, "." + decodeURIComponent(url.pathname));
        if (path !== root && !path.startsWith(root + sep)) {
          await route.abort();
          return;
        }
        try {
          if ((await stat(path)).isDirectory()) {
            const rsc =
              route.request().headers().rsc === "1" ||
              url.searchParams.has("_rsc");
            path = resolve(path, rsc ? "index.txt" : "index.html");
          }
          await route.fulfill({
            status: 200,
            contentType: types[extname(path)] ?? "application/octet-stream",
            body: await readFile(path),
          });
        } catch {
          await route.fulfill({ status: 404, body: "Unavailable" });
        }
      });
    }
    await providePage(page);
  },
});
export { expect };

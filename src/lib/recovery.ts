export function isStaleAsset(error: Pick<Error, "message" | "name">) {
  return /ChunkLoadError|Loading (?:CSS )?chunk|Failed to fetch dynamically imported module|Importing a module script failed|Unable to preload CSS|Failed to load chunk|error loading dynamically imported module/i.test(
    error.name + " " + error.message,
  );
}
export const reloadGuardKey = "touroptima.asset-reload";
export function mayReload(previous: string | null, now: number) {
  const stamp = Number(previous);
  return !Number.isFinite(stamp) || stamp <= 0 || now - stamp >= 30000;
}

const WORKER_HOST = "promptcraft-backend.debojitkangsabanik.workers.dev";

// A branch preview page (bug-fixes.promptcraft-1th.pages.dev) uses the Worker preview
// of the same branch, so a branch can be tested in full before it is merged.
// Per-commit previews (8 hex characters) have no matching Worker and use the live one.
export function productionBaseUrl(hostname) {
  const branch = hostname.match(/^([a-z0-9-]+)\.promptcraft-1th\.pages\.dev$/)?.[1];
  const isBranch = branch && !/^[0-9a-f]{8}$/.test(branch);
  return `https://${isBranch ? `${branch}-` : ""}${WORKER_HOST}`;
}

export const config = {
  baseUrl: process.env.NODE_ENV === "production"
    ? productionBaseUrl(window.location.hostname)
    : "http://127.0.0.1:8787",
};

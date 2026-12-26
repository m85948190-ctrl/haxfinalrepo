// HAxBRO Cloudflare Pages advanced-mode entrypoint.
// Static files are served from the GitHub main-branch public/ output.
// Existing production API logic remains on the last known-good Pages deployment.
const LEGACY_ORIGIN = "https://87eee805.haxbro.pages.dev";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Keep all existing API handlers alive while the source is migrated to
    // native Pages Functions. The old deployment remains the API origin.
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const upstream = new URL(url.pathname + url.search, LEGACY_ORIGIN);
      return fetch(new Request(upstream, request));
    }

    // Serve the newest static assets from this deployment first.
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return asset;

    // Preserve legacy dynamic routes that are not represented by static files.
    const upstream = new URL(url.pathname + url.search, LEGACY_ORIGIN);
    return fetch(new Request(upstream, request));
  }
};
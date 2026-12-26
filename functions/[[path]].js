// Keep the existing HAxBRO application and API runtime intact while the new homepage is rolled out.
// The stable deployment hostname avoids proxying back into the current production hostname.
const LEGACY_ORIGIN = "https://87eee805.haxbro.pages.dev";

export async function onRequest({ request, next }) {
  const url = new URL(request.url);

  // Serve the new landing page and its original media from this deployment.
  if (url.pathname === "/" || url.pathname.startsWith("/media/")) {
    const asset = await next();
    if (asset.status !== 404) return asset;
  }

  // All existing app routes, APIs, and other assets remain on the known-good Pages deployment.
  const upstream = new URL(url.pathname + url.search, LEGACY_ORIGIN);
  return fetch(new Request(upstream, request));
}

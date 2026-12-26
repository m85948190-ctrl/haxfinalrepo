// Serve files from this Pages deployment first; proxy only routes that are not present locally.
// This allows the new /app workspace and its CSS/JS to ship here while keeping legacy API
// endpoints on the already-working backend until each API is migrated deliberately.
const LEGACY_ORIGIN = "https://87eee805.haxbro.pages.dev";

export async function onRequest({ request, next }) {
  const localAsset = await next();
  if (localAsset.status !== 404) return localAsset;

  const url = new URL(request.url);
  const upstream = new URL(url.pathname + url.search, LEGACY_ORIGIN);
  return fetch(new Request(upstream, request));
}

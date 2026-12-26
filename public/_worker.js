// HAxBRO Cloudflare Pages preview worker.
// Latest public assets are served from the dedicated GitHub preview branch.
// Existing production API handlers remain on the last known-good Pages deployment.
const SOURCE = "https://raw.githubusercontent.com/m85948190-ctrl/haxfinalrepo/cloudflare-pages-preview-20261226/public";
const API_ORIGIN = "https://87eee805.haxbro.pages.dev";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8"
};

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const upstream = new URL(url.pathname + url.search, API_ORIGIN);
      return fetch(new Request(upstream, request));
    }

    let path = url.pathname;
    if (path.endsWith("/")) path += "index.html";
    if (path === "/") path = "/index.html";

    const sourceResponse = await fetch(SOURCE + path, {
      headers: { "Accept": "*/*" },
      cf: { cacheTtl: 300, cacheEverything: true }
    });

    if (sourceResponse.ok) {
      const extension = path.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] || "";
      const headers = new Headers(sourceResponse.headers);
      headers.set("Content-Type", MIME[extension] || "application/octet-stream");
      headers.set("Cache-Control", "public, max-age=300");
      headers.delete("content-disposition");
      return new Response(sourceResponse.body, {
        status: sourceResponse.status,
        statusText: sourceResponse.statusText,
        headers
      });
    }

    const upstream = new URL(url.pathname + url.search, API_ORIGIN);
    return fetch(new Request(upstream, request));
  }
};
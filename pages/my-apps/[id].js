import { db } from "hatchable";
import { renderApp } from "lib/haxbro-app-renderer.js";

export const access = "public";

async function tokenHash(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export default async function(req, res) {
  const id = String(req.params.id || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return res.status(404).send("App preview not found.");
  }

  const token = String(req.query?.preview || "");
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(404).send("App preview link is invalid or expired.");
  }

  const hash = await tokenHash(token);
  const { rows } = await db.query(
    "SELECT name, files FROM haxbro_chatgpt_apps WHERE id=$1 AND preview_token_hash=$2 AND preview_expires_at>NOW()",
    [id, hash]
  );
  if (!rows[0]) return res.status(404).send("App preview link is invalid or expired.");

  let html;
  try {
    html = renderApp(Array.isArray(rows[0].files) ? rows[0].files : []);
  } catch (error) {
    console.error("HAxBRO private preview render failed", String(error?.message || error));
    return res.status(422).send("This saved app could not be rendered.");
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline' https: data: blob:; style-src 'unsafe-inline' https: data:; img-src https: data: blob:; font-src https: data:; connect-src https:; form-action https:; base-uri 'none'; frame-ancestors *; sandbox allow-scripts allow-forms allow-popups allow-modals");
  return res.send(html);
}

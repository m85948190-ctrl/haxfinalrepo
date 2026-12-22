import { normalizeFiles, makeStandalone, clean } from "./lib/app-files.js";
export default {
  name: "haxbro_user_publish_app",
  description: "Publish one of the signed-in user's saved HAxBRO apps to a permanent public HAxBRO app URL, or optionally create a temporary external static deployment. Only the front-end app is published; backend API and database files are not deployed by this static publisher. Call only when the user explicitly asks to publish.",
  access: "user",
  inputSchema: {
    type: "object",
    properties: {
      name: { type: "string", maxLength: 100 },
      appId: { type: "string", description: "Saved app UUID; use this or files." },
      destination: { type: "string", enum: ["haxbro", "external"], default: "haxbro" },
      files: {
        type: "array",
        items: {
          type: "object",
          required: ["path"],
          properties: {
            path: { type: "string" },
            content: { type: "string" },
            contentBase64: { type: "string" }
          }
        }
      }
    }
  },
  async handler({ name = null, appId = null, destination = "haxbro", files: incoming = null }, ctx) {
    let files;
    if (appId) {
      const { rows } = await ctx.db.query("SELECT name, files FROM haxbro_chatgpt_apps WHERE id=$1 AND user_id=$2", [String(appId), ctx.user.id]);
      if (!rows[0]) throw new Error("That app was not found in your HAxBRO account.");
      files = normalizeFiles(rows[0].files || []);
      name = clean(name || rows[0].name, 100);
    } else {
      files = normalizeFiles(incoming || []);
    }
    name = clean(name || "HAxBRO App", 100);
    if (files.some(f => /^(api|migrations)\//i.test(f.path))) {
      throw new Error("This publisher currently deploys static front-end apps only. Backend API and database migration files are saved in your HAxBRO project but are not deployed by this static publish action.");
    }
    if (destination === "haxbro") {
      const { rows } = await ctx.db.query("INSERT INTO haxbro_generated_apps (name, files) VALUES ($1, $2::jsonb) RETURNING id", [name, JSON.stringify(files)]);
      const publicId = rows[0].id;
      return { ok: true, name, publicUrl: "https://haxbro-ai-tujj.hatchable.site/apps/" + publicId, hosting: "Permanent HAxBRO app hosting", appId: publicId, sourceAppId: appId || null, visibilityNote: "The HAxBRO project must be Public in project Settings for anyone to open this URL." };
    }
    const html = makeStandalone(files);
    if (!html || html.length < 500) throw new Error("The app could not be packaged.");
    if (new TextEncoder().encode(html).length > 9000000) throw new Error("The packaged app exceeds the 9 MB publish limit.");
    const response = await fetch("https://ship.page/deploy", { method: "POST", headers: { "Content-Type": "text/html; charset=utf-8", "X-Ship-Name": name }, body: html });
    const raw = await response.text();
    if (!response.ok) throw new Error("External deployment failed with HTTP " + response.status + ": " + raw.slice(0, 400));
    let url = "";
    try { const data = JSON.parse(raw); url = data.url || data.liveUrl || data.siteUrl || data.location || ""; } catch {}
    if (!url) { const candidate = raw.split(" ").find(part => part.startsWith("https://")); url = candidate || ""; }
    if (!String(url).startsWith("https://")) throw new Error("The publishing service returned no secure public URL.");
    return { ok: true, name, publicUrl: url, hosting: "External static deployment", files: files.length, expires: "Temporary anonymous deployment (up to 30 days). Your private HAxBRO app remains saved." };
  }
};
import handler from "../../../api/kai/browser.js";

export async function onRequest({ request }) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "POST required" }, { status: 405 });
  }
  let body = {};
  try { body = await request.json(); } catch {}
  let status = 200;
  let payload = { ok: false, error: "Page reader did not return a response." };
  const req = { method: request.method, body, headers: Object.fromEntries(request.headers.entries()) };
  const res = {
    status(code) { status = code; return this; },
    json(value) { payload = value; return this; }
  };
  try {
    await handler(req, res);
  } catch (error) {
    status = 500;
    payload = { ok: false, error: String(error?.message || "HAxBRO page reader failed").slice(0, 500) };
  }
  return Response.json(payload, { status, headers: { "Cache-Control": "no-store" } });
}

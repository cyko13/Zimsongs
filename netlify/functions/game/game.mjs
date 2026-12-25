import { getStore } from "@netlify/blobs";
import * as core from "./core.mjs";

const OPS = { create: s => core.create(s), state: core.setState, join: core.join, answer: core.answer };
const json = (body, status = 200) =>
  new Response(JSON.stringify({ now: Date.now(), ...body }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  const store = getStore({ name: "game", consistency: "strong" });
  try {
    if (req.method === "GET") {
      const q = new URL(req.url).searchParams;
      return json(await core.read(store, q.get("room"), q.has("full")));
    }
    let body;
    try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
    const op = Object.hasOwn(OPS, body?.op) && OPS[body.op];
    if (!op) return json({ error: "bad request" }, 400);
    return json(await op(store, body));
  } catch (e) {
    if (e instanceof core.GameError) return json({ error: e.message }, e.status);
    console.error("game error", e);
    return json({ error: "server error" }, 500);
  }
};

export const config = { path: "/api/game", method: ["GET", "POST"] };

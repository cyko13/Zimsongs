import test from "node:test";
import assert from "node:assert/strict";
import * as g from "../netlify/functions/game/core.mjs";
export function memStore() {
  const m = new Map();
  return { m,
    async get(k, o) { return m.has(k) ? (o?.type === "json" ? JSON.parse(m.get(k)) : m.get(k)) : null; },
    async set(k, v, o) { if (o?.onlyIfNew && m.has(k)) return { modified: false }; m.set(k, v); return { modified: true }; },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }; } };
}
const P = "player0001", Q = "player0002";
test("a full round", async () => {
  const s = memStore(), { code, key } = await g.create(s);
  await g.join(s, { code, pid: P, name: "  Tatenda/é 🇿🇼 ", av: 3 });
  await g.join(s, { code, pid: P, name: "Tate", av: 4 });
  await g.join(s, { code, pid: Q, name: "Rudo", av: 1 });
  await assert.rejects(g.answer(s, { code, pid: P, n: 1, c: 0, ms: 5 }), { status: 409 });
  await g.setState(s, { code, key, state: { phase: "question", n: 1, endsAt: Date.now() + 9000 } });
  await g.answer(s, { code, pid: P, n: 1, c: 2, ms: 1234.4 });
  await g.answer(s, { code, pid: P, n: 1, c: 0, ms: 1 }); // first answer stands
  const r = await g.read(s, code, true);
  assert.deepEqual(r.answers, { [P]: { c: 2, ms: 1234 } });
  assert.deepEqual(r.players.find(p => p.id === P), { id: P, name: "Tate", av: 4 });
  assert.equal(r.players.length, 2);
});
test("only the host changes the game, and its key never leaks", async () => {
  const s = memStore(), { code, key } = await g.create(s);
  await assert.rejects(g.setState(s, { code, key: "x", state: { phase: "end" } }), { status: 403 });
  assert.ok(!JSON.stringify([await g.read(s, code), await g.read(s, code, true)]).includes(key));
});
test("late answers, bad rooms and blank names are refused", async () => {
  const s = memStore(), { code, key } = await g.create(s);
  await g.setState(s, { code, key, state: { phase: "question", n: 1, endsAt: Date.now() - 5000 } });
  await assert.rejects(g.answer(s, { code, pid: P, n: 1, c: 0, ms: 5 }), { status: 409 });
  await assert.rejects(g.read(s, "ZZZZZ"), { status: 400 });
  await assert.rejects(g.join(s, { code, pid: P, name: "  ", av: 0 }), { status: 400 });
});
test("old rooms are deleted, new ones kept", async () => {
  const s = memStore(), a = await g.create(s, Date.now() - 13 * 3600e3), b = await g.create(s);
  await assert.rejects(g.read(s, a.code), { status: 404 });
  assert.ok(await g.read(s, b.code));
});

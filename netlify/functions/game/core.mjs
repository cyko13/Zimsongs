// Rooms for the Guess the Song party game.
//   r/<CODE>/state                     what every screen shows (only the host writes it)
//   r/<CODE>/p/<player>/<name>.<avatar>  a player; the details live in the key, so one listing reads them all
//   r/<CODE>/a/<round>/<player>/<choice>-<ms>  an answer
//   idx/<created>-<CODE>               used to delete old rooms
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const MAX_AGE = 12 * 3600e3, MAX_PLAYERS = 24, GRACE = 2000;
const CODE = /^[A-Z]{4}$/, PID = /^[a-z0-9]{8,24}$/;
const PHASES = ["lobby", "question", "reveal", "end"];

export class GameError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const need = (ok, status, msg) => { if (!ok) throw new GameError(status, msg); };
const rand = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const enc = s => Buffer.from(s, "utf8").toString("base64url");
const dec = s => Buffer.from(s, "base64url").toString("utf8");
const room = async (store, code) => {
  need(CODE.test(code || ""), 400, "bad code");
  const r = await store.get(`r/${code}/state`, { type: "json" });
  need(r, 404, "no such room");
  return r;
};

async function sweep(store, now) {
  const { blobs } = await store.list({ prefix: "idx/" });
  const old = blobs.filter(b => now - Number(b.key.slice(4).split("-")[0]) > MAX_AGE).slice(0, 3);
  for (const b of old) {
    const { blobs: parts } = await store.list({ prefix: `r/${b.key.split("-")[1]}/` });
    await Promise.all(parts.map(p => store.delete(p.key)));
    await store.delete(b.key);
  }
}

export async function create(store, now = Date.now()) {
  await sweep(store, now).catch(() => {});
  for (let k = 0; k < 6; k++) {
    const code = Array.from({ length: 4 }, () => LETTERS[rand(LETTERS.length)]).join("");
    const key = crypto.randomUUID();
    const { modified } = await store.set(`r/${code}/state`, JSON.stringify({ key, state: { phase: "lobby", n: 0 } }), { onlyIfNew: true });
    if (!modified) continue;
    await store.set(`idx/${now}-${code}`, "");
    return { code, key };
  }
  throw new GameError(503, "no free room");
}

export async function setState(store, { code, key, state }) {
  const r = await room(store, code);
  need(r.key === key, 403, "not the host");
  need(state && PHASES.includes(state.phase) && JSON.stringify(state).length < 20000, 400, "bad state");
  await store.set(`r/${code}/state`, JSON.stringify({ key, state }));
  return { ok: true };
}

export async function join(store, { code, pid, name, av }) {
  await room(store, code);
  need(PID.test(pid || ""), 400, "bad player");
  const clean = Array.from(String(name || "").replace(/[\p{C}\s]+/gu, " ").trim()).slice(0, 14).join("");
  need(clean, 400, "name needed");
  need(Number.isInteger(av) && av >= 0 && av < 50, 400, "bad avatar");
  const { blobs } = await store.list({ prefix: `r/${code}/p/` });
  const mine = blobs.filter(b => b.key.startsWith(`r/${code}/p/${pid}/`));
  need(mine.length || blobs.length < MAX_PLAYERS, 409, "room is full");
  const k = `r/${code}/p/${pid}/${enc(clean)}.${av}`;
  await store.set(k, "");
  await Promise.all(mine.filter(b => b.key !== k).map(b => store.delete(b.key)));
  return { ok: true, name: clean };
}

export async function answer(store, { code, pid, n, c, ms }, now = Date.now()) {
  const { state } = await room(store, code);
  need(PID.test(pid || "") && Number.isInteger(c) && c >= 0 && c < 4 && Number.isFinite(ms), 400, "bad answer");
  need(state.phase === "question" && state.n === n && now <= state.endsAt + GRACE, 409, "too late");
  const prefix = `r/${code}/a/${n}/${pid}/`;
  const { blobs } = await store.list({ prefix });
  if (!blobs.length) await store.set(`${prefix}${c}-${Math.max(0, Math.round(ms))}`, "");
  return { ok: true };
}

export async function read(store, code, full) {
  const { state } = await room(store, code);
  if (!full) return { state };
  const { blobs } = await store.list({ prefix: `r/${code}/` });
  const players = [], answers = {};
  for (const { key } of blobs) {
    const [, , kind, a, b, c] = key.split("/");
    if (kind === "p") { const dot = b.lastIndexOf("."); players.push({ id: a, name: dec(b.slice(0, dot)), av: +b.slice(dot + 1) }); }
    if (kind === "a" && +a === state.n && !answers[b]) { const [ch, ms] = c.split("-").map(Number); answers[b] = { c: ch, ms }; }
  }
  return { players, answers };
}

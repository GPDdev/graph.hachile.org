import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import catalogue from "../../docs/groups.json" with { type: "json" };
import worker, { GraphStore } from "../index.js";

const origin = "https://graph.hachile.org";
const [a, b, c] = catalogue.slice(0, 3).map(group => group.id).sort();
const token = "a".repeat(64);
const entry = { token, consent: true, groups: [a, b] };
const empty = { edges: [], threshold: 3 };

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const sql = {
    exec(statement, ...params) {
      const results = db.prepare(statement).all(...params);
      return { toArray: () => results };
    },
  };
  const store = new GraphStore({ storage: { sql } });
  const env = {
    SITE_ORIGIN: origin,
    GRAPH: {
      getByName(name) {
        assert.equal(name, "graph-v1");
        return { fetch: (url, init) => store.fetch(new Request(url, init)) };
      },
    },
    WRITES: { limit: () => ({ success: true }) },
  };
  async function call(method, input, from = origin, path = method === "GET" ? "graph" : "participation") {
    const body = input && JSON.stringify(input);
    const headers = new Headers({ "Content-Type": "application/json" });
    if (from) headers.set("Origin", from);
    if (body) headers.set("Content-Length", String(Buffer.byteLength(body)));
    const request = new Request("https://graph-api.hachile.org/api/" + path, { method, body, headers });
    const response = await worker.fetch(request, env);
    const result = response.status === 204 ? null : await response.json();
    return { status: response.status, headers: response.headers, result };
  }
  return { db, env, call };
}

test("only distinct credentials count, never expose a raw selection or token", async t => {
  const { db, call } = fixture(t);
  assert.deepEqual((await call("GET")).result, empty);
  for (const prefix of ["a", "b", "b"]) {
    const data = { token: prefix.repeat(64), groups: [b, c, a], consent: true };
    assert.deepEqual((await call("PUT", data)).result, { ok: true });
  }
  assert.deepEqual((await call("GET")).result, empty);
  const stored = db.prepare("SELECT token_hash, group_ids FROM participation ORDER BY token_hash").all();
  assert.equal(stored.length, 2);
  assert.ok(stored.some(row => row.token_hash === createHash("sha256").update(token).digest("hex")));
  assert.ok(stored.every(row => row.group_ids === JSON.stringify([a, b, c])));

  const third = { ...entry, token: "c".repeat(64) };
  await call("PUT", third);
  assert.deepEqual((await call("GET")).result, { edges: [{ a, b, count: 3 }], threshold: 3 });
  await call("PUT", { ...third, groups: [c, b] });
  assert.deepEqual((await call("GET")).result, { edges: [{ a: b, b: c, count: 3 }], threshold: 3 });
  for (let i = 0; i < 2; i++) {
    assert.deepEqual((await call("DELETE", { token: third.token })).result, { ok: true });
    assert.deepEqual((await call("GET")).result, empty);
  }
  assert.equal(db.prepare("SELECT count(*) AS n FROM participation").get().n, 2);
});

test("invalid input and throttled writes cannot replace an existing selection", async t => {
  const { db, call, env } = fixture(t);
  const ids = catalogue.slice(0, 11).map(group => group.id);
  assert.equal((await call("PUT", { ...entry, groups: ids.slice(0, 10) })).status, 200);
  for (const patch of [
    { consent: false }, { consent: 1 }, { consent: undefined },
    { groups: [a] }, { groups: [a, a] }, { groups: ids }, { groups: [a, "unknown-id"] },
    { groups: [a, null] }, { token: "123" }, { token: [token] }, { token: "A".repeat(64) },
  ]) {
    assert.equal((await call("PUT", { ...entry, ...patch })).status, 400);
  }
  assert.equal((await call("DELETE", { token: "invalid" })).status, 400);
  assert.equal((await call("PUT", { ...entry, padding: "a".repeat(4096) })).status, 413);
  env.WRITES.limit = () => ({ success: false });
  assert.equal((await call("PUT", entry)).status, 429);
  assert.equal(db.prepare("SELECT group_ids FROM participation").get().group_ids, JSON.stringify(ids.slice(0, 10).sort()));
});

test("enforce browser origin, CORS preflight, route and method restrictions", async t => {
  const { call } = fixture(t);
  assert.equal((await call("GET", null, null)).status, 200);
  const preflight = await call("OPTIONS");
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.equal(preflight.headers.get("access-control-allow-methods"), "PUT, DELETE");
  for (const from of [null, "https://invalid.example", "http://127.0.0.1:8031"]) {
    assert.equal((await call("OPTIONS", null, from)).status, 403);
    const reply = await call("PUT", entry, from);
    assert.equal(reply.status, 403);
    assert.equal(reply.headers.get("access-control-allow-origin"), null);
    assert.equal((await call("DELETE", { token }, from)).status, 403);
  }
  assert.equal((await call("GET", null, origin, "participation")).status, 405);
  assert.equal((await call("PUT", entry, origin, "graph")).status, 405);
  assert.equal((await call("GET", null, origin, "groups")).status, 404);
});

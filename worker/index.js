import catalogue from "../docs/groups.json" with { type: "json" };

const groupIds = new Set(catalogue.map(group => group.id));
const threshold = 3;

function validSelection(groups) {
  return Array.isArray(groups) && groups.length >= 2 && groups.length <= 10 &&
    new Set(groups).size === groups.length && groups.every(id => groupIds.has(id));
}

async function hashToken(token) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

// A single SQLite-backed Durable Object owns all selections. Each change is one
// statement, so a retry or concurrent update cannot leave a partial selection.
export class GraphStore {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS participation (
        token_hash TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
        group_ids TEXT NOT NULL CHECK (json_array_length(group_ids) BETWEEN 2 AND 10)
      ) WITHOUT ROWID
    `);
  }

  async fetch(request) {
    if (request.method === "GET") {
      // Selections are sorted and unique. Every token contributes at most once
      // to a given unordered pair. Only publish pairs still in the catalogue.
      const edges = this.sql.exec(`
        SELECT a.value AS a, b.value AS b, count(*) AS count
        FROM participation AS p, json_each(p.group_ids) AS a, json_each(p.group_ids) AS b
        WHERE a.key < b.key
        GROUP BY a.value, b.value HAVING count(*) >= ?
        ORDER BY count DESC, a.value, b.value
      `, threshold).toArray().filter(edge => groupIds.has(edge.a) && groupIds.has(edge.b));
      return Response.json({ edges, threshold });
    }

    const { hash, groups } = await request.json();
    if (request.method === "DELETE") {
      this.sql.exec("DELETE FROM participation WHERE token_hash = ?", hash);
    } else {
      this.sql.exec(`
        INSERT INTO participation (token_hash, group_ids) VALUES (?, ?)
        ON CONFLICT(token_hash) DO UPDATE SET group_ids = excluded.group_ids
      `, hash, JSON.stringify(groups));
    }
    return Response.json({ ok: true });
  }
}

export default {
  async fetch(request, env) {
    const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
    const fail = (status, error) => Response.json({ error }, { status, headers });
    const origin = request.headers.get("Origin");
    const method = request.method;
    if (origin !== env.SITE_ORIGIN && (origin !== null || method !== "GET")) {
      return fail(403, "请从社群图谱网站操作。");
    }
    if (origin) headers.set("Access-Control-Allow-Origin", origin);
    const path = new URL(request.url).pathname;
    if (path !== "/api/graph" && path !== "/api/participation") return fail(404, "接口不存在。");
    const methods = path === "/api/graph" ? ["GET"] : ["PUT", "DELETE"];
    if (method === "OPTIONS") {
      headers.set("Access-Control-Allow-Methods", methods.join(", "));
      headers.set("Access-Control-Allow-Headers", "Content-Type");
      headers.set("Access-Control-Max-Age", "3600");
      return new Response(null, { status: 204, headers });
    }
    if (!methods.includes(method)) return fail(405, "请求方式不受支持。");

    try {
      let body;
      if (method !== "GET") {
        const { success } = await env.WRITES.limit({ key: request.headers.get("CF-Connecting-IP") || "local" });
        if (!success) return fail(429, "操作过于频繁，请一分钟后再试。");
        if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
          return fail(415, "请提交 JSON 数据。");
        }
        const length = Number(request.headers.get("Content-Length"));
        if (!length || length > 4096) return fail(413, "提交内容为空或过长。");
        const data = await request.json().catch(() => null);
        if (typeof data?.token !== "string" || !/^[0-9a-f]{64}$/.test(data.token)) {
          return fail(400, "本机凭据无效。");
        }
        if (method === "PUT") {
          if (data.consent !== true) return fail(400, "请确认同意参与统计。");
          if (!validSelection(data.groups)) return fail(400, "请选择 2 至 10 个不同的社群。");
        }
        body = JSON.stringify({
          hash: await hashToken(data.token),
          groups: method === "PUT" ? data.groups.sort() : undefined,
        });
      }

      const store = env.GRAPH.getByName("graph-v1");
      const result = await store.fetch("https://graph.internal/", { method, body });
      headers.set("Content-Type", "application/json; charset=utf-8");
      return new Response(result.body, { status: result.status, headers });
    } catch {
      return fail(503, "图谱统计暂时不可用，请稍后再试。");
    }
  },
};

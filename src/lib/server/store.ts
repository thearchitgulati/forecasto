import "server-only";
import { createHash } from "node:crypto";
import type { AlertRecord, Trip } from "../alerts";
import type { Count } from "../stats";

// Alert records live in Upstash Redis (REST API, no SDK). Keys: `sub:<id>` per device and the set `subs` of all ids.
// A scheduler run costs two commands (SMEMBERS + MGET) however many users there are, plus one SET per alert sent.
// Local development falls back to memory. Production without Upstash returns null, so alerts switch themselves off
// instead of quietly losing data on a serverless instance.

type Cmd = (string | number)[];

interface Backend {
  run(cmds: Cmd[]): Promise<unknown[]>;
}

let commands = 0;
/** Redis commands issued by this instance since it started, for checking usage against the free tier. */
export const commandCount = () => commands;

function upstash(url: string, token: string): Backend {
  return {
    async run(cmds) {
      commands += cmds.length;
      const res = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(cmds),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`store ${res.status}`);
      const out = (await res.json()) as { result?: unknown; error?: string }[];
      const bad = out.find((o) => o.error);
      if (bad) throw new Error("store command failed");
      return out.map((o) => o.result);
    },
  };
}

type Mem = { kv: Map<string, string>; sets: Map<string, Set<string>> };
function memory(): Backend {
  const g = globalThis as unknown as { __fcMem?: Mem };
  const m = (g.__fcMem ??= { kv: new Map(), sets: new Map() });
  const set = (k: string) => m.sets.get(k) ?? m.sets.set(k, new Set()).get(k)!;
  return {
    async run(cmds) {
      commands += cmds.length;
      return cmds.map(([op, k, ...rest]) => {
        const key = String(k);
        switch (op) {
          case "GET":
            return m.kv.get(key) ?? null;
          case "SET":
            m.kv.set(key, String(rest[0]));
            return "OK";
          case "HINCRBY": {
            const h = JSON.parse(m.kv.get(key) ?? "{}") as Record<string, number>;
            h[String(rest[0])] = (h[String(rest[0])] ?? 0) + Number(rest[1]);
            m.kv.set(key, JSON.stringify(h));
            return h[String(rest[0])];
          }
          case "HGETALL":
            return Object.entries(JSON.parse(m.kv.get(key) ?? "{}") as Record<string, number>).flat();
          case "DEL":
            return m.kv.delete(key) ? 1 : 0;
          case "SADD":
            set(key).add(String(rest[0]));
            return 1;
          case "SREM":
            return set(key).delete(String(rest[0])) ? 1 : 0;
          case "SMEMBERS":
            return [...set(key)];
          case "MGET":
            return [key, ...rest].map((x) => m.kv.get(String(x)) ?? null);
          default:
            throw new Error(`unsupported ${op}`);
        }
      });
    },
  };
}

function backend(): Backend | null {
  // Vercel's Upstash integration names these KV_REST_API_*; a direct Upstash setup uses UPSTASH_REDIS_REST_*.
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) return upstash(url.replace(/\/$/, ""), token);
  return process.env.NODE_ENV === "production" ? null : memory();
}

export const storeConfigured = () => backend() !== null;

/** A stable id for a push subscription, so the same device always maps to one record. */
export const recordId = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex").slice(0, 32);

const key = (id: string) => `sub:${id}`;
const parse = (v: unknown): AlertRecord | null => {
  try {
    return typeof v === "string" ? (JSON.parse(v) as AlertRecord) : null;
  } catch {
    return null;
  }
};

export async function getRecord(id: string): Promise<AlertRecord | null> {
  const b = backend();
  if (!b) throw new Error("store not configured");
  const [v] = await b.run([["GET", key(id)]]);
  return parse(v);
}

export async function putRecord(r: AlertRecord): Promise<void> {
  const b = backend();
  if (!b) throw new Error("store not configured");
  await b.run([
    ["SET", key(r.id), JSON.stringify(r)],
    ["SADD", "subs", r.id],
  ]);
}

export async function deleteRecord(id: string): Promise<void> {
  const b = backend();
  if (!b) throw new Error("store not configured");
  await b.run([
    ["DEL", key(id)],
    ["SREM", "subs", id],
  ]);
}

/** Every record: two commands per 1,000 users. Ids whose record has gone are dropped from the index. */
export async function allRecords(): Promise<AlertRecord[]> {
  const b = backend();
  if (!b) throw new Error("store not configured");
  const [ids] = (await b.run([["SMEMBERS", "subs"]])) as [string[]];
  const out: AlertRecord[] = [];
  const stale: string[] = [];
  for (let i = 0; i < ids.length; i += 1000) {
    const chunk = ids.slice(i, i + 1000);
    const [vals] = (await b.run([["MGET", ...chunk.map(key)]])) as [unknown[]];
    vals.forEach((v, j) => {
      const r = parse(v);
      if (r) out.push(r);
      else stale.push(chunk[j]);
    });
  }
  if (stale.length) await b.run(stale.map((id) => ["SREM", "subs", id] as Cmd));
  return out;
}

export async function markSent(r: AlertRecord, trip: Trip, date: string, offset?: number, told?: AlertRecord["told"]): Promise<void> {
  await putRecord({ ...r, sent: { ...r.sent, [trip]: date }, offset: offset ?? r.offset, told: told ?? r.told });
}

/** The kill switch: while set, the scheduler sends nothing. Lives in Redis so it takes effect without a deploy. */
export async function isPaused(): Promise<boolean> {
  const b = backend();
  if (!b) return true;
  const [v] = await b.run([["GET", "paused"]]);
  return v === "1";
}

export async function setPaused(on: boolean): Promise<void> {
  const b = backend();
  if (!b) throw new Error("store not configured");
  await b.run([on ? ["SET", "paused", "1"] : ["DEL", "paused"]]);
}

const dayKey = (ms: number) => `stats:${new Date(ms).toISOString().slice(0, 10)}`;

/** Adds to today's total. Counting must never break the thing being counted, so failures are swallowed. */
export async function bump(count: Count, by = 1): Promise<void> {
  try {
    await backend()?.run([["HINCRBY", dayKey(Date.now()), count, by]]);
  } catch {
    /* a missed count is acceptable */
  }
}

/** Totals for the last `days` days (UTC), newest first. */
export async function readStats(days: number): Promise<{ date: string; counts: Record<string, number> }[]> {
  const b = backend();
  if (!b) throw new Error("store not configured");
  const keys = Array.from({ length: days }, (_, i) => dayKey(Date.now() - i * 86400_000));
  const rows = (await b.run(keys.map((k) => ["HGETALL", k] as Cmd))) as (string | number)[][];
  return keys.map((k, i) => {
    const counts: Record<string, number> = {};
    for (let j = 0; j + 1 < rows[i].length; j += 2) counts[String(rows[i][j])] = Number(rows[i][j + 1]);
    return { date: k.slice(6), counts };
  });
}

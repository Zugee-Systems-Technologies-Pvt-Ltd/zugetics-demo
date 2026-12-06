// netlify/functions/stats.mjs
// GET /api/stats?days=30 with header "x-stats-key: <STATS_KEY>": the counter's totals for the
// private page publish/stats.html. STATS_KEY is a secret environment variable set in Netlify
// (production only), never in this repository.
import { getStore } from "@netlify/blobs";
import { lastDays, parseKey, sameSecret, summarise } from "../lib/stats-core.mjs";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req) => {
  const expected = Netlify.env.get("STATS_KEY");
  if (!expected) return json({ error: "STATS_KEY is not set for this deploy" }, 503);
  if (!sameSecret(req.headers.get("x-stats-key"), expected)) return json({ error: "Wrong password" }, 401);

  const days = lastDays(Number(new URL(req.url).searchParams.get("days")) || 30);
  const store = getStore("zugetics-stats");
  const lists = await Promise.all(days.map((d) => store.list({ prefix: `d/${d}/` })));
  const records = lists.flatMap((l) => l.blobs.map((b) => parseKey(b.key)).filter(Boolean));
  return json(summarise(records, days));
};

export const config = { path: "/api/stats" };

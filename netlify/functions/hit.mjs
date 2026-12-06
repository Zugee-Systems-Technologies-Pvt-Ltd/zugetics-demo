// netlify/functions/hit.mjs
// POST /api/hit: records one demo event (visit, screen viewed, tour, WhatsApp click). See
// netlify/lib/stats-core.mjs for what is stored. Always answers 204 so the demo never waits on it.
import { getStore } from "@netlify/blobs";
import { eventKey } from "../lib/stats-core.mjs";

export default async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  try {
    const text = await req.text();
    if (text.length > 1000) return new Response(null, { status: 204 });
    const key = eventKey(JSON.parse(text));
    if (key) await getStore("zugetics-stats").set(key, "1");
  } catch {
    // A bad body or a storage hiccup only loses one count.
  }
  return new Response(null, { status: 204 });
};

export const config = { path: "/api/hit" };

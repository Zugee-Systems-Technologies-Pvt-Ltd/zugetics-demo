// netlify/lib/stats-core.mjs
// The visit counter's logic, kept free of Netlify imports so tests can run it with a fake store.
//
// Privacy: no cookies, no IP address, no names. A visitor is a random id the demo keeps in the
// browser's localStorage. Every event is stored as one tiny blob ("1") whose KEY holds the whole
// record, so the stats page only lists keys (one list call per day) and two visitors writing at
// the same moment never overwrite each other:
//   d/<YYYY-MM-DD>/<type>.<source>.<device>.<detail>.<visitor>.<time><random>

// tour_skip: a visitor left the tour early; its detail is the step, e.g. "3-everything-about-one-trip".
export const EVENT_TYPES = ["visit", "view", "tour_start", "tour_done", "tour_skip", "wa_click"];
export const DEVICES = ["phone", "computer"];
const MAX_DAYS = 90;

/** Lower-case letters, digits and hyphens only, at most `max` characters; "-" when empty. */
export function token(value, max = 24) {
  const t = String(value ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max);
  return t || "-";
}

/** India date for an instant, as YYYY-MM-DD (the owner reads the stats in IST). */
export function istDay(ms) {
  return new Date(ms + 5.5 * 3600e3).toISOString().slice(0, 10);
}

/** Turns a request body into a blob key, or null if it is not a valid event. */
export function eventKey(body, now = Date.now(), rand = Math.random) {
  if (!body || typeof body !== "object" || !EVENT_TYPES.includes(body.type)) return null;
  const visitor = token(body.vid, 16);
  if (visitor === "-") return null;
  const device = DEVICES.includes(body.device) ? body.device : "computer";
  const tail = `${now.toString(36)}${Math.floor(rand() * 1e6).toString(36)}`;
  return `d/${istDay(now)}/${body.type}.${token(body.src)}.${device}.${token(body.detail, 40)}.${visitor}.${tail}`;
}

/** Parses a key back into its record, or null if it was not written by eventKey. */
export function parseKey(key) {
  const m = /^d\/(\d{4}-\d{2}-\d{2})\/([a-z_]+)\.([a-z0-9-]+)\.([a-z]+)\.([a-z0-9-]+)\.([a-z0-9-]+)\.[a-z0-9]+$/.exec(key);
  return m && { day: m[1], type: m[2], src: m[3], device: m[4], detail: m[5], vid: m[6] };
}

/** The last `days` India dates, newest first. */
export function lastDays(days, now = Date.now()) {
  const n = Math.min(Math.max(Math.floor(days) || 30, 1), MAX_DAYS);
  return Array.from({ length: n }, (_, i) => istDay(now - i * 864e5));
}

const bump = (obj, key, by = 1) => { obj[key] = (obj[key] || 0) + by; };
const sorted = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]);

/** Adds up event records into the numbers the stats page shows. */
export function summarise(records, days) {
  const perDay = Object.fromEntries(days.map((d) => [d, { visits: 0, visitors: new Set(), tours: 0, wa: 0 }]));
  const visitors = new Set(), waVisitors = new Set(), sources = {}, devices = {}, views = {}, tourLeft = {};
  const totals = { visits: 0, tour_start: 0, tour_done: 0, tour_skip: 0, wa_click: 0 };
  for (const r of records) {
    const day = perDay[r.day];
    if (!day) continue;
    if (r.type === "visit") {
      totals.visits++; day.visits++; day.visitors.add(r.vid); visitors.add(r.vid);
      bump(sources, r.src === "-" ? "direct" : r.src); bump(devices, r.device);
    } else if (r.type === "view") bump(views, r.detail);
    else {
      totals[r.type]++;
      if (r.type === "tour_done") day.tours++;
      if (r.type === "tour_skip") bump(tourLeft, r.detail);
      if (r.type === "wa_click") { day.wa++; waVisitors.add(r.vid); }
    }
  }
  return {
    days: days.length,
    totals: { ...totals, visitors: visitors.size, wa_visitors: waVisitors.size },
    perDay: days.map((d) => ({ day: d, visits: perDay[d].visits, visitors: perDay[d].visitors.size, tours: perDay[d].tours, wa: perDay[d].wa })),
    sources: sorted(sources),
    devices: sorted(devices),
    views: sorted(views),
    // In tour order (by the step number at the start of each detail), not by count.
    tourLeft: Object.entries(tourLeft).sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10))
  };
}

/** Constant-time comparison of the stats password. */
export function sameSecret(given, expected) {
  if (typeof given !== "string" || typeof expected !== "string" || !expected) return false;
  let diff = given.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (given.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  return diff === 0;
}

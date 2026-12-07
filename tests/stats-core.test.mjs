// tests/stats-core.test.mjs  (run: npm test)
// The visit counter: event keys hold nothing personal, round-trip through parseKey, and add up
// correctly; the stats password check rejects near misses.
import test from "node:test";
import assert from "node:assert/strict";
import { eventKey, lastDays, parseKey, sameSecret, summarise, token } from "../netlify/lib/stats-core.mjs";

const NOW = Date.parse("2026-12-06T18:45:00Z"); // 00:15 on 7 Dec in India
const key = (body, i = 0) => eventKey(body, NOW + i, () => 0.5);

test("an event becomes a key under its India date and parses back", () => {
  const k = key({ type: "wa_click", vid: "abc123", device: "phone", src: "WhatsApp", detail: "" });
  assert.match(k, /^d\/2026-12-07\/wa_click\.whatsapp\.phone\.-\.abc123\./);
  assert.deepEqual(parseKey(k), { day: "2026-12-07", type: "wa_click", src: "whatsapp", device: "phone", detail: "-", vid: "abc123" });
});

test("bad or unknown events are dropped, odd text is made safe", () => {
  assert.equal(key({ type: "hack", vid: "a" }), null);
  assert.equal(key({ type: "visit", vid: "" }), null);
  assert.equal(key(null), null);
  const k = key({ type: "view", vid: "v1", device: "tablet", src: "a.b/c?d", detail: "../../etc" });
  assert.ok(!k.slice(2).includes("/d") || k.split("/").length === 3, k);
  assert.equal(parseKey(k).device, "computer");
  assert.equal(token("A.B/C?D"), "a-b-c-d");
});

test("totals: visits, distinct visitors, sources, tours and WhatsApp clicks", () => {
  const ev = [
    { type: "visit", vid: "v1", device: "phone", src: "whatsapp" },
    { type: "visit", vid: "v1", device: "phone", src: "whatsapp" },
    { type: "visit", vid: "v2", device: "computer", src: "" },
    { type: "view", vid: "v1", device: "phone", detail: "trips" },
    { type: "tour_start", vid: "v2", device: "computer" },
    { type: "tour_done", vid: "v2", device: "computer" },
    { type: "tour_skip", vid: "v1", device: "phone", detail: "3-Everything about one trip" },
    { type: "tour_skip", vid: "v3", device: "phone", detail: "1-Bookings and quotes" },
    { type: "wa_click", vid: "v1", device: "phone" },
    { type: "wa_click", vid: "v1", device: "phone" }
  ];
  const records = ev.map((e, i) => parseKey(key(e, i)));
  const s = summarise(records, lastDays(7, NOW));
  assert.deepEqual(s.totals, { visits: 3, tour_start: 1, tour_done: 1, tour_skip: 2, wa_click: 2, visitors: 2, wa_visitors: 1 });
  assert.deepEqual(s.tourLeft, [["1-bookings-and-quotes", 1], ["3-everything-about-one-trip", 1]]);
  assert.deepEqual(s.sources, [["whatsapp", 2], ["direct", 1]]);
  assert.deepEqual(s.views, [["trips", 1]]);
  assert.deepEqual(s.perDay[0], { day: "2026-12-07", visits: 3, visitors: 2, tours: 1, wa: 2 });
});

test("the period is capped and newest first", () => {
  assert.equal(lastDays(500, NOW).length, 90);
  assert.equal(lastDays(0, NOW).length, 30);
  assert.equal(lastDays(2, NOW)[0], "2026-12-07");
});

test("password check", () => {
  assert.ok(sameSecret("correct-horse", "correct-horse"));
  assert.ok(!sameSecret("correct-hors", "correct-horse"));
  assert.ok(!sameSecret("correct-horsf", "correct-horse"));
  assert.ok(!sameSecret(null, "x"));
  assert.ok(!sameSecret("", ""));
});

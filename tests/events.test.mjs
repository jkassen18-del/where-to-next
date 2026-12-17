import { test } from "node:test";
import assert from "node:assert/strict";
import { ageLabel, buildIcs, daysUntil, formatPrice, matchesWhen, primaryCategory, splitPlans } from "../src/lib/events.ts";
import { parseRoute, routePath } from "../src/lib/router.ts";

// 17 Dec 2026 20:00 SAST
const NOW = new Date("2026-12-17T18:00:00Z");

test("daysUntil counts South African calendar days", () => {
  assert.equal(daysUntil("2026-12-17T21:00:00+02:00", NOW), 0);
  assert.equal(daysUntil("2026-12-18T00:30:00+02:00", NOW), 1, "after midnight SAST is tomorrow");
  assert.equal(daysUntil("2026-12-16T21:00:00+02:00", NOW), -1);
});

test("matchesWhen splits tonight, this week and later", () => {
  assert.ok(matchesWhen("2026-12-17T22:00:00+02:00", "tonight", NOW));
  assert.ok(matchesWhen("2026-12-24T22:00:00+02:00", "week", NOW));
  assert.ok(!matchesWhen("2026-12-25T22:00:00+02:00", "week", NOW));
  assert.ok(matchesWhen("2026-12-25T22:00:00+02:00", "later", NOW));
  assert.ok(!matchesWhen("2026-12-16T22:00:00+02:00", "week", NOW), "past events never match");
});

test("formatPrice, ageLabel and primaryCategory format display values", () => {
  assert.equal(formatPrice(0, "confirmation_only"), "Free");
  assert.equal(formatPrice(250, "free_entry"), "Free");
  assert.equal(formatPrice(1500, "external_link"), "R1,500");
  assert.equal(ageLabel("all"), "All ages");
  assert.equal(ageLabel("18"), "18+");
  assert.equal(primaryCategory({ categories: "Amapiano, Afrobeats" }), "Amapiano");
  assert.equal(primaryCategory({ categories: null }), "Event");
});

test("splitPlans orders upcoming soonest first and past latest first", () => {
  const e = (id, start_at) => ({ id, start_at });
  const { upcoming, past } = splitPlans(
    [e("a", "2026-12-20T20:00:00+02:00"), e("b", "2026-12-17T20:00:00+02:00"), e("c", "2026-12-01T20:00:00+02:00"), e("d", "2026-12-10T20:00:00+02:00")],
    NOW,
  );
  assert.deepEqual(upcoming.map((x) => x.id), ["b", "a"]);
  assert.deepEqual(past.map((x) => x.id), ["d", "c"]);
});

test("buildIcs uses UTC times, escapes text and links the event", () => {
  const ics = buildIcs({
    id: "e1", title: "Late; loud, good", description: "", start_at: "2026-12-17T20:00:00+02:00", end_at: null,
    venue_name: "Room", address: "1 Main Rd", city: "Johannesburg",
  }, "https://wheretonext.pro");
  assert.match(ics, /DTSTART:20261217T180000Z/);
  assert.match(ics, /DTEND:20261217T220000Z/);
  assert.match(ics, /SUMMARY:Late\\; loud\\, good/);
  assert.match(ics, /URL:https:\/\/wheretonext.pro\/events\/e1/);
});

test("router parses paths and legacy share links", () => {
  assert.deepEqual(parseRoute("/"), { name: "discover", search: false });
  assert.deepEqual(parseRoute("/search"), { name: "discover", search: true });
  assert.deepEqual(parseRoute("/plans"), { name: "plans" });
  assert.deepEqual(parseRoute("/events/wtn-demo-jhb-01"), { name: "event", id: "wtn-demo-jhb-01" });
  assert.deepEqual(parseRoute("/", "?event=abc"), { name: "event", id: "abc" });
  assert.equal(routePath({ name: "event", id: "a b" }), "/events/a%20b");
  assert.deepEqual(parseRoute("/unknown"), { name: "discover", search: false });
});

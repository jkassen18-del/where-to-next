import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
  APP_ENV: "staging" | "production";
};

type EventRow = {
  id: string;
  title: string;
  description: string;
  cover_image_url: string | null;
  start_at: string;
  end_at: string | null;
  timezone: string;
  ticket_mode: string;
  price_zar: number;
  age_restriction: string;
  is_verified: number;
  is_demo: number;
  venue_name: string;
  address: string;
  city: string;
  province: string;
  categories: string | null;
};

const app = new Hono<{ Bindings: Bindings }>();

function isSessionId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

app.get("/api/health", async (c) => {
  try {
    await c.env.DB.prepare("SELECT 1 AS ok").first();
    return c.json({
      status: "ok",
      app: "where-to-next",
      environment: c.env.APP_ENV,
      database: "connected"
    });
  } catch {
    return c.json({
      status: "degraded",
      app: "where-to-next",
      environment: c.env.APP_ENV,
      database: "unavailable"
    }, 503);
  }
});

app.get("/api/events", async (c) => {
  const city = (c.req.query("city") || "Johannesburg").trim().slice(0, 80);
  const category = (c.req.query("category") || "").trim().slice(0, 50);
  const search = (c.req.query("search") || "").trim().slice(0, 100);
  const filters = [
    "e.status = 'published'",
    "(e.is_demo = 0 OR ? = 'staging')",
    "v.city = ?",
    "e.start_at >= strftime('%Y-%m-%dT%H:%M:%S+00:00', 'now', '-1 day')"
  ];
  const params: Array<string> = [c.env.APP_ENV, city];

  if (category && category.toLowerCase() !== "all") {
    filters.push("EXISTS (SELECT 1 FROM event_interests ei JOIN interests i ON i.id = ei.interest_id WHERE ei.event_id = e.id AND lower(i.name) = lower(?))");
    params.push(category);
  }

  if (search) {
    filters.push("(lower(e.title) LIKE lower(?) OR lower(e.description) LIKE lower(?) OR lower(v.name) LIKE lower(?))");
    const term = "%" + search + "%";
    params.push(term, term, term);
  }

  const sql =
    "SELECT e.id, e.title, e.description, e.cover_image_url, e.start_at, e.end_at, e.timezone, " +
    "e.ticket_mode, e.price_zar, e.age_restriction, e.is_verified, e.is_demo, " +
    "v.name AS venue_name, v.address, v.city, v.province, " +
    "GROUP_CONCAT(i.name, ', ') AS categories " +
    "FROM events e JOIN venues v ON v.id = e.venue_id " +
    "LEFT JOIN event_interests ei ON ei.event_id = e.id " +
    "LEFT JOIN interests i ON i.id = ei.interest_id " +
    "WHERE " + filters.join(" AND ") +
    " GROUP BY e.id ORDER BY e.start_at ASC LIMIT 60";

  const result = await c.env.DB.prepare(sql).bind(...params).all<EventRow>();
  return c.json({ events: result.results || [], city, environment: c.env.APP_ENV });
});

app.get("/api/events/:id", async (c) => {
  const event = await c.env.DB.prepare(
    "SELECT e.id, e.title, e.description, e.cover_image_url, e.start_at, e.end_at, e.timezone, " +
    "e.ticket_mode, e.price_zar, e.age_restriction, e.is_verified, e.is_demo, " +
    "v.name AS venue_name, v.address, v.city, v.province, " +
    "GROUP_CONCAT(i.name, ', ') AS categories " +
    "FROM events e JOIN venues v ON v.id = e.venue_id " +
    "LEFT JOIN event_interests ei ON ei.event_id = e.id " +
    "LEFT JOIN interests i ON i.id = ei.interest_id " +
    "WHERE e.id = ? AND e.status = 'published' AND (e.is_demo = 0 OR ? = 'staging') " +
    "GROUP BY e.id"
  ).bind(c.req.param("id"), c.env.APP_ENV).first<EventRow>();

  if (!event) return c.json({ error: "Event not found." }, 404);
  return c.json({ event });
});

app.get("/api/me/rsvps", async (c) => {
  const sessionId = c.req.query("sessionId");
  if (!isSessionId(sessionId)) {
    return c.json({ error: "A valid temporary session is required." }, 400);
  }

  const result = await c.env.DB.prepare(
    "SELECT event_id FROM event_rsvps WHERE guest_session_id = ? AND status = 'going'"
  ).bind(sessionId).all<{ event_id: string }>();

  return c.json({ eventIds: (result.results || []).map((row) => row.event_id) });
});

app.post("/api/events/:id/rsvp", async (c) => {
  const eventId = c.req.param("id");
  const body = await c.req.json<{ sessionId?: string }>().catch(() => null);

  if (!body || !isSessionId(body.sessionId)) {
    return c.json({ error: "A valid temporary session is required." }, 400);
  }

  const event = await c.env.DB.prepare(
    "SELECT id FROM events WHERE id = ? AND status = 'published' AND (is_demo = 0 OR ? = 'staging')"
  ).bind(eventId, c.env.APP_ENV).first<{ id: string }>();

  if (!event) {
    return c.json({ error: "This event is no longer available." }, 404);
  }

  await c.env.DB.prepare(
    "INSERT INTO event_rsvps (id, event_id, guest_session_id, status) " +
    "VALUES (lower(hex(randomblob(16))), ?, ?, 'going') " +
    "ON CONFLICT(event_id, guest_session_id) DO UPDATE SET status = 'going', updated_at = CURRENT_TIMESTAMP"
  ).bind(eventId, body.sessionId).run();

  return c.json({ eventId, status: "going" }, 201);
});

app.delete("/api/events/:id/rsvp", async (c) => {
  const sessionId = c.req.query("sessionId");
  if (!isSessionId(sessionId)) {
    return c.json({ error: "A valid temporary session is required." }, 400);
  }

  await c.env.DB.prepare(
    "DELETE FROM event_rsvps WHERE event_id = ? AND guest_session_id = ?"
  ).bind(c.req.param("id"), sessionId).run();

  return c.json({ status: "removed" });
});

app.notFound((c) => c.json({ error: "Not found." }, 404));

app.onError((error, c) => {
  console.error("WTN API error", error);
  return c.json({ error: "The request could not be completed." }, 500);
});

export default app;
import type { EventItem } from "./events";

const SESSION_KEY = "wtn-temporary-session";

/** Random temporary session for RSVPs. Not an account and not proof of attendance. */
export function guestSession(): string {
  let value = sessionStorage.getItem(SESSION_KEY);
  if (!value) {
    value = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, value);
  }
  return value;
}

async function json<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || fallback);
  }
  return await response.json() as T;
}

export async function fetchEvents(params: { city: string; category: string; search: string }, signal?: AbortSignal) {
  const query = new URLSearchParams({ city: params.city });
  if (params.category !== "All") query.set("category", params.category);
  if (params.search.trim()) query.set("search", params.search.trim());
  const data = await json<{ events: EventItem[] }>(await fetch(`/api/events?${query}`, { signal }), "Could not load events.");
  return data.events || [];
}

export async function fetchEvent(id: string, signal?: AbortSignal) {
  const data = await json<{ event: EventItem }>(
    await fetch(`/api/events/${encodeURIComponent(id)}`, { signal }),
    "This event is no longer available.",
  );
  return data.event;
}

export async function fetchPlanIds(session: string, signal?: AbortSignal) {
  const data = await json<{ eventIds: string[] }>(
    await fetch(`/api/me/rsvps?sessionId=${encodeURIComponent(session)}`, { signal }),
    "Could not load your plans.",
  );
  return data.eventIds || [];
}

export async function setGoing(eventId: string, session: string, going: boolean) {
  const base = `/api/events/${encodeURIComponent(eventId)}/rsvp`;
  const response = going
    ? await fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: session }) })
    : await fetch(`${base}?sessionId=${encodeURIComponent(session)}`, { method: "DELETE" });
  await json(response, "That plan could not be updated. Try again.");
}

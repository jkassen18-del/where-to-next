export type EventItem = {
  id: string;
  title: string;
  description: string;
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
  cover_image_url?: string | null;
};

export type When = "tonight" | "week" | "later";

const ZONE = "Africa/Johannesburg";
const DAY_MS = 86_400_000;

/** Calendar date (YYYY-MM-DD) of an instant in South African time. */
export function localDay(value: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(typeof value === "string" ? new Date(value) : value);
}

/** Whole calendar days from today (SAST) to the event start. Negative means past. */
export function daysUntil(startAt: string, now: Date = new Date()): number {
  return Math.round((Date.parse(localDay(startAt)) - Date.parse(localDay(now))) / DAY_MS);
}

export function matchesWhen(startAt: string, when: When, now: Date = new Date()): boolean {
  const days = daysUntil(startAt, now);
  if (days < 0) return false;
  if (when === "tonight") return days === 0;
  if (when === "week") return days <= 7;
  return days > 7;
}

export function dateBadge(startAt: string): { month: string; day: string } {
  const date = new Date(startAt);
  return {
    month: new Intl.DateTimeFormat("en-ZA", { month: "short", timeZone: ZONE }).format(date),
    day: new Intl.DateTimeFormat("en-ZA", { day: "numeric", timeZone: ZONE }).format(date),
  };
}

export function formatDate(startAt: string): string {
  return new Intl.DateTimeFormat("en-ZA", { weekday: "short", day: "numeric", month: "short", timeZone: ZONE })
    .format(new Date(startAt));
}

export function formatTime(startAt: string): string {
  return new Intl.DateTimeFormat("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONE })
    .format(new Date(startAt));
}

export function relativeDay(startAt: string, now: Date = new Date()): string {
  const days = daysUntil(startAt, now);
  if (days === 0) return "Tonight";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `In ${days} days`;
  if (days === -1) return "Yesterday";
  return `${Math.abs(days)} days ago`;
}

export function formatPrice(priceZar: number, ticketMode: string): string {
  if (ticketMode === "free_entry" || priceZar === 0) return "Free";
  return `R${Math.round(priceZar).toLocaleString("en-ZA").replace(/\s/g, ",")}`;
}

export function ageLabel(age: string): string {
  return age === "all" ? "All ages" : `${age}+`;
}

export function primaryCategory(event: Pick<EventItem, "categories">): string {
  return (event.categories || "Event").split(",")[0].trim();
}

export function splitPlans(events: EventItem[], now: Date = new Date()) {
  const upcoming = events.filter((e) => daysUntil(e.start_at, now) >= 0)
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const past = events.filter((e) => daysUntil(e.start_at, now) < 0)
    .sort((a, b) => b.start_at.localeCompare(a.start_at));
  return { upcoming, past };
}

function icsStamp(value: string): string {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** iCalendar file for one event, with UTC start and end times. */
export function buildIcs(event: EventItem, origin: string): string {
  const escape = (value: string) => value.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const end = event.end_at || new Date(Date.parse(event.start_at) + 4 * 3_600_000).toISOString();
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Where To Next//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@wheretonext.pro`,
    `DTSTAMP:${icsStamp(new Date().toISOString())}`,
    `DTSTART:${icsStamp(event.start_at)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${escape(event.title)}`,
    `LOCATION:${escape(`${event.venue_name}, ${event.address}, ${event.city}`)}`,
    `DESCRIPTION:${escape(event.description)}`,
    `URL:${origin}/events/${encodeURIComponent(event.id)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

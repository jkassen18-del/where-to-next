import { useEffect, useMemo, useRef, useState, type FC } from "react";
import { EventCard } from "../components/EventCard";
import { Icon } from "../components/Icon";
import { EmptyState, ErrorState, LoadingGrid } from "../components/ui";
import { fetchEvents } from "../lib/api";
import { matchesWhen, type EventItem, type When } from "../lib/events";

export const CITIES = ["Johannesburg", "Pretoria", "Cape Town", "Durban", "Gqeberha", "Bloemfontein", "Stellenbosch", "East London"];
const CATEGORIES = ["All", "Amapiano", "House", "Hip-Hop", "Techno", "Live music", "Day party", "Afrobeats"];
const WHEN: { id: When; label: string }[] = [
  { id: "tonight", label: "Tonight" },
  { id: "week", label: "This week" },
  { id: "later", label: "Later" },
];
const HEADING: Record<When, string> = { tonight: "Tonight", week: "This week", later: "Coming up" };

function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-ZA", { hour: "numeric", hour12: false, timeZone: "Africa/Johannesburg" }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

interface DiscoverProps {
  city: string;
  onCity: (city: string) => void;
  searchMode: boolean;
  goingIds: string[];
  busyId: string;
  onOpen: (id: string) => void;
  onToggleGoing: (event: EventItem) => void;
}

export const Discover: FC<DiscoverProps> = ({ city, onCity, searchMode, goingIds, busyId, onOpen, onToggleGoing }) => {
  const [when, setWhen] = useState<When>("week");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(searchMode);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchMode) {
      setSearchOpen(true);
      window.setTimeout(() => searchRef.current?.focus(), 0);
    }
  }, [searchMode]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const timer = window.setTimeout(() => {
      fetchEvents({ city, category, search }, controller.signal)
        .then((list) => { setEvents(list); setLoading(false); })
        .catch((cause: unknown) => {
          if (cause instanceof DOMException && cause.name === "AbortError") return;
          setError(cause instanceof Error ? cause.message : "Could not load events.");
          setLoading(false);
        });
    }, search ? 220 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [city, category, search, attempt]);

  const visible = useMemo(() => events.filter((e) => matchesWhen(e.start_at, when)), [events, when]);
  const hasFilters = category !== "All" || search.trim() !== "";

  const segmented = (className: string) => (
    <div className={`seg ${className}`} role="group" aria-label="When">
      {WHEN.map((w) => (
        <button key={w.id} type="button" aria-pressed={when === w.id} onClick={() => setWhen(w.id)}>{w.label}</button>
      ))}
    </div>
  );

  return (
    <main className="page">
      <div className="greeting mobile-only">
        <div>
          <p className="secondary small">{greeting()}</p>
          <h1>Where to next?</h1>
        </div>
        <button type="button" className="icon-btn" aria-label="Search events" aria-expanded={searchOpen}
          onClick={() => { setSearchOpen((o) => !o); window.setTimeout(() => searchRef.current?.focus(), 0); }}>
          <Icon name="search" />
        </button>
      </div>

      <div className="page-head desktop-only">
        <div>
          <h1 className="display">{HEADING[when]} in {city}</h1>
          <p className="secondary" style={{ marginTop: 8 }}>
            {loading ? "Loading events" : `${visible.length} ${visible.length === 1 ? "event" : "events"}`}. Times are SAST.
          </p>
        </div>
        {segmented("seg-when")}
      </div>

      <label className="loc-btn">
        <Icon name="pin" size={16} />
        <span className="sr-only">City</span>
        <select value={city} onChange={(e) => onCity(e.target.value)}>
          {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Icon name="chevron-down" size={14} className="secondary" />
      </label>

      {segmented("mobile-only")}

      <div className="filters">
        <label className={`search ${searchOpen ? "" : "desktop-only"}`}>
          <span className="sr-only">Search events</span>
          <input ref={searchRef} className="input input-pill" type="search" value={search}
            onChange={(e) => setSearch(e.target.value)} placeholder="Search events, venues or sounds" />
        </label>
        <div className="chip-row" role="group" aria-label="Genre">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
      ) : loading ? (
        <LoadingGrid />
      ) : visible.length === 0 ? (
        <EmptyState
          title={when === "tonight" ? "Nothing on tonight" : when === "week" ? "Nothing on this week" : "Nothing listed later"}
          action={hasFilters ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCategory("All"); setSearch(""); }}>Clear filters</button>
          ) : when !== "later" ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setWhen(when === "tonight" ? "week" : "later")}>
              {when === "tonight" ? "See this week" : "See later"}
            </button>
          ) : undefined}
        >
          {hasFilters ? "No events match these filters." : `Try another time range or city.`}
        </EmptyState>
      ) : (
        <ul className="event-grid" aria-label="Events">
          {visible.map((event) => (
            <EventCard key={event.id} event={event} going={goingIds.includes(event.id)} busy={busyId === event.id}
              onOpen={onOpen} onToggleGoing={onToggleGoing} />
          ))}
        </ul>
      )}
    </main>
  );
};

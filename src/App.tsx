import { useEffect, useMemo, useRef, useState } from "react";

type EventItem = {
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
};

const categories = ["All", "Amapiano", "House", "Hip-Hop", "Techno", "Live music", "Day party", "Afrobeats"];
const cities = ["Johannesburg", "Pretoria", "Cape Town", "Durban", "Gqeberha", "Bloemfontein", "Stellenbosch", "East London"];

function sessionId() {
  const key = "wtn-temporary-session";
  let value = sessionStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    sessionStorage.setItem(key, value);
  }
  return value;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Johannesburg"
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Johannesburg"
  }).format(new Date(value));
}

function formatPrice(value: number, mode: string) {
  if (mode === "free_entry" || value === 0) return "Free entry";
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0
  }).format(value);
}

function coverTone(categoriesText: string | null) {
  const value = (categoriesText || "").toLowerCase();
  if (value.includes("amapiano") || value.includes("afro")) return "cover--wine";
  if (value.includes("house") || value.includes("techno")) return "cover--ember";
  if (value.includes("live")) return "cover--violet";
  if (value.includes("day")) return "cover--sun";
  return "cover--night";
}

function Icon({ name, size = 18 }: { name: "search" | "pin" | "arrow" | "calendar" | "close" | "share" | "ticket" | "check"; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  if (name === "search") return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === "pin") return <svg {...common}><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>;
  if (name === "arrow") return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  if (name === "calendar") return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>;
  if (name === "close") return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  if (name === "share") return <svg {...common}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" /></svg>;
  if (name === "ticket") return <svg {...common}><path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3Z" /><path d="M13 4v12" strokeDasharray="2 2" /></svg>;
  return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
}

export default function App() {
  const [city, setCity] = useState("Johannesburg");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [going, setGoing] = useState<string[]>([]);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [view, setView] = useState<"discover" | "going">("discover");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyEvent, setBusyEvent] = useState("");
  const [notice, setNotice] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const guest = useMemo(() => sessionId(), []);

  async function loadEvents(signal?: AbortSignal) {
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ city });
    if (category !== "All") query.set("category", category);
    if (search.trim()) query.set("search", search.trim());

    try {
      const [eventsResponse, rsvpResponse] = await Promise.all([
        fetch("/api/events?" + query.toString(), { signal }),
        fetch("/api/me/rsvps?sessionId=" + encodeURIComponent(guest), { signal })
      ]);
      if (!eventsResponse.ok) throw new Error("Could not load events.");
      if (!rsvpResponse.ok) throw new Error("Could not load your plans.");
      const eventsData = await eventsResponse.json() as { events: EventItem[] };
      const rsvpData = await rsvpResponse.json() as { eventIds: string[] };
      setEvents(eventsData.events || []);
      setGoing(rsvpData.eventIds || []);
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadEvents(controller.signal), 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [city, category, search, guest]);

  useEffect(() => {
    if (selected && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [selected]);

  useEffect(() => {
    const sharedEventId = new URLSearchParams(window.location.search).get("event");
    if (!sharedEventId) return;

    const controller = new AbortController();
    void fetch("/api/events/" + encodeURIComponent(sharedEventId), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("This shared event is no longer available.");
        return await response.json() as { event: EventItem };
      })
      .then(({ event }) => {
        setSelected(event);
        const url = new URL(window.location.href);
        url.searchParams.delete("event");
        window.history.replaceState({}, "", url.pathname + url.hash);
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setNotice(cause instanceof Error ? cause.message : "This shared event is no longer available.");
      });

    return () => controller.abort();
  }, []);

  async function toggleGoing(event: EventItem) {
    setBusyEvent(event.id);
    setNotice("");
    try {
      const isGoing = going.includes(event.id);
      const response = await fetch("/api/events/" + encodeURIComponent(event.id) + "/rsvp" + (isGoing ? "?sessionId=" + encodeURIComponent(guest) : ""), {
        method: isGoing ? "DELETE" : "POST",
        headers: isGoing ? undefined : { "Content-Type": "application/json" },
        body: isGoing ? undefined : JSON.stringify({ sessionId: guest })
      });
      if (!response.ok) throw new Error("That plan could not be updated. Try again.");
      setGoing((current) => isGoing ? current.filter((id) => id !== event.id) : [...current, event.id]);
      setNotice(isGoing ? "Removed from your plans." : "Added to your plans.");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      setBusyEvent("");
    }
  }

  async function shareEvent(event: EventItem) {
    const url = window.location.origin + "/?event=" + encodeURIComponent(event.id);
    const payload = { title: event.title, text: "Found this on Where to Next — " + event.title, url };
    try {
      if (navigator.share) await navigator.share(payload);
      else {
        await navigator.clipboard.writeText(url);
        setNotice("Event link copied.");
      }
    } catch (cause) {
      if (cause instanceof Error && cause.name !== "AbortError") setNotice("Could not share this event.");
    }
  }

  const visibleEvents = view === "going" ? events.filter((event) => going.includes(event.id)) : events;
  const featured = visibleEvents[0] || events[0] || null;

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Where to Next home">
          <span className="brand-mark">W</span>
          <span className="brand-wordmark">where to next<span>.</span></span>
        </a>
        <div className="header-actions">
          <label className="city-picker">
            <Icon name="pin" size={16} />
            <select value={city} onChange={(event) => setCity(event.target.value)} aria-label="Choose your city">
              {cities.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <button className="header-avatar" type="button" onClick={() => setView("going")} aria-label="View my plans">J</button>
        </div>
      </header>

      <main>
        <section className="intro">
          <div className="intro-copy">
            <p className="eyebrow"><span className="live-dot" /> THE CITY IS CALLING</p>
            <h1>Make tonight<br />a good story<span>.</span></h1>
            <p className="intro-subtitle">The right people. The right place. Your next favourite memory starts here.</p>
            <div className="intro-meta">
              <span><Icon name="pin" size={15} /> {city}, South Africa</span>
              <span className="meta-divider" />
              <span>Curated for your scene</span>
            </div>
          </div>
          <div className="intro-art" aria-hidden="true">
            <div className="art-orbit art-orbit--one" />
            <div className="art-orbit art-orbit--two" />
            <div className="art-core">W</div>
            <span className="art-note art-note--top">GOOD<br />NIGHTS</span>
            <span className="art-note art-note--bottom">START<br />HERE ↗</span>
          </div>
        </section>

        <section className="discovery-section" aria-labelledby="discover-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FIND YOUR NEXT</p>
              <h2 id="discover-heading">{view === "going" ? "Your plans" : "What's happening"}</h2>
            </div>
            <div className="view-switch" role="group" aria-label="Event view">
              <button className={view === "discover" ? "view-button active" : "view-button"} onClick={() => setView("discover")} type="button">Discover</button>
              <button className={view === "going" ? "view-button active" : "view-button"} onClick={() => setView("going")} type="button">My plans <span>{going.length}</span></button>
            </div>
          </div>

          <div className="search-row">
            <label className="search-box">
              <Icon name="search" size={19} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events, venues or sounds" aria-label="Search events, venues or sounds" />
              {search && <button type="button" className="clear-search" onClick={() => setSearch("")} aria-label="Clear search"><Icon name="close" size={15} /></button>}
            </label>
            <span className="results-note">{loading ? "Finding your scene…" : visibleEvents.length + " events"}</span>
          </div>

          <div className="category-strip" aria-label="Filter by music and event type">
            {categories.map((item) => (
              <button key={item} type="button" className={category === item ? "category-chip active" : "category-chip"} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>
            ))}
          </div>

          {notice && <p className="notice" role="status">{notice}</p>}
          {error && <div className="state-panel error-panel"><strong>We couldn't load the scene.</strong><span>{error}</span><button className="button button--dark" onClick={() => void loadEvents()} type="button">Try again</button></div>}
          {loading && !error && <div className="loading-grid" aria-label="Loading events"><span /><span /><span /></div>}

          {!loading && !error && view === "discover" && featured && (
            <article className={"featured-event " + coverTone(featured.categories)}>
              <div className="featured-content">
                <span className="featured-kicker">TONIGHT'S PICK <span>✳</span></span>
                <p className="featured-category">{(featured.categories || "EVENT").split(",")[0]}</p>
                <h3>{featured.title}</h3>
                <p className="featured-details"><Icon name="calendar" size={15} /> {formatDate(featured.start_at)} <span>·</span> {formatTime(featured.start_at)} <span>·</span> {featured.venue_name}</p>
                <button className="button button--light" type="button" onClick={() => setSelected(featured)}>Explore event <Icon name="arrow" size={17} /></button>
              </div>
              <div className="featured-stamp" aria-hidden="true"><span>WTN</span><strong>01</strong></div>
              {featured.is_demo === 1 && <span className="demo-ribbon">STAGING SAMPLE</span>}
            </article>
          )}

          {!loading && !error && (
            <div className="event-grid">
              {visibleEvents.map((event, index) => (
                <article className="event-card" key={event.id}>
                  <button className={"event-cover " + coverTone(event.categories)} type="button" onClick={() => setSelected(event)} aria-label={"View " + event.title}>
                    <span className="cover-mark">{String(index + 1).padStart(2, "0")}</span>
                    <span className="cover-category">{(event.categories || "EVENT").split(",")[0]}</span>
                    <span className="cover-arrow"><Icon name="arrow" size={18} /></span>
                    {event.is_demo === 1 && <span className="demo-label">SAMPLE</span>}
                  </button>
                  <div className="event-card-body">
                    <div className="event-card-topline"><span>{formatDate(event.start_at)}</span><span>{formatTime(event.start_at)}</span></div>
                    <h3><button type="button" onClick={() => setSelected(event)}>{event.title}</button></h3>
                    <p className="event-venue"><Icon name="pin" size={14} /> {event.venue_name} · {event.city}</p>
                    <div className="event-card-footer">
                      <span className="event-price">{formatPrice(event.price_zar, event.ticket_mode)}</span>
                      <button className={going.includes(event.id) ? "mini-action is-going" : "mini-action"} onClick={() => void toggleGoing(event)} disabled={busyEvent === event.id} type="button" aria-label={going.includes(event.id) ? "Remove from my plans" : "Add to my plans"}>
                        {going.includes(event.id) ? <Icon name="check" size={16} /> : <span>+</span>}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading && !error && visibleEvents.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon">✳</span>
              <h3>{view === "going" ? "Your next story is unwritten." : "Nothing on the calendar. Yet."}</h3>
              <p>{view === "going" ? "Explore the city and save the events you want to be part of." : "Try another sound, search or city. The good stuff is out there."}</p>
              <button className="button button--dark" type="button" onClick={() => { setView("discover"); setCategory("All"); setSearch(""); }}>Explore events <Icon name="arrow" size={16} /></button>
            </div>
          )}
        </section>

        <section className="closing-note">
          <div className="closing-mark">W</div>
          <div><p className="eyebrow">YOUR CITY. YOUR PEOPLE.</p><h2>Make room for<br />a little more living.</h2></div>
          <span className="closing-arrow">↗</span>
        </section>
      </main>

      <footer className="site-footer">
        <span>where to next<span className="red-dot">.</span></span>
        <span>Made for nights worth remembering · South Africa</span>
        <span className="footer-status"><i /> Live discovery</span>
      </footer>

      {selected && (
        <dialog ref={dialogRef} className="event-dialog" aria-labelledby="event-dialog-title" onClose={() => setSelected(null)} onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current?.close(); }}>
          <div className={"dialog-cover " + coverTone(selected.categories)}>
            <button className="dialog-close" type="button" onClick={() => dialogRef.current?.close()} aria-label="Close event details"><Icon name="close" size={20} /></button>
            <span className="dialog-cover-label">{(selected.categories || "EVENT").split(",")[0]}</span>
            {selected.is_demo === 1 && <span className="demo-label">STAGING SAMPLE</span>}
          </div>
          <div className="dialog-content">
            <p className="eyebrow">THE PLAN</p>
            <h2 id="event-dialog-title">{selected.title}</h2>
            <p className="dialog-description">{selected.description}</p>
            <div className="detail-list">
              <div><Icon name="calendar" size={18} /><span><strong>{formatDate(selected.start_at)}</strong><small>{formatTime(selected.start_at)} SAST</small></span></div>
              <div><Icon name="pin" size={18} /><span><strong>{selected.venue_name}</strong><small>{selected.address}, {selected.city}</small></span></div>
              <div><Icon name="ticket" size={18} /><span><strong>{formatPrice(selected.price_zar, selected.ticket_mode)}</strong><small>{selected.age_restriction === "all" ? "All ages" : selected.age_restriction + " and older"}</small></span></div>
            </div>
            <div className="dialog-actions">
              <button className="button button--red" type="button" disabled={busyEvent === selected.id} onClick={() => void toggleGoing(selected)}>
                {going.includes(selected.id) ? "You're going · Remove" : "I'm going"} <Icon name="arrow" size={17} />
              </button>
              <button className="button button--outline" type="button" onClick={() => void shareEvent(selected)}><Icon name="share" size={17} /> Share</button>
            </div>
            <p className="dialog-footnote">A quick RSVP for planning. Tickets and verified event listings will be added in a later release.</p>
          </div>
        </dialog>
      )}
    </div>
  );
}
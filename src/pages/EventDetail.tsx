import { useEffect, useState, type FC } from "react";
import { Icon } from "../components/Icon";
import { EmptyState, useToast } from "../components/ui";
import { fetchEvent } from "../lib/api";
import { ageLabel, buildIcs, formatDate, formatPrice, formatTime, primaryCategory, type EventItem } from "../lib/events";

type Tab = "about" | "venue" | "rules";
const TABS: { id: Tab; label: string }[] = [
  { id: "about", label: "About" },
  { id: "venue", label: "Venue" },
  { id: "rules", label: "House rules" },
];

const ENTRY: Record<string, string> = {
  free_entry: "Free entry. No ticket needed.",
  confirmation_only: "Tap I'm going so the organiser can plan. This is not a ticket.",
  external_link: "Tickets are sold by the organiser.",
  in_app: "Tickets are not on sale in Where To Next yet.",
};

interface EventDetailProps {
  id: string;
  going: boolean;
  busy: boolean;
  onBack: () => void;
  onToggleGoing: (event: EventItem) => void;
}

export const EventDetail: FC<EventDetailProps> = ({ id, going, busy, onBack, onToggleGoing }) => {
  const toast = useToast();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("about");

  useEffect(() => {
    const controller = new AbortController();
    setEvent(null);
    setError("");
    fetchEvent(id, controller.signal)
      .then((e) => { setEvent(e); document.title = `${e.title} · Where To Next`; })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "This event is no longer available.");
      });
    return () => { controller.abort(); document.title = "Where To Next · Find your next night out"; };
  }, [id]);

  if (error) {
    return (
      <main className="page page-narrow">
        <EmptyState title="Event not found" action={<button type="button" className="btn btn-primary btn-sm" onClick={onBack}>Back to Discover</button>}>
          {error}
        </EmptyState>
      </main>
    );
  }

  if (!event) {
    return <main className="page" aria-busy="true"><div className="hero skeleton" /><span className="sr-only">Loading event</span></main>;
  }

  const price = formatPrice(event.price_zar, event.ticket_mode);
  const mapUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${event.address}, ${event.city}`)}`;

  const share = async () => {
    const url = `${window.location.origin}/events/${encodeURIComponent(event.id)}`;
    try {
      if (navigator.share) { await navigator.share({ title: event.title, text: `${event.title} on Where To Next`, url }); return; }
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch (cause) {
      if (cause instanceof Error && cause.name !== "AbortError") toast("Could not share this event");
    }
  };

  const addToCalendar = () => {
    const blob = new Blob([buildIcs(event, window.location.origin)], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const goingLabel = going ? "Going. Tap to remove" : "I'm going";

  return (
    <>
      <div className="hero">
        {event.cover_image_url
          ? <img src={event.cover_image_url} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
          : <span className="photo-fallback photo-fallback-lg" aria-hidden="true">{primaryCategory(event)}</span>}
        <div className="scrim" aria-hidden="true" />
        <div className="controls">
          <button type="button" className="icon-btn chrome" aria-label="Back" onClick={onBack}><Icon name="chevron-left" /></button>
          <div>
            <button type="button" className="icon-btn chrome" aria-label="Share event" onClick={share}><Icon name="share" /></button>
          </div>
        </div>
        <div className="caption">
          <p className="muted small" style={{ marginBottom: 4 }}>
            {primaryCategory(event)}, {ageLabel(event.age_restriction)}{event.is_demo === 1 ? ". Staging sample" : ""}
          </p>
          <h1>{event.title}</h1>
        </div>
      </div>

      <div className="detail">
        <main className="detail-main">
          <div className="meta">
            <div><p className="secondary">Date</p><p className="strong">{formatDate(event.start_at)}</p></div>
            <div><p className="secondary">Starts</p><p className="strong">{formatTime(event.start_at)}</p></div>
            <div><p className="secondary">Venue</p><p className="strong">{event.venue_name}</p></div>
          </div>

          <div className="tabs" role="tablist" aria-label="Event information">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </div>

          <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {tab === "about" && (
              <>
                <p className="muted" style={{ fontSize: 15 }}>{event.description || "The organiser has not added a description yet."}</p>
                {event.categories && <p className="secondary small">Sounds: <span style={{ color: "#fff" }}>{event.categories}</span></p>}
                <div className="panel info-panel mobile-only">
                  <div><p className="secondary xsmall">Entry</p><p className="title-md">{price}</p></div>
                  <div style={{ textAlign: "right" }}><p className="secondary xsmall">Ends</p><p className="title-md">{event.end_at ? formatTime(event.end_at) : "Late"}</p></div>
                </div>
              </>
            )}
            {tab === "venue" && (
              <>
                <div>
                  <p className="strong">{event.venue_name}</p>
                  <p className="secondary small">{event.address}, {event.city}, {event.province}</p>
                </div>
                <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }}>
                  <Icon name="map" size={16} />Open map
                </a>
              </>
            )}
            {tab === "rules" && (
              <div>
                <div className="kv"><span className="secondary">Age</span><span className="strong">{ageLabel(event.age_restriction)}</span></div>
                <div className="kv"><span className="secondary">Entry</span><span className="strong" style={{ textAlign: "right" }}>{price}</span></div>
                <div className="kv"><span className="secondary">How it works</span><span className="strong" style={{ textAlign: "right", maxWidth: 320 }}>{ENTRY[event.ticket_mode] ?? ENTRY.confirmation_only}</span></div>
                <div className="kv"><span className="secondary">Listing</span><span className="strong">{event.is_verified ? "Verified organiser" : "Not yet verified"}</span></div>
              </div>
            )}
          </section>
        </main>

        <aside className="card buy-box" aria-label="Plan">
          <div>
            <p className="secondary xsmall">Entry</p>
            <p className="title-lg">{price}</p>
          </div>
          {going && <p className="status secondary small"><span className="dot dot-success" />You're going</p>}
          <button type="button" className={`btn btn-block ${going ? "btn-secondary" : "btn-primary"}`} aria-pressed={going} disabled={busy} onClick={() => onToggleGoing(event)}>
            {goingLabel}
          </button>
          <button type="button" className="btn btn-secondary btn-block" onClick={addToCalendar}><Icon name="calendar" size={18} />Add to calendar</button>
          <p className="secondary xsmall">Going saves this event to Plans on this device only. It is not a ticket.</p>
        </aside>
      </div>

      <div className="buy-bar">
        <button type="button" className={`btn ${going ? "btn-secondary" : "btn-primary"}`} aria-pressed={going} disabled={busy} onClick={() => onToggleGoing(event)}>
          {going ? <><Icon name="check" size={18} strokeWidth={2} />Going</> : `I'm going${price === "Free" ? ", free entry" : `, ${price}`}`}
        </button>
        <button type="button" className="icon-btn icon-btn-lg" aria-label="Add to calendar" onClick={addToCalendar}><Icon name="calendar" /></button>
      </div>
    </>
  );
};

import { useEffect, useState, type FC } from "react";
import { EmptyState, ErrorState } from "../components/ui";
import { fetchEvent } from "../lib/api";
import { formatDate, formatTime, relativeDay, splitPlans, daysUntil, type EventItem } from "../lib/events";

interface PlansProps {
  goingIds: string[];
  onOpen: (id: string) => void;
  onDiscover: () => void;
}

export const Plans: FC<PlansProps> = ({ goingIds, onOpen, onDiscover }) => {
  const [view, setView] = useState<"upcoming" | "past">("upcoming");
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    Promise.allSettled(goingIds.map((id) => fetchEvent(id, controller.signal)))
      .then((results) => {
        if (controller.signal.aborted) return;
        const found = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
        if (goingIds.length > 0 && found.length === 0 && results.some((r) => r.status === "rejected" && !(r.reason instanceof Error && /no longer/i.test(r.reason.message)))) {
          setError("Could not load your plans.");
        }
        setEvents(found);
      });
    return () => controller.abort();
  }, [goingIds, attempt]);

  const { upcoming, past } = splitPlans(events ?? []);
  const list = view === "upcoming" ? upcoming : past;

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="title-lg">Plans</h1>
          <p className="secondary small" style={{ marginTop: 4 }}>Saved on this device for this browser session.</p>
        </div>
        <div className="seg seg-plans" role="group" aria-label="Show plans">
          <button type="button" aria-pressed={view === "upcoming"} onClick={() => setView("upcoming")}>Upcoming</button>
          <button type="button" aria-pressed={view === "past"} onClick={() => setView("past")}>Past</button>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
      ) : events === null ? (
        <p className="secondary small" aria-busy="true">Loading plans</p>
      ) : list.length === 0 ? (
        <EmptyState
          title={view === "upcoming" ? "No plans yet" : "No past plans"}
          action={view === "upcoming" ? <button type="button" className="btn btn-primary btn-sm" onClick={onDiscover}>Find an event</button> : undefined}
        >
          {view === "upcoming" ? "Tap I'm going on an event to keep it here." : "Events you went to show here."}
        </EmptyState>
      ) : (
        <div className="ticket-list">
          {list.map((event) => (
            <article key={event.id} className="card ticket">
              <div className="ticket-head">
                <h2><a href={`/events/${encodeURIComponent(event.id)}`} onClick={(e) => { e.preventDefault(); onOpen(event.id); }}>{event.title}</a></h2>
                {daysUntil(event.start_at) === 0
                  ? <span className="pill-status"><span className="dot dot-success" />Tonight</span>
                  : <span className="secondary xsmall" style={{ lineHeight: "26px", flexShrink: 0 }}>{relativeDay(event.start_at)}</span>}
              </div>
              <dl>
                <div><dt>Date</dt><dd>{formatDate(event.start_at)}</dd></div>
                <div className="right"><dt>Starts</dt><dd>{formatTime(event.start_at)}</dd></div>
                <div><dt>Venue</dt><dd>{event.venue_name}</dd></div>
                <div className="right"><dt>City</dt><dd>{event.city}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};

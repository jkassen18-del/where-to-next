import type { FC, MouseEvent } from "react";
import { Icon } from "./Icon";
import { ageLabel, dateBadge, formatPrice, formatTime, primaryCategory, type EventItem } from "../lib/events";

interface EventCardProps {
  event: EventItem;
  going: boolean;
  busy: boolean;
  onOpen: (id: string) => void;
  onToggleGoing: (event: EventItem) => void;
}

export const EventCard: FC<EventCardProps> = ({ event, going, busy, onOpen, onToggleGoing }) => {
  const badge = dateBadge(event.start_at);
  const href = `/events/${encodeURIComponent(event.id)}`;
  const open = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onOpen(event.id);
  };

  return (
    <li className="card event-card">
      <div className="photo">
        {event.cover_image_url ? (
          <img src={event.cover_image_url} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
        ) : (
          <span className="photo-fallback" aria-hidden="true">{primaryCategory(event)}</span>
        )}
        <div className="date-badge chrome" aria-hidden="true">
          <span className="m">{badge.month}</span>
          <span className="d">{badge.day}</span>
        </div>
        {event.is_demo === 1 && <span className="sample-tag chrome">Sample</span>}
      </div>
      <div className="body">
        <div className="row">
          <div>
            <h2><a href={href} onClick={open}>{event.title}</a></h2>
            <p className="secondary small" style={{ marginTop: 2 }}>{event.venue_name}, {formatTime(event.start_at)}</p>
          </div>
          <p className="price">{formatPrice(event.price_zar, event.ticket_mode)}</p>
        </div>
        <div className="foot">
          {going ? (
            <span className="secondary small status"><span className="dot dot-success" />Going</span>
          ) : (
            <span className="secondary small">{primaryCategory(event)}, {ageLabel(event.age_restriction)}</span>
          )}
          <button
            type="button"
            className={`btn btn-md cta ${going ? "btn-secondary" : "btn-primary"}`}
            aria-pressed={going}
            aria-label={going ? `Remove ${event.title} from your plans` : `I'm going to ${event.title}`}
            disabled={busy}
            onClick={() => onToggleGoing(event)}
          >
            {going ? <><Icon name="check" size={16} strokeWidth={2} />Going</> : "I'm going"}
          </button>
        </div>
      </div>
    </li>
  );
};

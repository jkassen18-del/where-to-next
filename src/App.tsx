import { useCallback, useEffect, useMemo, useState, type FC, type MouseEvent } from "react";
import { Icon, type IconName } from "./components/Icon";
import { ToastProvider, useToast } from "./components/ui";
import { fetchPlanIds, guestSession, setGoing } from "./lib/api";
import { routePath, useRouter, type Route } from "./lib/router";
import type { EventItem } from "./lib/events";
import { Discover } from "./pages/Discover";
import { EventDetail } from "./pages/EventDetail";
import { Plans } from "./pages/Plans";

const TABS: { route: Route; label: string; icon: IconName }[] = [
  { route: { name: "discover", search: false }, label: "Discover", icon: "home" },
  { route: { name: "discover", search: true }, label: "Search", icon: "search" },
  { route: { name: "plans" }, label: "Plans", icon: "calendar" },
];

function isCurrent(current: Route, target: Route) {
  if (current.name !== target.name) return false;
  if (current.name === "discover" && target.name === "discover") return current.search === target.search;
  return true;
}

const Shell: FC = () => {
  const toast = useToast();
  const { route, navigate } = useRouter();
  const session = useMemo(() => guestSession(), []);
  const [city, setCity] = useState("Johannesburg");
  const [goingIds, setGoingIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchPlanIds(session, controller.signal)
      .then(setGoingIds)
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        toast("Could not load your plans");
      });
    return () => controller.abort();
  }, [session, toast]);

  const toggleGoing = useCallback(async (event: EventItem) => {
    const isGoing = goingIds.includes(event.id);
    setBusyId(event.id);
    try {
      await setGoing(event.id, session, !isGoing);
      setGoingIds((ids) => (isGoing ? ids.filter((id) => id !== event.id) : [...ids, event.id]));
      toast(isGoing ? "Removed from your plans" : "Added to your plans");
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : "Please try again");
    } finally {
      setBusyId("");
    }
  }, [goingIds, session, toast]);

  const openEvent = useCallback((id: string) => navigate({ name: "event", id }), [navigate]);
  const goHome = useCallback(() => navigate({ name: "discover", search: false }), [navigate]);
  const back = useCallback(() => {
    if (window.history.state && window.history.length > 1) window.history.back();
    else goHome();
  }, [goHome]);

  const link = (target: Route) => ({
    href: routePath(target),
    onClick: (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(target);
    },
    "aria-current": isCurrent(route, target) ? ("page" as const) : undefined,
  });

  return (
    <div className="app">
      <header className="topbar chrome">
        <div className="topbar-inner">
          <a className="wordmark" {...link({ name: "discover", search: false })} aria-current={undefined}>Where To Next</a>
          <nav className="topnav" aria-label="Main">
            <a {...link({ name: "discover", search: false })}>Discover</a>
            <a {...link({ name: "plans" })}>Plans{goingIds.length > 0 && <span className="secondary"> {goingIds.length}</span>}</a>
          </nav>
        </div>
      </header>

      {route.name === "discover" && (
        <Discover city={city} onCity={setCity} searchMode={route.search} goingIds={goingIds} busyId={busyId}
          onOpen={openEvent} onToggleGoing={toggleGoing} />
      )}
      {route.name === "event" && (
        <EventDetail id={route.id} going={goingIds.includes(route.id)} busy={busyId === route.id}
          onBack={back} onToggleGoing={toggleGoing} />
      )}
      {route.name === "plans" && <Plans goingIds={goingIds} onOpen={openEvent} onDiscover={goHome} />}

      {route.name !== "event" && (
        <nav className="tabbar chrome" aria-label="Main">
          {TABS.map((tab) => (
            <a key={tab.label} {...link(tab.route)}>
              <Icon name={tab.icon} size={22} />
              {tab.label}
              {tab.route.name === "plans" && goingIds.length > 0 && <span className="badge-count">{goingIds.length}</span>}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}

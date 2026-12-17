import { useCallback, useEffect, useState } from "react";

export type Route =
  | { name: "discover"; search: boolean }
  | { name: "event"; id: string }
  | { name: "plans" };

export function parseRoute(pathname: string, search = ""): Route {
  const legacy = new URLSearchParams(search).get("event");
  if (legacy) return { name: "event", id: legacy };
  const event = pathname.match(/^\/events\/([^/]+)\/?$/);
  if (event) return { name: "event", id: decodeURIComponent(event[1]) };
  if (/^\/plans\/?$/.test(pathname)) return { name: "plans" };
  return { name: "discover", search: /^\/search\/?$/.test(pathname) };
}

export function routePath(route: Route): string {
  if (route.name === "event") return `/events/${encodeURIComponent(route.id)}`;
  if (route.name === "plans") return "/plans";
  return route.search ? "/search" : "/";
}

/** Minimal history router; the Worker serves index.html for every non-API path. */
export function useRouter() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname, window.location.search));

  useEffect(() => {
    // Rewrite old share links (/?event=id) to the canonical path.
    if (new URLSearchParams(window.location.search).has("event")) {
      window.history.replaceState({}, "", routePath(route));
    }
    const onPop = () => setRoute(parseRoute(window.location.pathname, window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = useCallback((next: Route) => {
    const path = routePath(next);
    if (path !== window.location.pathname) window.history.pushState({}, "", path);
    setRoute(next);
    window.scrollTo(0, 0);
  }, []);

  return { route, navigate };
}

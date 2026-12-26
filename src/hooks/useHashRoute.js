import { useCallback, useEffect, useState } from 'react';

/**
 * Tiny hash-based router - keeps tabs bookmarkable and refresh-safe without
 * pulling in a routing library.
 */
export function useHashRoute(routes, fallback) {
  const parse = useCallback(() => {
    const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    return routes.includes(raw) ? raw : fallback;
  }, [routes, fallback]);

  const [route, setRoute] = useState(parse);

  useEffect(() => {
    const onHashChange = () => setRoute(parse());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [parse]);

  const navigate = useCallback((next) => {
    window.location.hash = `#/${next}`;
    setRoute(next);
  }, []);

  return [route, navigate];
}

export default useHashRoute;

import { create } from 'zustand';

export type Route =
  | { name: 'home' }
  | { name: 'report'; reportId: string }
  | { name: 'history' }
  | { name: 'sources' };

export function parseRoute(pathname: string): Route {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { name: 'home' };
  if (clean === '/history') return { name: 'history' };
  if (clean === '/sources') return { name: 'sources' };
  const reportMatch = clean.match(/^\/reports\/([^/]+)$/);
  if (reportMatch) {
    try {
      return { name: 'report', reportId: decodeURIComponent(reportMatch[1]!) };
    } catch {
      return { name: 'home' };
    }
  }
  return { name: 'home' };
}

export function routePath(route: Route): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'history':
      return '/history';
    case 'sources':
      return '/sources';
    case 'report':
      return `/reports/${encodeURIComponent(route.reportId)}`;
  }
}

interface RouterState {
  pathname: string;
  navigate: (to: string, options?: { replace?: boolean; scroll?: boolean }) => void;
  syncFromLocation: () => void;
}

export const useRouterStore = create<RouterState>((set) => ({
  pathname: typeof window === 'undefined' ? '/' : window.location.pathname,
  navigate: (to, options = {}) => {
    if (options.replace) window.history.replaceState(null, '', to);
    else window.history.pushState(null, '', to);
    set({ pathname: window.location.pathname });
    if (options.scroll !== false) window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  syncFromLocation: () => set({ pathname: window.location.pathname }),
}));

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => useRouterStore.getState().syncFromLocation());
}

export function navigate(to: string, options?: { replace?: boolean; scroll?: boolean }): void {
  useRouterStore.getState().navigate(to, options);
}

export function useRoute(): Route {
  const pathname = useRouterStore((state) => state.pathname);
  return parseRoute(pathname);
}

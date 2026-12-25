import { set, state, subscribe, type Tab } from '../app/state';

const TITLES: Record<Tab, string> = {
  home: 'Home',
  meals: 'Meals',
  insights: 'Insights',
  shop: 'Shopping',
};

const PATHS: Record<Tab, string> = {
  home: '/',
  meals: '/meals',
  insights: '/insights',
  shop: '/shopping',
};

const TAB_BY_PATH = new Map<string, Tab>([
  ['/', 'home'],
  ['/meals', 'meals'],
  ['/insights', 'insights'],
  ['/shopping', 'shop'],
]);

let pendingMenuFocus = false;

export function armMenuTabFocus(): void {
  pendingMenuFocus = true;
}

function pathToTab(path: string): Tab {
  return TAB_BY_PATH.get(path) ?? 'home';
}

function tabToPath(tab: Tab): string {
  return PATHS[tab];
}

function applyTabUi(tab: Tab, titleEl: HTMLElement): void {
  const label = TITLES[tab];
  titleEl.textContent = label;
  document.title = `${label} · Tide`;
}

function syncUrl(tab: Tab, replace: boolean): void {
  const path = tabToPath(tab);
  if (location.pathname === path) return;
  const data = { tab };
  const menuOnStack = (history.state as { menu?: boolean } | null)?.menu === true;
  if (replace || menuOnStack) history.replaceState(data, '', path);
  else history.pushState(data, '', path);
}

export function mountPages(titleEl: HTMLElement, bodyEl: HTMLElement): void {
  const initial = pathToTab(location.pathname);
  if (!TAB_BY_PATH.has(location.pathname)) {
    history.replaceState({ tab: 'home' }, '', '/');
    set({ tab: 'home' });
  } else if (initial !== state.tab) {
    set({ tab: initial });
  }

  applyTabUi(state.tab, titleEl);

  let lastTab = state.tab;

  subscribe((s, changed) => {
    if (!changed.has('tab')) return;
    applyTabUi(s.tab, titleEl);
    if (s.tab === 'shop' && lastTab !== 'shop') {
      syncUrl(s.tab, false);
    } else {
      syncUrl(s.tab, true);
    }
    if (pendingMenuFocus) {
      pendingMenuFocus = false;
      bodyEl.focus();
    }
    lastTab = s.tab;
  });

  window.addEventListener('popstate', () => {
    const tab = pathToTab(location.pathname);
    if (!TAB_BY_PATH.has(location.pathname)) {
      history.replaceState({ tab: 'home' }, '', '/');
      set({ tab: 'home' });
      return;
    }
    if (tab !== state.tab) set({ tab });
  });
}
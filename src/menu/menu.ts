import { set, state, subscribe, type ModePref, type Scheme, type TodPref } from '../app/state';
import { NAV_ICONS } from '../icons/nav';
import { armMenuTabFocus } from '../pages/pages';

const HAMBURGER =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';

const CHECK =
  '<svg class="menu-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>';

type RadioLike = HTMLButtonElement;

function setupRadioGroup(
  group: HTMLElement,
  onSelect: (value: string) => void,
  values: readonly string[],
): void {
  const options = Array.from(group.querySelectorAll<RadioLike>('[role="radio"]'));

  const syncTabindex = (): void => {
    const checked = options.findIndex((o) => o.getAttribute('aria-checked') === 'true');
    options.forEach((o, i) => {
      o.tabIndex = i === (checked >= 0 ? checked : 0) ? 0 : -1;
    });
  };

  const select = (index: number): void => {
    const opt = options[index];
    if (!opt) return;
    const value = opt.dataset.value;
    if (!value || !values.includes(value)) return;
    options.forEach((o) => o.setAttribute('aria-checked', o === opt ? 'true' : 'false'));
    syncTabindex();
    onSelect(value);
    opt.focus();
  };

  options.forEach((opt, index) => {
    opt.addEventListener('click', () => select(index));
    opt.addEventListener('keydown', (e) => {
      let next = index;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        next = (index + 1) % options.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        next = (index - 1 + options.length) % options.length;
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        select(index);
        return;
      } else {
        return;
      }
      select(next);
    });
  });

  syncTabindex();
}

export function mountMenu(btn: HTMLElement, root: HTMLElement): void {
  btn.innerHTML = HAMBURGER;

  root.className = 'menu-root';
  root.innerHTML = `
    <button type="button" class="menu-catcher" aria-label="Close menu" tabindex="-1"></button>
    <div id="menu-panel" class="menu-panel" role="dialog" aria-label="Menu" aria-modal="false" tabindex="-1">
      <button type="button" class="menu-shop">
        <span class="menu-shop-icon" aria-hidden="true"></span>
        Shopping &amp; Pantry
      </button>
      <hr class="menu-divider" />
      <span class="menu-label" id="menu-palette-label">Palette</span>
      <div role="radiogroup" aria-labelledby="menu-palette-label">
        <button type="button" class="menu-radio-row" role="radio" data-value="persimmon-midnight">
          <span class="menu-swatch menu-swatch-pm" aria-hidden="true"></span>
          <span class="menu-radio-label">Persimmon Midnight</span>
          ${CHECK}
        </button>
        <button type="button" class="menu-radio-row" role="radio" data-value="pollen-void">
          <span class="menu-swatch menu-swatch-pv" aria-hidden="true"></span>
          <span class="menu-radio-label">Pollen &amp; Void</span>
          ${CHECK}
        </button>
      </div>
      <span class="menu-label" id="menu-theme-label">Theme</span>
      <div class="menu-segments menu-segments-3" role="radiogroup" aria-labelledby="menu-theme-label">
        <button type="button" class="menu-seg" role="radio" data-value="auto">Auto</button>
        <button type="button" class="menu-seg" role="radio" data-value="light">Light</button>
        <button type="button" class="menu-seg" role="radio" data-value="dark">Dark</button>
      </div>
      <span class="menu-label" id="menu-tod-label">Time of day</span>
      <div class="menu-segments menu-segments-5" role="radiogroup" aria-labelledby="menu-tod-label">
        <button type="button" class="menu-seg" role="radio" data-value="auto">Auto</button>
        <button type="button" class="menu-seg" role="radio" data-value="dawn">Dawn</button>
        <button type="button" class="menu-seg" role="radio" data-value="midday">Midday</button>
        <button type="button" class="menu-seg" role="radio" data-value="dusk">Dusk</button>
        <button type="button" class="menu-seg" role="radio" data-value="night">Night</button>
      </div>
    </div>`;

  const catcher = root.querySelector<HTMLButtonElement>('.menu-catcher')!;
  const panel = root.querySelector<HTMLElement>('#menu-panel')!;
  const shopBtn = panel.querySelector<HTMLButtonElement>('.menu-shop')!;
  const shopIcon = shopBtn.querySelector<HTMLElement>('.menu-shop-icon')!;
  shopIcon.innerHTML = NAV_ICONS.shop;

  btn.setAttribute('aria-controls', 'menu-panel');

  const paletteGroup = panel.querySelector<HTMLElement>('[aria-labelledby="menu-palette-label"]')!;
  const themeGroup = panel.querySelector<HTMLElement>('[aria-labelledby="menu-theme-label"]')!;
  const todGroup = panel.querySelector<HTMLElement>('[aria-labelledby="menu-tod-label"]')!;

  let historyActive = false;
  let menuOpenedViaPointer = false;

  const syncRadioTabindex = (group: HTMLElement): void => {
    const options = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    const checked = options.findIndex((o) => o.getAttribute('aria-checked') === 'true');
    options.forEach((o, i) => {
      o.tabIndex = i === (checked >= 0 ? checked : 0) ? 0 : -1;
    });
  };

  const reflect = (): void => {
    btn.setAttribute('aria-expanded', String(state.menuOpen));
    paletteGroup.querySelectorAll<HTMLButtonElement>('[role="radio"]').forEach((el) => {
      el.setAttribute('aria-checked', el.dataset.value === state.scheme ? 'true' : 'false');
    });
    themeGroup.querySelectorAll<HTMLButtonElement>('[role="radio"]').forEach((el) => {
      el.setAttribute('aria-checked', el.dataset.value === state.mode ? 'true' : 'false');
    });
    todGroup.querySelectorAll<HTMLButtonElement>('[role="radio"]').forEach((el) => {
      el.setAttribute('aria-checked', el.dataset.value === state.tod ? 'true' : 'false');
    });
    syncRadioTabindex(paletteGroup);
    syncRadioTabindex(themeGroup);
    syncRadioTabindex(todGroup);
  };

  reflect();

  setupRadioGroup(paletteGroup, (v) => set({ scheme: v as Scheme }), [
    'persimmon-midnight',
    'pollen-void',
  ]);
  setupRadioGroup(themeGroup, (v) => set({ mode: v as ModePref }), ['auto', 'light', 'dark']);
  setupRadioGroup(todGroup, (v) => set({ tod: v as TodPref }), [
    'auto',
    'dawn',
    'midday',
    'dusk',
    'night',
  ]);

  const focusFirstMenuRow = (): void => {
    if (menuOpenedViaPointer) {
      panel.focus({ preventScroll: true });
    } else {
      shopBtn.focus({ preventScroll: true });
    }
    menuOpenedViaPointer = false;
  };

  const openMenu = (): void => {
    if (state.menuOpen) return;
    set({ menuOpen: true, listening: false });
    history.pushState({ menu: true }, '');
    historyActive = true;
    reflect();
    focusFirstMenuRow();
  };

  const closeMenu = (fromPopstate = false): void => {
    if (!state.menuOpen) return;
    set({ menuOpen: false });
    reflect();
    btn.focus();
    if (historyActive && !fromPopstate) {
      historyActive = false;
      if (history.state?.menu) history.back();
    } else if (fromPopstate) {
      historyActive = false;
    }
  };

  btn.addEventListener('pointerdown', () => {
    menuOpenedViaPointer = true;
  });
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') menuOpenedViaPointer = false;
  });

  btn.addEventListener('click', () => {
    if (state.menuOpen) closeMenu();
    else openMenu();
  });

  catcher.addEventListener('click', () => closeMenu());

  shopBtn.addEventListener('click', () => {
    if (state.tab === 'shop') {
      closeMenu();
      return;
    }
    historyActive = false;
    history.replaceState({ tab: 'shop' }, '', '/shopping');
    armMenuTabFocus();
    set({ tab: 'shop', menuOpen: false });
    reflect();
  });

  panel.addEventListener('focusout', (e) => {
    if (!state.menuOpen) return;
    const next = e.relatedTarget as Node | null;
    if (!next) return;
    if (panel.contains(next) || next === btn) return;
    closeMenu();
  });

  window.addEventListener('popstate', () => {
    if (state.menuOpen) closeMenu(true);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.menuOpen) {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    }
  });

  subscribe((_s, changed) => {
    if (
      changed.has('scheme') ||
      changed.has('mode') ||
      changed.has('tod') ||
      changed.has('menuOpen')
    ) {
      reflect();
    }
    if (changed.has('menuOpen') && !state.menuOpen && historyActive) {
      historyActive = false;
      if (history.state?.menu) history.back();
    }
  });
}
import { subscribe, state } from '../app/state';

type ResolvedMode = 'light' | 'dark';

function resolveMode(): ResolvedMode {
  if (state.mode === 'light' || state.mode === 'dark') return state.mode;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function applyResolvedMode(mode: ResolvedMode): void {
  const root = document.documentElement;
  root.dataset.mode = mode;
  root.style.colorScheme = mode;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (meta && bg) meta.content = bg;
}

export function initTheme(): void {
  const mq = window.matchMedia('(prefers-color-scheme: light)');
  const onSchemePref = (): void => {
    if (state.mode === 'auto') applyResolvedMode(resolveMode());
  };
  mq.addEventListener('change', onSchemePref);

  applyResolvedMode(resolveMode());

  subscribe((_s, changed) => {
    if (changed.has('scheme') || changed.has('mode')) {
      applyResolvedMode(resolveMode());
    }
  });
}
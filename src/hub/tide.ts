import { state, subscribe } from '../app/state';

type TideId = 's1' | 's2' | 's3' | 's4';

const TOD_TIDE: Record<Exclude<typeof state.tod, 'auto'>, TideId> = {
  dawn: 's1',
  midday: 's2',
  dusk: 's3',
  night: 's4',
};

function tideFromHour(hour: number): TideId {
  if (hour >= 5 && hour <= 10) return 's1';
  if (hour >= 11 && hour <= 15) return 's2';
  if (hour >= 16 && hour <= 20) return 's3';
  return 's4';
}

function currentTide(): TideId {
  if (state.tod === 'auto') return tideFromHour(new Date().getHours());
  return TOD_TIDE[state.tod];
}

function msUntilNextBoundary(now: Date): number {
  const boundaries = [5, 11, 16, 21];
  const hour = now.getHours();
  const nextHour = boundaries.find((h) => h > hour) ?? 5 + 24;
  const next = new Date(now);
  if (nextHour >= 24) {
    next.setDate(next.getDate() + 1);
    next.setHours(nextHour - 24, 0, 0, 0);
  } else {
    next.setHours(nextHour, 0, 0, 0);
  }
  return Math.max(250, next.getTime() - now.getTime());
}

export function mountTide(slot: HTMLElement): void {
  let timer = 0;

  const apply = (): void => {
    slot.dataset.tide = currentTide();
  };

  const schedule = (): void => {
    window.clearTimeout(timer);
    if (state.tod !== 'auto') return;
    timer = window.setTimeout(() => {
      apply();
      schedule();
    }, msUntilNextBoundary(new Date()));
  };

  const refresh = (): void => {
    apply();
    schedule();
  };

  refresh();
  subscribe((_s, changed) => {
    if (changed.has('tod')) refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refresh();
  });
}

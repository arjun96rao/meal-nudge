import { set, state } from '../app/state';

const ARM_DEG = 42;
const CLAMP_DEG = 140;
const START_PX = 8;
const DEAD_U = 20;

export interface GestureApi {
  spinStarted(): boolean;
  collapseFromKeyboard(): void;
  expand(): void;
}

function wrapDelta(deg: number): number {
  let d = deg;
  while (d > 180) d -= 360;
  while (d <= -180) d += 360;
  return d;
}

function hubUnit(rotator: HTMLElement): number {
  return rotator.getBoundingClientRect().width / 160 || 1;
}

function activePad(root: HTMLElement): HTMLElement {
  const tab = state.tab === 'shop' ? 'home' : state.tab;
  return root.querySelector<HTMLElement>(`.pad[data-tab="${tab}"]`)!;
}

export function mountGesture(
  shell: HTMLElement,
  rotator: HTMLElement,
  emblem: HTMLButtonElement,
  centerBtn: HTMLButtonElement,
): GestureApi {
  let pointerId: number | null = null;
  let tracking = false;
  let spinning = false;
  let armed = false;
  let vibrated = false;
  let suppressTap = false;
  let ignoreEmblemClick = false;
  let source: 'hub' | 'emblem' | null = null;
  let px = 0;
  let py = 0;
  let startX = 0;
  let startY = 0;
  let prevTheta = 0;
  let delta = 0;
  let raf = 0;
  let pendingWrite = false;

  const writeSpin = (): void => {
    pendingWrite = false;
    raf = 0;
    shell.style.setProperty('--spin-deg', `${delta}deg`);
    shell.style.setProperty('--spin-progress', String(Math.min(1, Math.abs(delta) / ARM_DEG)));
    const nowArmed = Math.abs(delta) >= ARM_DEG;
    shell.classList.toggle('is-armed', nowArmed);
    if (nowArmed && !vibrated) {
      vibrated = true;
      navigator.vibrate?.(10);
    }
    armed = nowArmed;
  };

  const queueWrite = (): void => {
    if (pendingWrite) return;
    pendingWrite = true;
    raf = requestAnimationFrame(writeSpin);
  };

  const clearSpinChrome = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    pendingWrite = false;
    shell.style.removeProperty('--spin-deg');
    shell.style.removeProperty('--spin-progress');
    shell.classList.remove('is-spinning', 'is-armed');
    spinning = false;
    armed = false;
    vibrated = false;
  };

  const expand = (): void => {
    set({ hubOpen: true });
    queueMicrotask(() => activePad(rotator).focus());
  };

  const collapse = (sign: 1 | -1): void => {
    shell.style.setProperty('--spin-sign', String(sign));
    set({ hubOpen: false, listening: false });
    queueMicrotask(() => emblem.focus());
  };

  const release = (underThreshold: boolean): void => {
    const from = source;
    const turned = delta;
    const wasSpinning = spinning;
    tracking = false;
    pointerId = null;
    source = null;
    if (wasSpinning && !underThreshold && Math.abs(turned) >= ARM_DEG) {
      if (from === 'hub') collapse(turned >= 0 ? 1 : -1);
      else expand();
    }
    clearSpinChrome();
    window.setTimeout(() => {
      suppressTap = false;
      ignoreEmblemClick = false;
    }, 0);
  };

  const onPointerDown = (ev: PointerEvent, from: 'hub' | 'emblem'): void => {
    if (!ev.isPrimary || ev.button !== 0 || tracking) return;
    if (from === 'hub') {
      if (!state.hubOpen) return;
      const rect = centerBtn.getBoundingClientRect();
      px = rect.left + rect.width / 2;
      py = rect.top + rect.height / 2;
      const dist = Math.hypot(ev.clientX - px, ev.clientY - py);
      if (dist < DEAD_U * hubUnit(rotator)) return;
    } else {
      if (state.hubOpen) return;
      const rect = emblem.getBoundingClientRect();
      px = rect.left + rect.width / 2;
      py = rect.top + rect.height / 2;
    }
    tracking = true;
    spinning = false;
    suppressTap = false;
    ignoreEmblemClick = false;
    source = from;
    pointerId = ev.pointerId;
    startX = ev.clientX;
    startY = ev.clientY;
    prevTheta = (Math.atan2(ev.clientY - py, ev.clientX - px) * 180) / Math.PI;
    delta = 0;
  };

  const onPointerMove = (ev: PointerEvent): void => {
    if (!tracking || ev.pointerId !== pointerId) return;
    const travel = Math.hypot(ev.clientX - startX, ev.clientY - startY);
    if (!spinning) {
      if (travel < START_PX) return;
      spinning = true;
      suppressTap = true;
      if (source === 'emblem') ignoreEmblemClick = true;
      shell.classList.add('is-spinning');
      rotator.querySelectorAll('.pad.is-pressed').forEach((p) => p.classList.remove('is-pressed'));
      const captureEl = source === 'emblem' ? emblem : rotator;
      try {
        captureEl.setPointerCapture(ev.pointerId);
      } catch {
        /* capture unsupported */
      }
    }
    const theta = (Math.atan2(ev.clientY - py, ev.clientX - px) * 180) / Math.PI;
    delta += wrapDelta(theta - prevTheta);
    prevTheta = theta;
    if (delta > CLAMP_DEG) delta = CLAMP_DEG;
    if (delta < -CLAMP_DEG) delta = -CLAMP_DEG;
    queueWrite();
  };

  const onPointerUp = (ev: PointerEvent): void => {
    if (!tracking || ev.pointerId !== pointerId) return;
    const from = source;
    const wasSpinning = spinning;
    const turned = delta;
    if (!wasSpinning && from === 'emblem') {
      tracking = false;
      pointerId = null;
      source = null;
      expand();
      return;
    }
    release(false);
    void turned;
  };

  const onPointerCancel = (ev: PointerEvent): void => {
    if (!tracking || ev.pointerId !== pointerId) return;
    release(true);
  };

  rotator.addEventListener('pointerdown', (ev) => onPointerDown(ev, 'hub'));
  emblem.addEventListener('pointerdown', (ev) => onPointerDown(ev, 'emblem'));
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);

  emblem.addEventListener('click', () => {
    if (ignoreEmblemClick || suppressTap || spinning || state.hubOpen) {
      ignoreEmblemClick = false;
      return;
    }
    expand();
  });

  return {
    spinStarted: () => suppressTap || spinning,
    collapseFromKeyboard: () => collapse(1),
    expand,
  };
}

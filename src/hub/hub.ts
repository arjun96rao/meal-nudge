import { NAV_ICONS } from '../icons/nav';
import { set, state, subscribe } from '../app/state';
import { mountCenter } from './center';
import { mountGesture } from './gesture';
import {
  CENTER,
  EM_BODY,
  EM_CORE,
  EM_FACE,
  EM_RING,
  EM_SEAMS,
  GROOVE,
  HOUSING,
  INLAY,
  PAD,
} from './geometry';
import { AUDIO_WAVE_SVG, TIDE_CELL_SVG } from './packs';
import { mountTide } from './tide';

const TABS = ['home', 'meals', 'insights'] as const;
const LABELS: Record<(typeof TABS)[number], string> = {
  home: 'Home',
  meals: 'Meals',
  insights: 'Insights',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string> = {},
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function path(cls: string, d: string, extra: Record<string, string> = {}): SVGPathElement {
  return svgEl('path', { class: cls, d, ...extra });
}

function syncPads(rotator: HTMLElement): void {
  for (const tab of TABS) {
    const pad = rotator.querySelector<SVGGElement>(`.pad[data-tab="${tab}"]`)!;
    const active = state.tab === tab;
    pad.classList.toggle('is-active', active);
    if (active) pad.setAttribute('aria-current', 'page');
    else pad.removeAttribute('aria-current');
  }
}

function syncOpen(rotator: HTMLElement): void {
  if (state.hubOpen) rotator.removeAttribute('inert');
  else rotator.setAttribute('inert', '');
}

export function mountHub(root: HTMLElement, whisper: HTMLElement): void {
  const shell = document.createElement('div');
  shell.className = 'hub-shell';

  const rotator = document.createElement('div');
  rotator.className = 'hub-rotator';
  rotator.setAttribute('role', 'group');
  rotator.setAttribute('aria-label', 'Navigation hub');

  const svg = svgEl('svg', { class: 'hub-svg', viewBox: '-80 -80 160 160' });
  const defs = svgEl('defs');
  const clipHousing = svgEl('clipPath', { id: 'clip-housing' });
  clipHousing.append(path('', HOUSING));
  defs.append(clipHousing);
  for (const tab of TABS) {
    const clip = svgEl('clipPath', { id: `clip-pad-${tab}` });
    clip.append(path('', PAD[tab]));
    defs.append(clip);
  }
  const clipCenter = svgEl('clipPath', { id: 'clip-center' });
  clipCenter.append(path('', CENTER));
  defs.append(clipCenter);
  svg.append(defs);

  svg.append(path('hub-housing', HOUSING));
  svg.append(path('hub-rim', HOUSING, { 'clip-path': 'url(#clip-housing)' }));
  svg.append(path('hub-arm', HOUSING));

  const padLayer = svgEl('g', { class: 'pad-layer' });
  for (const tab of TABS) {
    const g = svgEl('g', {
      class: 'pad',
      'data-tab': tab,
      role: 'button',
      tabindex: '0',
      'aria-label': LABELS[tab],
    });
    g.append(path('pad-face', PAD[tab]));
    g.append(path('pad-accent', PAD[tab]));
    g.append(path('pad-rim', PAD[tab], { 'clip-path': `url(#clip-pad-${tab})` }));
    g.append(path('pad-groove', GROOVE, { 'clip-path': `url(#clip-pad-${tab})` }));
    g.append(path('pad-focus', PAD[tab]));
    padLayer.append(g);
  }
  padLayer.append(path('center-face', CENTER));
  padLayer.append(path('center-listen', CENTER));
  padLayer.append(path('center-rim', CENTER, { 'clip-path': 'url(#clip-center)' }));
  padLayer.append(path('center-inlay', INLAY));
  svg.append(padLayer);
  svg.append(path('center-halo', CENTER));
  rotator.append(svg);

  const icons = document.createElement('div');
  icons.className = 'hub-icons';
  icons.setAttribute('aria-hidden', 'true');
  for (const tab of TABS) {
    const slot = document.createElement('span');
    slot.className = 'nav-icon-slot';
    slot.dataset.icon = tab;
    slot.innerHTML = NAV_ICONS[tab];
    icons.append(slot);
  }
  rotator.append(icons);

  const centerBtn = document.createElement('button');
  centerBtn.type = 'button';
  centerBtn.className = 'center-btn';
  centerBtn.setAttribute('aria-label', 'Voice capture');
  centerBtn.setAttribute('aria-pressed', 'false');
  const centerSlot = document.createElement('span');
  centerSlot.className = 'center-icon-slot';
  centerSlot.dataset.tide = 's1';
  centerSlot.dataset.wave = 'off';
  centerSlot.innerHTML = TIDE_CELL_SVG + AUDIO_WAVE_SVG;
  centerBtn.append(centerSlot);
  rotator.append(centerBtn);

  const emblem = document.createElement('button');
  emblem.type = 'button';
  emblem.className = 'hub-emblem';
  emblem.setAttribute('aria-label', 'Open navigation hub');
  const emblemSvg = svgEl('svg', { viewBox: '-29 -29 58 58', 'aria-hidden': 'true' });
  const emblemDefs = svgEl('defs');
  const clipEmblem = svgEl('clipPath', { id: 'clip-emblem' });
  clipEmblem.append(path('', EM_BODY));
  emblemDefs.append(clipEmblem);
  emblemSvg.append(emblemDefs);
  emblemSvg.append(path('emblem-body', EM_BODY));
  emblemSvg.append(path('emblem-rim', EM_BODY, { 'clip-path': 'url(#clip-emblem)' }));
  emblemSvg.append(path('emblem-face', EM_FACE));
  emblemSvg.append(path('emblem-seams', EM_SEAMS));
  emblemSvg.append(path('emblem-ring', EM_RING));
  emblemSvg.append(path('emblem-core', EM_CORE));
  emblem.append(emblemSvg);

  shell.append(rotator, emblem);
  root.append(shell);

  const gesture = mountGesture(shell, rotator, emblem, centerBtn);
  mountTide(centerSlot);
  mountCenter(centerBtn, centerSlot, whisper);

  for (const tab of TABS) {
    const pad = rotator.querySelector<SVGGElement>(`.pad[data-tab="${tab}"]`)!;
    pad.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      if (!gesture.spinStarted()) pad.classList.add('is-pressed');
    });
    const clearPress = (): void => pad.classList.remove('is-pressed');
    pad.addEventListener('pointerup', (ev) => {
      if (ev.button !== 0) return;
      clearPress();
      if (!gesture.spinStarted()) set({ tab });
    });
    pad.addEventListener('pointercancel', clearPress);
    pad.addEventListener('pointerleave', clearPress);
    pad.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        set({ tab });
      }
    });
  }

  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (state.menuOpen) return;
    if (state.listening) {
      ev.preventDefault();
      set({ listening: false });
      return;
    }
    const focus = document.activeElement;
    if (focus && rotator.contains(focus)) {
      ev.preventDefault();
      gesture.collapseFromKeyboard();
    }
  });

  syncPads(rotator);
  syncOpen(rotator);
  subscribe((_s, changed) => {
    if (changed.has('tab')) syncPads(rotator);
    if (changed.has('hubOpen')) syncOpen(rotator);
  });
}

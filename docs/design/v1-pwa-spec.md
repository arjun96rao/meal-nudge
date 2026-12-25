# V1 PWA — Build Specification

> Baseline: [v3-design-plan.md](v3-design-plan.md) and the look locked in `v3-studio.html`. This document turns that look into the first live, installable app. It replaces the V3 studio contract: one hub, one surface, no pickers.
> Every number is normative. Where this document and V3 disagree, this document wins. "MUST" items are audit gates (§14).
> Builders work in parallel: **Lane A — Grok 4.7** (app core, hub, gesture, centre/voice, PWA, deploy) · **Lane B — Composer 2.5** (tokens, theme, fonts, menu, pages, nav icons). Auditors: Opus 5.5 (visual) and Neon (performance, PWA, accessibility).

## 0. Locked decisions

| Area | Decision |
|---|---|
| Hub | `morph-nest`, **pointy-top housing + pointy-top hex centre**, always. Three icon-only pads: Home, Meals, Insights. No other hub, orientation or centre ships. |
| Surface | Even emboss only. Gradient background only. No hex canvas, date, greeting, wordmark, cards, footer. |
| Nav icons | `soft-duotone` (Composer 2.5), verbatim (§5.5). |
| Collapse | Spin ≥ 42° tucks the hub into the emblem. Tap or reverse-spin expands. `Escape` collapses. No `×` anywhere in the app. |
| Menu | `☰` top right opens one anchored panel: Shopping & Pantry, Palette, Theme, Time of day. |
| Palettes | `persimmon-midnight` and `pollen-void`, each with dark and light. Nothing else. |
| Pad mix | `tonal` only, three quiet steps. No mix toggle. `analogous` is cut. |
| Centre | Idle = Tide Cell showing time of day. Tap = listening **in place**: Audio Wave in the same hex, accent fill, hex halo pulse. No popover, sheet, scrim, pill or text field. One bare line of text above the hub echoes what was heard (§6.4). |
| Type | Unbounded (page title only) + Lexend (everything else), self-hosted. |
| App name | **Tide** (manifest, tab title and home-screen label only; never drawn in the app). Fallbacks if the name is taken on the user's phone: Hearth, Morsel. |
| Data | Preferences in `localStorage` only. No database, no network calls, no analytics. |

Non-goals for V1: page content (all four pages are a title and nothing else), storing voice captures, typed capture, push notifications, sign-in, iOS polish beyond "it loads and installs".

---

## 1. Stack, scripts, budgets

| Item | Value |
|---|---|
| Tooling | Vite + TypeScript (`strict`), vanilla CSS, no UI framework, no runtime dependencies. Node ≥ 20. |
| Dev dependencies | `vite`, `typescript`, `vite-plugin-pwa`, `sharp` (icon rasterising only). Latest stable at install time. |
| Scripts | `dev` = `vite` · `build` = `tsc --noEmit && vite build` · `preview` = `vite preview` · `icons` = `node scripts/icons.mjs` |
| Output | `dist/` |
| Budget (MUST) | JS + CSS ≤ **25 KB gzip** total, excluding fonts, icons and the generated service worker. Fonts ≤ 70 KB total. |
| Browser floor | Chrome/Edge Android 111+, Safari 16.4+, Firefox 121+ (`dvh`, `:is()`, `inert`). |

---

## 2. File tree and ownership

```
index.html                       A   skeleton in §2.2, verbatim
vite.config.ts                   A   §12.1
package.json  tsconfig.json      A
scripts/icons.mjs                A   SVG → PNG (§12.3)
public/
  _headers                       A   §13.1, verbatim
  boot.js                        B   §9.3, verbatim (pre-paint theme)
  icons/icon.svg                 A   §12.3
  icons/icon-maskable.svg        A
  icons/*.png                    A   generated, committed
src/
  main.ts                        A   §2.3, verbatim
  app/state.ts                   A+B §2.1, verbatim (identical bytes from either lane merge cleanly)
  hub/hub.ts                     A   builds the hub DOM (§5.2), pad taps, focus, keyboard
  hub/geometry.ts                A   path constants (§5.1)
  hub/gesture.ts                 A   spin controller (§5.4)
  hub/center.ts                  A   listening toggle, halo, whisper (§6.2–6.4)
  hub/tide.ts                    A   time of day → `data-tide` (§6.1)
  hub/speech.ts                  A   Web Speech wrapper (§6.5)
  hub/packs.ts                   A   Tide Cell + Audio Wave SVG strings (§6.6)
  hub/hub.css  hub/packs.css     A
  pwa/register.ts                A   only if `injectRegister` is not used
  theme/tokens.css               B   §8, four token blocks
  theme/theme.ts                 B   resolves mode, sets `data-mode`, `theme-color`, `color-scheme`
  styles/base.css                B   reset, fonts, layout scale, page head (§3, §7.1, §10)
  menu/menu.ts  menu/menu.css    B   §7.2–7.3
  pages/pages.ts                 B   router, title, document title (§7.4)
  icons/nav.ts                   B   soft-duotone strings (§5.5)
  assets/fonts/*.woff2           B   §10
```

Rules: a lane edits only its own files. Lane A's CSS selects only inside `#hub-root` and `#whisper`; Lane B's CSS never selects inside them. All colour comes from tokens (§8); no colour literal outside `theme/tokens.css`, `public/boot.js`, the manifest and the icon SVGs.

### 2.1 Shared contract — `src/app/state.ts` (verbatim)

```ts
export type Scheme = 'persimmon-midnight' | 'pollen-void';
export type ModePref = 'auto' | 'light' | 'dark';
export type TodPref = 'auto' | 'dawn' | 'midday' | 'dusk' | 'night';
export type Tab = 'home' | 'meals' | 'insights' | 'shop';

export interface Prefs { scheme: Scheme; mode: ModePref; tod: TodPref; hubOpen: boolean }
export interface State extends Prefs { tab: Tab; listening: boolean; menuOpen: boolean }
export type Key = keyof State;
export type Listener = (s: Readonly<State>, changed: ReadonlySet<Key>) => void;

const STORE = 'tide.prefs.v1';
const DEFAULTS: Prefs = { scheme: 'persimmon-midnight', mode: 'auto', tod: 'auto', hubOpen: true };
const ALLOWED: Record<keyof Prefs, readonly unknown[]> = {
  scheme: ['persimmon-midnight', 'pollen-void'],
  mode: ['auto', 'light', 'dark'],
  tod: ['auto', 'dawn', 'midday', 'dusk', 'night'],
  hubOpen: [true, false],
};
const PREF_KEYS = Object.keys(ALLOWED) as (keyof Prefs)[];

function load(): Prefs {
  const out: Record<string, unknown> = { ...DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, unknown>;
    for (const k of PREF_KEYS) if (ALLOWED[k].includes(raw?.[k])) out[k] = raw[k];
  } catch { /* corrupt or blocked storage: defaults */ }
  return out as unknown as Prefs;
}

const s: State = { ...load(), tab: 'home', listening: false, menuOpen: false };
const subs = new Set<Listener>();
const root = document.documentElement;

function mirror(): void {
  root.dataset.scheme = s.scheme;
  root.dataset.tab = s.tab;
  root.dataset.open = String(s.hubOpen);
  root.dataset.listening = String(s.listening);
  root.dataset.menu = String(s.menuOpen);
}

export const state: Readonly<State> = s;

export function set(patch: Partial<State>): void {
  const changed = new Set<Key>();
  for (const k of Object.keys(patch) as Key[]) {
    if (patch[k] !== undefined && s[k] !== patch[k]) {
      (s as Record<Key, unknown>)[k] = patch[k];
      changed.add(k);
    }
  }
  if (!changed.size) return;
  mirror();
  if (PREF_KEYS.some((k) => changed.has(k))) {
    try {
      localStorage.setItem(STORE, JSON.stringify({ scheme: s.scheme, mode: s.mode, tod: s.tod, hubOpen: s.hubOpen }));
    } catch { /* storage unavailable: preference lasts for this session */ }
  }
  subs.forEach((fn) => fn(s, changed));
}

export function subscribe(fn: Listener): () => void {
  subs.add(fn);
  return () => { subs.delete(fn); };
}

mirror();
```

**Root attributes on `<html>`** (the only cross-lane styling hooks):

| Attribute | Values | Written by |
|---|---|---|
| `data-scheme` | `persimmon-midnight` · `pollen-void` | `boot.js`, then `state.ts` |
| `data-mode` | `dark` · `light` (resolved, never `auto`) | `boot.js`, then `theme.ts` |
| `data-tab` | `home` · `meals` · `insights` · `shop` | `state.ts` |
| `data-open` | `true` · `false` | `boot.js`, then `state.ts` |
| `data-listening` | `true` · `false` | `state.ts` |
| `data-menu` | `true` · `false` | `state.ts` |

Rules of engagement: opening the menu, collapsing the hub, or the page becoming hidden sets `listening:false`. Starting to listen sets `menuOpen:false`. `Escape` resolves in this order and stops at the first that applies: close menu → stop listening → collapse hub (only when focus is inside the hub).

### 2.2 `index.html` body (verbatim)

```html
<body>
  <div class="app" id="app">
    <header class="page-head">
      <h1 class="page-title" id="page-title">Home</h1>
      <button type="button" class="menu-btn" id="menu-btn" aria-label="Menu" aria-haspopup="true" aria-expanded="false" aria-controls="menu-panel"></button>
    </header>
    <main class="page-body" id="page-body" tabindex="-1"></main>
    <div id="menu-root"></div>
    <p class="whisper" id="whisper" role="status" aria-live="polite"></p>
    <div id="hub-root"></div>
  </div>
  <script type="module" src="/src/main.ts"></script>
</body>
```

Head (MUST): `<html lang="en">`; `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`; `<meta name="theme-color" content="#0B1222">`; `<meta name="color-scheme" content="dark light">`; `<title>Tide</title>`; `<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">`; `<link rel="apple-touch-icon" href="/icons/apple-touch-180.png">`; the two font preloads (§10); then `<script src="/boot.js"></script>` (classic, blocking, external — the CSP forbids inline script). Zoom is not disabled.

### 2.3 `src/main.ts` (verbatim; these export names are the cross-lane API)

```ts
import './styles/base.css';
import './theme/tokens.css';
import './menu/menu.css';
import './hub/hub.css';
import './hub/packs.css';
import { initTheme } from './theme/theme';
import { mountPages } from './pages/pages';
import { mountMenu } from './menu/menu';
import { mountHub } from './hub/hub';

initTheme();
mountPages(document.getElementById('page-title')!, document.getElementById('page-body')!);
mountMenu(document.getElementById('menu-btn')!, document.getElementById('menu-root')!);
mountHub(document.getElementById('hub-root')!, document.getElementById('whisper')!);
```

`src/icons/nav.ts` exports `NAV_ICONS: Record<'home' | 'meals' | 'insights' | 'shop', string>`. Lane A imports it for the pads; Lane B uses `shop` in the menu.

---

## 3. Layout and scale

The V3 canvas was 320 × 620. V1 fills the viewport and scales the hub with one length unit:

```css
:root { --u: clamp(1px, min(0.3125vw, 0.1613dvh), 1.35px); }   /* 1 hub unit: 1px at 320 wide, 1.125 at 360, 1.2875 at 412, capped 1.35 */
html, body { height: 100%; margin: 0; overscroll-behavior: none; }
html { background: var(--bg); color-scheme: dark; }             /* theme.ts flips color-scheme with the mode */
.app { position: fixed; inset: 0; height: 100dvh; overflow: hidden; color: var(--fg); font-family: var(--font-body);
       background: linear-gradient(165deg, var(--bg) 0%, var(--bg) 35%, var(--bg-wash) 100%);
       -webkit-tap-highlight-color: transparent; user-select: none; }
```

| Element | Position (`sat/sar/sab/sal` = `env(safe-area-inset-*, 0px)`) | Size |
|---|---|---|
| `.page-title` | `left: calc(sal + 20px); top: calc(sat + 8px)` | height 48px, vertically centred |
| `.menu-btn` | `right: calc(sar + 4px); top: calc(sat + 8px)` | 48 × 48px |
| `.page-body` | `inset: calc(sat + 64px) 0 0 0`, `overflow-y: auto`, `padding-bottom: calc(sab + 270 * var(--u))` | empty in V1 |
| `.hub-rotator` | `right: calc(sar + 1.82 * var(--u)); bottom: calc(sab + 94 * var(--u))` | `calc(160 * var(--u))` square |
| `.hub-emblem` | `right: calc(sar + 14 * var(--u)); bottom: calc(sab + 18 * var(--u))` | `calc(58 * var(--u))` square |
| `.whisper` | `right: calc(sar + 20px); bottom: calc(sab + 264 * var(--u))` | `max-width: min(300px, 100vw - 40px)` |
| Menu panel | `right: calc(sar + 12px); top: calc(sat + 60px)` | `width: min(304px, 100vw - 24px)` |

Derived: the hub pivot sits 81.82u from the right edge and 174u above the bottom (V3's 28% elevation); the housing's right edge is 16u from the screen edge; dock offsets are `--dock-dx: calc(39 * var(--u))`, `--dock-dy: calc(127 * var(--u))`. Z-order: page head 2 · hub 10 · whisper 11 · menu 20.

---

## 4. Motion tokens

| Use | Duration | Easing | Property |
|---|---|---|---|
| Pad press | 100ms | `cubic-bezier(.2,0,0,1)` | transform |
| Active pad cross-fade | 160ms | linear | opacity |
| Spin spring-back, expand | 320ms | `cubic-bezier(.2,.9,.25,1.1)` | transform, opacity |
| Collapse | 360ms | `cubic-bezier(.3,0,.1,1)` | transform, opacity |
| Listening fill | 220ms | linear | opacity |
| Tide ↔ Wave swap | 240ms | `cubic-bezier(.3,.7,.2,1)` | transform, opacity |
| Halo pulse | 2000ms loop | `cubic-bezier(.2,.6,.3,1)` | transform, opacity |
| Whisper in / out | 160ms / 200ms | linear | opacity, transform |
| Menu open / close | 200ms / 140ms | `cubic-bezier(.2,0,0,1)` | transform, opacity |
| Tide state change | 480ms | `cubic-bezier(.3,.7,.2,1)` | transform, opacity |

MUST: transitions and keyframes touch only `transform` and `opacity` (plus `visibility` at `0s`). Colours flip instantly. `will-change: transform` on `.hub-rotator` only.

`@media (prefers-reduced-motion: reduce)`: every `animation: none`; every transition ≤ 1ms except opacity ≤ 120ms. Collapse and expand become a cross-fade. The halo holds still at `scale(1.16)`, opacity .5 (it sits inside the centre seam). Pack still poses come from the pack CSS.

---

## 5. Hub

### 5.1 Geometry — `src/hub/geometry.ts` (verbatim from `v3-grok-shell.json`, `morph-nest`, `data-o="pointy" data-c="hex"`)

SVG `viewBox="-80 -80 160 160"`; origin = pivot; y down. Constants: housing R 76 (apothem 65.82, ρ 10) · pad-outer apothem 59.82 · seam gap 5 · centre hex apothem 23 (ρ 4) · keep-out apothem 28 · groove apothem 55.82 · inlay apothem 19.

```ts
export const HOUSING = 'M65.82 32.23A10 10 0 0 1 60.82 40.89L5 73.11A10 10 0 0 1-5 73.11L-60.82 40.89A10 10 0 0 1-65.82 32.23L-65.82-32.23A10 10 0 0 1-60.82-40.89L-5-73.11A10 10 0 0 1 5-73.11L60.82-40.89A10 10 0 0 1 65.82-32.23L65.82 32.23Z';
export const PAD = {
  home:     'M26.25-18.04A1.5 1.5 0 0 1 24.75-18.04L4.5-29.73A9 9 0 0 0-4.5-29.73L-24.75-18.04A1.5 1.5 0 0 1-26.25-18.04L-54.32-34.25A2 2 0 0 1-54.32-37.71L-2-67.92A4 4 0 0 1 2-67.92L54.32-37.71A2 2 0 0 1 54.32-34.25L26.25-18.04Z',
  meals:    'M2.5 31.75A1.5 1.5 0 0 1 3.25 30.45L23.5 18.76A9 9 0 0 0 28 10.97L28-12.41A1.5 1.5 0 0 1 28.75-13.71L56.82-29.92A2 2 0 0 1 59.82-28.19L59.82 32.23A4 4 0 0 1 57.82 35.69L5.5 65.9A2 2 0 0 1 2.5 64.17L2.5 31.75Z',
  insights: 'M-28.75-13.71A1.5 1.5 0 0 1-28-12.41L-28 10.97A9 9 0 0 0-23.5 18.76L-3.25 30.45A1.5 1.5 0 0 1-2.5 31.75L-2.5 64.17A2 2 0 0 1-5.5 65.9L-57.82 35.69A4 4 0 0 1-59.82 32.23L-59.82-28.19A2 2 0 0 1-56.82-29.92L-28.75-13.71Z',
} as const;
export const GROOVE = 'M55.82 32.23L0 64.45L-55.82 32.23L-55.82-32.23L0-64.45L55.82-32.23Z';
export const CENTER = 'M23 10.97A4 4 0 0 1 21 14.43L2 25.4A4 4 0 0 1-2 25.4L-21 14.43A4 4 0 0 1-23 10.97L-23-10.97A4 4 0 0 1-21-14.43L-2-25.4A4 4 0 0 1 2-25.4L21-14.43A4 4 0 0 1 23-10.97L23 10.97Z';
export const INLAY = 'M19 10.97L0 21.94L-19 10.97L-19-10.97L0-21.94L19-10.97Z';
export const ANCHOR = { home: [0, -46.17], meals: [39.98, 23.09], insights: [-39.98, 23.09] } as const;   // icon centres, hub units

// Emblem, viewBox "-29 -29 58 58", pointy
export const EM_BODY = 'M25.11 11.04A6 6 0 0 1 22.11 16.23L3 27.27A6 6 0 0 1-3 27.27L-22.11 16.23A6 6 0 0 1-25.11 11.04L-25.11-11.04A6 6 0 0 1-22.11-16.23L-3-27.27A6 6 0 0 1 3-27.27L22.11-16.23A6 6 0 0 1 25.11-11.04L25.11 11.04Z';
export const EM_FACE = 'M18.19 8.77A3 3 0 0 1 16.69 11.37L1.5 20.13A3 3 0 0 1-1.5 20.13L-16.69 11.37A3 3 0 0 1-18.19 8.77L-18.19-8.77A3 3 0 0 1-16.69-11.37L-1.5-20.13A3 3 0 0 1 1.5-20.13L16.69-11.37A3 3 0 0 1 18.19-8.77L18.19 8.77Z';
export const EM_SEAMS = 'M7.79-4.5L17.67-10.2M0 9L0 20.4M-7.79-4.5L-17.67-10.2';
export const EM_RING = 'M21.65 12.5L0 25L-21.65 12.5L-21.65-12.5L0-25L21.65-12.5Z';   // V1 change: pointy hex ring (V3 drew a circle)
export const EM_CORE = 'M6.06 2.63A1.5 1.5 0 0 1 5.31 3.93L0.75 6.57A1.5 1.5 0 0 1-0.75 6.57L-5.31 3.93A1.5 1.5 0 0 1-6.06 2.63L-6.06-2.63A1.5 1.5 0 0 1-5.31-3.93L-0.75-6.57A1.5 1.5 0 0 1 0.75-6.57L5.31-3.93A1.5 1.5 0 0 1 6.06-2.63L6.06 2.63Z';
```

Alignment gate: housing, groove, pad outer edges, keep-out, centre face, inlay, Tide Cell cell and emblem are all pointy-top with parallel edges. Home is up, Meals lower-right, Insights lower-left. Nothing is flat-top.

### 5.2 DOM (built once by `hub.ts`; no inline `style` attributes — the CSP blocks them)

```html
<div class="hub-shell">
  <div class="hub-rotator" role="group" aria-label="Navigation hub">
    <svg class="hub-svg" viewBox="-80 -80 160 160">
      <defs>
        <clipPath id="clip-housing"><path d="HOUSING"/></clipPath>
        <clipPath id="clip-pad-home"><path d="PAD.home"/></clipPath>      <!-- + meals, insights -->
        <clipPath id="clip-center"><path d="CENTER"/></clipPath>
      </defs>
      <path class="hub-housing" d="HOUSING"/>
      <path class="hub-rim" d="HOUSING" clip-path="url(#clip-housing)"/>
      <path class="hub-arm" d="HOUSING"/>
      <g class="pad-layer">
        <g class="pad" data-tab="home" role="button" tabindex="0" aria-label="Home">   <!-- + meals, insights, in that order -->
          <path class="pad-face" d="PAD.home"/>
          <path class="pad-accent" d="PAD.home"/>
          <path class="pad-rim" d="PAD.home" clip-path="url(#clip-pad-home)"/>
          <path class="pad-groove" d="GROOVE" clip-path="url(#clip-pad-home)"/>
          <path class="pad-focus" d="PAD.home"/>
        </g>
        <path class="center-face" d="CENTER"/>
        <path class="center-listen" d="CENTER"/>
        <path class="center-rim" d="CENTER" clip-path="url(#clip-center)"/>
        <path class="center-inlay" d="INLAY"/>
      </g>
      <path class="center-halo" d="CENTER"/>
    </svg>
    <div class="hub-icons" aria-hidden="true">
      <span class="nav-icon-slot" data-icon="home"></span>      <!-- + meals, insights; filled from NAV_ICONS -->
    </div>
    <button type="button" class="center-btn" aria-label="Voice capture" aria-pressed="false">
      <span class="center-icon-slot" data-tide="s1" data-wave="off"></span>   <!-- holds both pack SVGs, stacked -->
    </button>
  </div>
  <button type="button" class="hub-emblem" aria-label="Open navigation hub">
    <svg viewBox="-29 -29 58 58" aria-hidden="true">
      <defs><clipPath id="clip-emblem"><path d="EM_BODY"/></clipPath></defs>
      <path class="emblem-body" d="EM_BODY"/>
      <path class="emblem-rim" d="EM_BODY" clip-path="url(#clip-emblem)"/>
      <path class="emblem-face" d="EM_FACE"/>
      <path class="emblem-seams" d="EM_SEAMS"/>
      <path class="emblem-ring" d="EM_RING"/>
      <path class="emblem-core" d="EM_CORE"/>
    </svg>
  </button>
</div>
```

State hooks: `.pad.is-active` + `aria-current="page"` on the pad matching `data-tab` (none when the tab is `shop`) · `.pad.is-pressed` while a pointer is down on it and no spin has started · `.hub-shell.is-spinning` · `.hub-shell.is-armed`. Focus order: Home → Meals → Insights → centre. `Enter`/`Space` activate pads. No text node, `<text>` or label inside the hub.

### 5.3 CSS — even emboss, sizes, transforms (`hub.css`, all selectors under `#hub-root`)

```css
.hub-shell   { position: absolute; inset: 0; pointer-events: none; z-index: 10; }
.hub-rotator { position: absolute; width: calc(160 * var(--u)); height: calc(160 * var(--u)); pointer-events: auto; touch-action: none;
               will-change: transform; transform-origin: 50% 50%;
               transform: translate(0px, 0px) rotate(var(--spin-deg, 0deg)) scale(calc(1 - .12 * var(--spin-progress, 0)));
               transition: transform 320ms cubic-bezier(.2,.9,.25,1.1), opacity 140ms linear, visibility 0s; }
.hub-shell.is-spinning .hub-rotator { transition: none; }
html[data-open="false"] .hub-rotator {
  transform: translate(var(--dock-dx), var(--dock-dy)) rotate(calc(var(--spin-sign, 1) * 120deg)) scale(.34);
  opacity: 0; visibility: hidden; pointer-events: none;
  transition: transform 360ms cubic-bezier(.3,0,.1,1), opacity 140ms linear 200ms, visibility 0s linear 360ms; }
.hub-svg { display: block; width: 100%; height: 100%; overflow: visible; }

/* faces */
.hub-housing { fill: var(--housing); filter: drop-shadow(0 0 7px var(--emboss-lo)); }
.pad-layer   { filter: drop-shadow(0 0 2.5px var(--emboss-seam)); }
.pad { pointer-events: none; transform-box: view-box; transform-origin: var(--ox) var(--oy); transition: transform 100ms cubic-bezier(.2,0,0,1); }
.pad[data-tab="home"]     { --ox: 0px;      --oy: -46.17px; }
.pad[data-tab="meals"]    { --ox: 39.98px;  --oy: 23.09px; }
.pad[data-tab="insights"] { --ox: -39.98px; --oy: 23.09px; }
.pad.is-pressed { transform: scale(.965); }
.pad-face { pointer-events: fill; }
.pad[data-tab="home"] .pad-face { fill: var(--pad-1); }
.pad[data-tab="meals"] .pad-face { fill: var(--pad-2); }
.pad[data-tab="insights"] .pad-face { fill: var(--pad-3); }
.pad-accent { fill: var(--accent); opacity: 0; transition: opacity 160ms linear; pointer-events: none; }
.pad.is-active .pad-accent { opacity: 1; }
.pad-groove { fill: none; stroke: var(--housing); stroke-width: 1.25px; stroke-linejoin: miter; pointer-events: none; }
html[data-mode="light"] .pad.is-active .pad-groove { stroke: var(--emboss-seam); }
.pad-focus  { fill: none; stroke: var(--fg); stroke-width: 2px; opacity: 0; pointer-events: none; }
.pad:focus-visible { outline: none; }
.pad:focus-visible .pad-focus { opacity: 1; }
.center-face   { fill: var(--center); }
.center-listen { fill: var(--accent); opacity: 0; transition: opacity 220ms linear; }
.center-inlay  { fill: none; stroke: var(--center-fg); stroke-width: 1.25px; opacity: .28; pointer-events: none; }

/* rim: the shape's own path, 2px stroke clipped to the shape = 1px inside highlight, identical on every side */
.hub-rim, .pad-rim, .center-rim, .emblem-rim { fill: none; stroke: var(--emboss-hi); stroke-width: 2px; pointer-events: none; }
.center-rim { stroke: var(--emboss-hi-center); }
.pad.is-active .pad-rim { stroke: var(--emboss-hi-accent); }
.hub-arm { fill: none; stroke: var(--accent); stroke-width: 2px; opacity: 0; pointer-events: none; transition: opacity 80ms linear; }
.hub-shell.is-armed .hub-arm { opacity: 1; }

/* icons stay upright while the hub turns */
.hub-icons { position: absolute; inset: 0; pointer-events: none; }
.nav-icon-slot { position: absolute; width: calc(20 * var(--u)); height: calc(20 * var(--u)); color: var(--pad-fg);
                 left: calc((80 + var(--ax)) * var(--u)); top: calc((80 + var(--ay)) * var(--u)); }
.nav-icon-slot[data-icon="home"]     { --ax: 0;      --ay: -46.17; }
.nav-icon-slot[data-icon="meals"]    { --ax: 39.98;  --ay: 23.09; }
.nav-icon-slot[data-icon="insights"] { --ax: -39.98; --ay: 23.09; }
html[data-tab="home"] .nav-icon-slot[data-icon="home"],
html[data-tab="meals"] .nav-icon-slot[data-icon="meals"],
html[data-tab="insights"] .nav-icon-slot[data-icon="insights"] { color: var(--accent-fg); }
.nav-icon-slot, .center-icon-slot { transform: translate(-50%, -50%) rotate(calc(-1 * var(--spin-deg, 0deg))); }
.nav-icon-slot svg { display: block; width: 100%; height: 100%; }

.center-btn { position: absolute; left: 50%; top: 50%; width: calc(48 * var(--u)); height: calc(48 * var(--u));
              margin: calc(-24 * var(--u)) 0 0 calc(-24 * var(--u)); padding: 0; border: 0; border-radius: 50%;
              background: transparent; color: var(--center-fg); touch-action: none; }
.center-icon-slot { position: absolute; left: 50%; top: 50%; width: calc(26 * var(--u)); height: calc(26 * var(--u)); display: block; }

.hub-emblem { position: absolute; width: calc(58 * var(--u)); height: calc(58 * var(--u)); padding: 0; border: 0; background: transparent; touch-action: none;
              transform: rotate(calc(var(--spin-sign, 1) * -60deg)) scale(.6); opacity: 0; visibility: hidden; pointer-events: none;
              transition: transform 280ms cubic-bezier(.2,0,0,1), opacity 160ms linear, visibility 0s linear 280ms; }
html[data-open="false"] .hub-emblem { transform: rotate(var(--spin-deg, 0deg)) scale(1); opacity: 1; visibility: visible; pointer-events: auto;
              transition: transform 300ms cubic-bezier(.2,.9,.25,1.2) 160ms, opacity 160ms linear 160ms, visibility 0s; }
.hub-emblem svg { display: block; width: 100%; height: 100%; overflow: visible; }
.emblem-body  { fill: var(--housing); filter: drop-shadow(0 0 7px var(--emboss-lo)); }
.emblem-face  { fill: var(--pad-1); }
.emblem-seams { fill: none; stroke: var(--housing); stroke-width: 1.5px; }
.emblem-ring  { fill: none; stroke: var(--hairline); stroke-width: 1px; stroke-linejoin: round; }
.emblem-core  { fill: var(--accent); }
.center-btn:focus-visible, .hub-emblem:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; }
```

**Emboss gate (MUST):** exactly two components per shape — a zero-offset halo and the clipped inside rim. Forbidden: any shadow with dx ≠ 0 or dy ≠ 0, inset shadows, translated duplicate shapes, one-sided strokes, gradients on a face, borders on housing/pads/centre. Test: rotate the hub 180°; housing and pad treatment must be indistinguishable.

Note on `transform-box: view-box`: length origins resolve in hub units from the SVG origin (the pivot), which is why `--ox/--oy` are the icon anchors and the halo uses `0px 0px`. Percentages would resolve from the viewBox corner and are wrong here.

### 5.4 Spin gesture — `gesture.ts`

| Step | Behaviour |
|---|---|
| Pivot | centre of `.center-btn`'s `getBoundingClientRect()`, read on `pointerdown`. |
| Arm | `pointerdown` inside `.hub-rotator`, ≥ 20u from the pivot (the centre is a dead zone, so a centre tap never spins). Primary pointer only. |
| Start | travel ≥ 8px → add `.is-spinning`, `setPointerCapture`, clear `.is-pressed`, suppress the pad tap. |
| Track | `θ = atan2(y − Py, x − Px)`; `Δ += wrap(θ − θprev)` into (−180°, 180°]; clamp Δ to ±140°. On `.hub-shell` set `--spin-deg: Δdeg` and `--spin-progress: min(1, |Δ| / 42)`. Toggle `.is-armed` at `|Δ| ≥ 42`; on first arming call `navigator.vibrate?.(10)`. One write per `requestAnimationFrame`. |
| Release | `|Δ| ≥ 42°` → set `--spin-sign` to `1` (clockwise) or `-1`, then `set({ hubOpen: false, listening: false })`. Always remove `--spin-deg`, `--spin-progress`, `.is-spinning`, `.is-armed` (under 42° the hub springs back in 320ms). `pointercancel` = release under threshold. |
| Expand | tap on `.hub-emblem`, or a ≥ 42° spin on it (same tracking, pivot = emblem centre, no dead zone) → `set({ hubOpen: true })`; focus moves to the active pad, or Home when the tab is `shop`. |
| Keyboard | `Escape` with focus inside `.hub-rotator` → collapse with `--spin-sign: 1`, focus moves to the emblem. `Enter`/`Space` on the emblem expands. |
| Tap | a pad `pointerup` with no spin started → `set({ tab })`. |

`hubOpen` persists, so the app reopens the way it was left. While collapsed, `.hub-rotator` gets the `inert` attribute.

### 5.5 Nav icons — `soft-duotone`, verbatim from `v3-composer-shell.json` → `navIconPacks[0].icons`

Each icon is `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">…</svg>` with these children. The first path of each is the tone shape: `fill="currentColor" fill-opacity=".2" stroke="none"`.

| Icon | Tone path + outline `d` (same value for both) | Detail path `d` |
|---|---|---|
| `home` | `M4.4 10.4L12 3.6L19.6 10.4V18.6A2 2 0 0 1 17.6 20.6H6.4A2 2 0 0 1 4.4 18.6Z` | `M3.4 11.3L12 3.6L20.6 11.3` and `M12 20.6V15.6` |
| `meals` | `M3.4 11.4H20.6C20.6 16.6 16.8 20.6 12 20.6C7.2 20.6 3.4 16.6 3.4 11.4Z` | `M9 8.4Q7.6 7.15 9 5.9T9 3.4M15 8.4Q13.6 7.15 15 5.9T15 3.4` |
| `insights` | `M3.4 20.6V14.6H9.13V9.6H14.87V3.6H20.6V20.6Z` | `M9.13 14.6V20.6M14.87 9.6V20.6` |
| `shop` | `M3.4 9.6H20.6L19.2 18.9A2 2 0 0 1 17.22 20.6H6.78A2 2 0 0 1 4.8 18.9Z` | `M8 9.6V7.4A4 4 0 0 1 16 7.4V9.6` |

Pads render them at 20u; the menu row renders `shop` at 22px. Icons take colour from `currentColor` only.

---

## 6. Centre hex: Tide Cell ↔ Audio Wave, in place

### 6.1 Idle — Tide Cell by time of day (`tide.ts`)

| Period | Local hour | `data-tide` | Reads as |
|---|---|---|---|
| Dawn | 05:00–10:59 | `s1` | low water (30%), slow swell, one glint |
| Midday | 11:00–15:59 | `s2` | high water (72%), lively wave, two rising bubbles |
| Dusk | 16:00–20:59 | `s3` | half water (50%), cell tilted 8° and rocking |
| Night | 21:00–04:59 | `s4` | brimming (88%), slow ripple |

`state.tod === 'auto'` → period from `new Date().getHours()`; otherwise the chosen period. Recompute on load, on a `tod` change, on `visibilitychange` → visible, and with one `setTimeout` aimed at the next boundary (05, 11, 16, 21). Write the result to `.center-icon-slot[data-tide]`; the pack morphs between states in 480ms.

### 6.2 Listening — toggled by tapping the centre (`center.ts`)

Tap the centre → `set({ listening: !state.listening })`. Nothing opens, nothing covers the page, nothing else moves.

| Layer | Idle | Listening |
|---|---|---|
| `.center-listen` (accent fill over the centre face) | `opacity: 0` | `opacity: 1`, 220ms linear |
| Tide Cell SVG | `opacity: 1; transform: scale(1)` | `opacity: 0; transform: scale(.6)`, 240ms; its loops paused (`animation-play-state: paused`) |
| Audio Wave SVG | `opacity: 0; transform: scale(.6)`, `data-wave="off"` (bars rest as dots, no loops) | `opacity: 1; transform: scale(1)`, `data-wave="s4"` |
| `.center-btn` colour | `var(--center-fg)` | `var(--accent-fg)` (instant) |
| `.center-inlay` stroke | `var(--center-fg)` | `var(--accent-fg)` (instant) |
| `.center-rim` stroke | `var(--emboss-hi-center)` | `var(--emboss-hi-accent)` (instant) |
| `.center-halo` | `opacity: 0` | pulse loop (§6.3) |
| `.center-btn[aria-pressed]` | `false` | `true` |

The wave has two live states, so the icon reacts to the voice without any per-frame JavaScript: `data-wave="s4"` (travelling sine, side brackets) while waiting for speech, `data-wave="s2"` (energetic bars) between the recogniser's `speechstart` and `speechend`. Haptics: `navigator.vibrate?.(12)` on start, `navigator.vibrate?.([8, 40, 8])` on stop.

Listening is non-modal: pads still navigate and the menu button still works (opening the menu stops listening). Listening stops on a second centre tap, `Escape`, hub collapse, page hidden, recogniser `end`, or 7s without a result.

### 6.3 Halo

```css
.center-halo { fill: none; stroke: var(--accent); stroke-width: 1.5px; opacity: 0; pointer-events: none;
               transform-box: view-box; transform-origin: 0px 0px; }
html[data-listening="true"] .center-halo { animation: hub-halo 2000ms cubic-bezier(.2,.6,.3,1) infinite; }
@keyframes hub-halo { from { transform: scale(1); opacity: .6; } to { transform: scale(1.36); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  html[data-listening="true"] .center-halo { animation: none; transform: scale(1.16); opacity: .5; }
}
```

One ring, the centre's own hex outline, expanding across the 5px seam and fading 3 units into the pads. It is drawn above the pad layer and outside its drop-shadow filter.

### 6.4 The whisper — one bare line, no container

`#whisper` is plain text sitting above the housing's top vertex, right-aligned to the hub. It has no background, border, shadow, icon, button or input, so it cannot read as a pill, popover or sheet. It is the only feedback beyond the centre hex, and it exists because a microphone with no echo is a black box.

```css
.whisper { position: absolute; margin: 0; text-align: right; pointer-events: none; z-index: 11;
           font: 500 15px/20px var(--font-body); color: var(--fg);
           opacity: 0; transform: translateY(4px); transition: opacity 200ms linear, transform 200ms linear; }
.whisper.is-on   { opacity: 1; transform: translateY(0); transition-duration: 160ms; }
.whisper.is-idle { color: var(--muted); }
```

| Moment | Text | Colour | Lifetime |
|---|---|---|---|
| Listening, nothing heard yet | `Listening…` | `--muted` (`.is-idle`) | until the first result |
| Interim and final results | the transcript; when longer than 72 characters show `…` + the last 71 | `--fg` | live |
| Stopped with a transcript | final transcript | `--fg` | holds 2400ms, then fades |
| Stopped with nothing heard | — | — | fades at once |
| Microphone permission denied | `Microphone is blocked. Allow it in site settings.` | `--fg` | 3200ms |
| Recogniser needs the network | `Voice capture needs a connection.` | `--fg` | 3200ms |
| No Web Speech API | `Voice capture isn't available in this browser.` | `--fg` | 3200ms |

On the three error rows the centre never enters (or immediately leaves) the listening state; the wave must not animate when nothing is being heard.

**No typed fallback in V1.** A text field would open the keyboard, resize the viewport and push the hub; it is a floating input by nature; and there is nowhere to send the text yet. It comes back with the data layer, as a page-level field, not a hub popover.

### 6.5 Speech — `speech.ts`

`const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition`. Config: `lang = navigator.language`, `interimResults = true`, `continuous = true`, `maxAlternatives = 1`. Create a fresh instance per session. Map events: `speechstart`/`speechend` → wave state; `result` → whisper; `error` with `not-allowed` or `service-not-allowed` → blocked copy, `network` → connection copy, `no-speech` and `aborted` → silent stop; `end` → `set({ listening: false })`. Call `abort()` when listening is stopped by anything other than the recogniser.

On a final result, dispatch `window.dispatchEvent(new CustomEvent('tide:capture', { detail: { text, at: Date.now() } }))`. That event is the seam for the future data layer. **V1 stores nothing**: the transcript is shown and then discarded.

### 6.6 Packs — `packs.ts`, `packs.css` (port from `v3-grok-shell.json`)

Sources: `centerIconPacks[0]` (`tide-cell`) and `centerIconPacks[1]` (`audio-wave`): take `svg` and `css` verbatim, then apply only these edits.

| # | Edit |
|---|---|
| 1 | Replace `{{uid}}` with `tide`. Keep the `gk3-` class and keyframe names (they do not collide between the two packs). |
| 2 | Tide Cell CSS: replace every `.center-icon-slot[data-state=` with `.center-icon-slot[data-tide=`. |
| 3 | Audio Wave CSS: replace every `.center-icon-slot[data-state=` with `.center-icon-slot[data-wave=`. Only `s2` and `s4` are ever set; the `s1`/`s3` rules may be deleted. |
| 4 | Audio Wave: add `.center-icon-slot[data-wave="off"] .gk3-ci-audio-wave .gk3-b { transform: scaleY(.14); }` so the bars grow out of dots when listening starts. |
| 5 | Tide Cell night (`s4`): delete the `<circle class="gk3-r">`, the `.gk3-r` rule, the `.gk3-c` wiggle rule and keyframes `gk3-tg` / `gk3-th`; change the ripple from `gk3-tf .6s` to `gk3-tf 1.4s`. In V3 the ring and wiggle meant "alert"; at night they would nag for eight hours and compete with the listening halo. |
| 6 | Stack both SVGs in the slot: `.center-icon-slot svg { position: absolute; inset: 0; width: 100%; height: 100%; transition: transform 240ms cubic-bezier(.3,.7,.2,1), opacity 240ms linear; }` plus the idle/listening values from §6.2, keyed on `html[data-listening]`. |

Both packs keep their own reduced-motion blocks. Both use `currentColor` only.

---

## 7. Chrome: title, menu, pages

### 7.1 Page title and menu button

- `.page-title`: `font: 600 clamp(22px, 6.4vw, 28px)/1 var(--font-display); letter-spacing: -0.02em; margin: 0; display: flex; align-items: center;`. Text is exactly `Home`, `Meals`, `Insights` or `Shopping`. Nothing else is rendered in the head — no date, no greeting, no app name.
- `.menu-btn`: 48 × 48px, transparent, `color: var(--fg)`. Icon: three horizontal lines, each 18px long, `stroke-width: 2`, round caps, 6px apart, centred (inline SVG `viewBox="0 0 24 24"`, lines at y = 6, 12, 18 from x = 3 to 21). The icon does not morph when open. Pressed: `::before` circle Ø40 in `var(--state-layer)`. Focus: `outline: 2px solid var(--fg); outline-offset: 2px`. `aria-expanded` mirrors `state.menuOpen`.

### 7.2 Menu panel (`#menu-panel`, built by `menu.ts`)

Anchored under the `☰`. `background: var(--surface); border: 1px solid var(--border); border-radius: 20px; box-shadow: 0 8px 24px var(--shadow-key); padding: 8px;`. Closed: `opacity: 0; transform: translateY(-6px) scale(.97); visibility: hidden; transform-origin: top right`. On short viewports it scrolls inside itself: `max-height: calc(100dvh - env(safe-area-inset-top, 0px) - 72px); overflow-y: auto`. **No scrim**: an invisible full-viewport catcher behind the panel closes it on tap, and the hub stays visible so palette and theme changes preview live.

| Order | Row | Spec |
|---|---|---|
| 1 | **Shopping & Pantry** | `<button>` 52px high: `shop` icon 22px, label Lexend 500 15px. Tap → `set({ tab: 'shop', menuOpen: false })`. |
| — | divider | 1px `var(--border)`, 8px vertical margin |
| 2 | **Palette** | group label, then two radio rows 44px high: a 20px swatch (circle split diagonally, the palette's dark `--bg` and its `--accent`, defined once in `tokens.css` on `:root` as `--swatch-pm-bg: #0B1222; --swatch-pm-accent: #FB803C; --swatch-pv-bg: #130A17; --swatch-pv-accent: #F4D340`), label `Persimmon Midnight` / `Pollen & Void` (Lexend 500 14px), and a check mark on the selected row. → `set({ scheme })` |
| 3 | **Theme** | group label, then a 3-segment control: `Auto` · `Light` · `Dark`. → `set({ mode })` |
| 4 | **Time of day** | group label, then a 5-segment control: `Auto` · `Dawn` · `Midday` · `Dusk` · `Night`. → `set({ tod })` |

- Group label: Lexend 500 12px, `var(--muted)`, `letter-spacing: .02em`, padding `10px 8px 6px`. Sentence case as written above.
- Segmented control: track `var(--surface-2)`, radius 12, padding 2px; segments equal width, **44px high**, Lexend 500 13px (12px in the 5-segment control), `color: var(--fg)`. Selected segment: `background: var(--accent); color: var(--accent-fg); border-radius: 10px`. No sliding thumb animation.
- Semantics: each group is `role="radiogroup"` with `aria-labelledby`; options are `role="radio"` + `aria-checked`, roving `tabindex`, arrow keys move and select.
- Changes apply and persist immediately. The panel stays open after an appearance change and closes after Shopping & Pantry.
- Open: focus the first row when opened via keyboard, or focus `#menu-panel` (`tabindex="-1"`, no focus ring) when opened via pointer tap so the first row does not draw a boxed focus outline on touch. Close: tap outside, tap `☰`, `Escape`, Android Back, or focus leaving the panel; focus returns to `☰`. Android Back works because opening pushes a history entry (`history.pushState({ menu: true }, '')`) and `popstate` closes; any other close calls `history.back()` when that entry is on top (or `replaceState` when navigating to `/shopping`).

### 7.3 Theme resolution (`theme.ts`)

`mode: 'auto'` follows `matchMedia('(prefers-color-scheme: light)')` and its `change` event; no OS preference resolves to dark. On every change of `scheme` or resolved mode: set `html[data-mode]`, set `document.documentElement.style.colorScheme`, and set `<meta name="theme-color">` to that mode's `--bg` (`#0B1222`, `#F9F2E9`, `#130A17`, `#F8F5E4`). First paint is handled by `boot.js` (§9.3), so there is no flash.

### 7.4 Pages and routing (`pages.ts`)

| Tab | Path | Title | `document.title` |
|---|---|---|---|
| `home` | `/` | Home | `Home · Tide` |
| `meals` | `/meals` | Meals | `Meals · Tide` |
| `insights` | `/insights` | Insights | `Insights · Tide` |
| `shop` | `/shopping` | Shopping | `Shopping · Tide` |

`pages.ts` subscribes to `tab`: updates the title text, `document.title` and the URL. Pad switches use `history.replaceState` (tabs do not stack); entering `shop` from another tab uses `pushState`, so Android Back returns to where the user was. On load and on `popstate` it maps `location.pathname` → `set({ tab })`; an unknown path becomes `home` with `replaceState('/')`. After a tab change, move focus to `#page-body` only when the change came from the menu. `.page-body` is **empty** in V1 — builders add no cards, hints or empty-state art.

---

## 8. Colour

Four token blocks in `theme/tokens.css`, selected by `html[data-scheme="…"][data-mode="…"]`. Dark values are V3's, unchanged, plus three new emboss tokens. Both light modes are redesigned.

### 8.1 Why V3 light mode felt weak (measured from V3 §6.1 / §6.3)

| # | Defect | V3 evidence (PM light · PV light) | V1 fix |
|---|---|---|---|
| 1 | The housing vanished into the page. | housing vs `--bg` **1.02 · 1.03**; vs the wash 1.07 | Housing is now a clearly deeper tone than the page: **1.42 · 1.59**. |
| 2 | Half the emboss was missing: the white rim cannot show on a near-white plate. | rim vs housing **1.09** | Rim vs housing **1.53 · 1.67**; the highlight reads as a crisp porcelain edge. |
| 3 | The halo was a cold blue-grey smudge on a warm page. | `--emboss-lo` `rgba(14,26,50,.20)` over a peach wash | Halos are warm and hue-matched: umber for Persimmon, plum for Pollen. |
| 4 | The dark centre wore a stark white outline. | one rim token for every surface: white `.88` on the ink centre = **12.4:1** ring | Three rim tokens: plates, centre, accent. Centre rim drops to 1.90 · 1.24. |
| 5 | Persimmon light was two temperatures at once. | blue-white page `oklch(.972 .007 261)` fading into peach `oklch(.945 .031 55)`; blue-grey pads | One warm family: ivory page → peach wash, sand housing, cream pads, with navy kept as ink. |
| 6 | Persimmon's active pad was too close to its neighbours and its icon did not flip. | accent vs pad **2.76** (< 3); icon went from navy to near-black | Deeper persimmon `#BB4802` with a cream icon: 4.12–4.48 vs pads, a real dark → light flip. |
| 7 | Pollen light's active pad fused with the centre, and pollen itself all but disappeared. | plum pad vs plum-black centre **1.60**; yellow only as a 20px icon | The centre becomes the pollen heart `#F6D635`; plum stays the selection colour. Active pad vs centre **7.58**. |

Light-mode structure (both palettes): **page (lightest) › pads › housing (deepest plate)**. Lighter keys sit in a deeper bed, so the zero-offset halo and the white rim both have something to bite on. Dark mode keeps its structure: night housing, slate pads, paper centre.

### 8.2 Tokens

| Token | PM dark | PM light | PV dark | PV light |
|---|---|---|---|---|
| `--bg` | `#0B1222` | `#F9F2E9` | `#130A17` | `#F8F5E4` |
| `--bg-wash` | `#141A33` | `#FADDC5` | `#221026` | `#F3E7AE` |
| `--surface` | `#161E2F` | `#FFFBF6` | `#1F1523` | `#FEFDF4` |
| `--surface-2` | `#1E273B` | `#F2EADE` | `#291E2E` | `#F1EDDA` |
| `--fg` | `#F3EEE6` | `#131E37` | `#F2EFE0` | `#24172A` |
| `--muted` | `#A1ABBE` | `#505B6F` | `#AFA2B5` | `#635568` |
| `--border` | `#2B354A` | `#DCCFC0` | `#372B3D` | `#D8D3BA` |
| `--hairline` | `#49556F` | `#BAA794` | `#58495F` | `#B3A1B4` |
| `--accent` | `#FB803C` | `#BB4802` | `#F4D340` | `#50305E` |
| `--accent-fg` | `#241006` | `#FFF9F1` | `#201A03` | `#F7D644` |
| `--housing` | `#202A3E` | `#DCCBB8` | `#2E2234` | `#D1BFCF` |
| `--pad-1` (home) | `#313D55` | `#F6EDE1` | `#423449` | `#F3EFDB` |
| `--pad-2` (meals) | `#36435D` | `#F3E8DA` | `#493A50` | `#EFEBD3` |
| `--pad-3` (insights) | `#3B4965` | `#F0E3D3` | `#504058` | `#EBE6CC` |
| `--pad-fg` | `#E9EFF9` | `#1A263F` | `#F2ECF6` | `#2B1E31` |
| `--center` | `#ECE3D6` | `#17233C` | `#EFE8CE` | `#F6D635` |
| `--center-fg` | `#0D1528` | `#F9F4EE` | `#1B121F` | `#24172A` |
| `--emboss-lo` (housing + emblem halo) | `rgba(1,2,5,.55)` | `rgba(84,48,18,.30)` | `rgba(3,1,4,.55)` | `rgba(52,24,62,.28)` |
| `--emboss-seam` (pad-layer halo) | `rgba(1,2,5,.55)` | `rgba(84,48,18,.26)` | `rgba(3,1,4,.55)` | `rgba(52,24,62,.24)` |
| `--emboss-hi` (housing, pads, emblem rim) | `rgba(255,255,255,.13)` | `rgba(255,255,255,.92)` | `rgba(255,255,255,.13)` | `rgba(255,255,255,.92)` |
| `--emboss-hi-center` | `rgba(255,255,255,.60)` | `rgba(255,255,255,.20)` | `rgba(255,255,255,.60)` | `rgba(255,255,255,.60)` |
| `--emboss-hi-accent` (active pad, listening centre) | `rgba(255,255,255,.28)` | `rgba(255,255,255,.30)` | `rgba(255,255,255,.55)` | `rgba(255,255,255,.22)` |
| `--state-layer` | `rgba(243,238,230,.10)` | `rgba(19,30,55,.10)` | `rgba(242,239,224,.10)` | `rgba(36,23,42,.10)` |
| `--shadow-key` (menu panel only) | `rgba(1,2,5,.46)` | `rgba(84,48,18,.18)` | `rgba(3,1,4,.46)` | `rgba(52,24,62,.18)` |

PM = `persimmon-midnight`, PV = `pollen-void`. Dropped from V3: `--pad-4`, `--housing-border`, `--shadow-ambient`, `--accent-soft`, `--scrim`, `--punch`, every `analogous` value, and the `candle-plum` / `verdigris-night` schemes.

Character, in one line each. **Persimmon Midnight light**: ivory paper, a sand-stone hub with cream keys, a midnight-navy heart, burnt-persimmon selection. **Pollen & Void light**: pollen-cream paper, a void-tinted (mauve) stone hub with cream keys, a pollen-yellow heart, void-plum selection. In light mode the listening fill is the selection colour, so the centre visibly changes (navy → persimmon, pollen → plum).

### 8.3 Verified contrast (WCAG 2.x relative luminance; translucent tokens composited over their surface first)

| Pair | Required | PM dark | PM light | PV dark | PV light |
|---|---|---|---|---|---|
| Pad icon `--pad-fg` on pads 1 · 2 · 3 | ≥ 4.5 | 9.42 · 8.58 · 7.81 | 13.01 · 12.47 · 11.94 | 9.95 · 9.03 · 8.17 | 13.64 · 13.13 · 12.55 |
| Active icon / selected segment: `--accent-fg` on `--accent` | ≥ 4.5 | 7.17 | 4.97 | 11.76 | 7.61 |
| Centre icon `--center-fg` on `--center` | ≥ 4.5 | 14.31 | 14.31 | 14.84 | 11.85 |
| Listening wave `--accent-fg` on `--accent` | ≥ 4.5 | 7.17 | 4.97 | 11.76 | 7.61 |
| Title / whisper `--fg` on `--bg` · on `--bg-wash` | ≥ 7 | 16.18 · 14.84 | 14.90 · 12.78 | 16.80 · 15.55 | 15.57 · 13.69 |
| Menu text `--fg` on `--surface` · on `--surface-2` | ≥ 7 | 14.42 · 12.91 | 16.07 · 13.87 | 15.30 · 13.79 | 16.71 · 14.51 |
| `--muted` on `--bg-wash` · `--surface` | ≥ 4.5 | 7.41 · 7.20 | 5.29 · 6.65 | 7.40 · 7.28 | 5.56 · 6.79 |
| Active pad vs inactive pads (`--accent` vs pads, minimum) | ≥ 3 | 3.55 | 4.12 | 6.43 | 8.69 |
| `--accent` vs `--housing` (active pad, halo ring, armed ring) | ≥ 3 | 5.65 | 3.29 | 10.21 | 6.27 |
| Selected segment `--accent` vs track `--surface-2` | ≥ 3 | 5.86 | 4.36 | 10.79 | 9.28 |
| Housing vs `--bg` · vs `--bg-wash` | ≥ 1.25 · ≥ 1.15 | 1.30 · 1.19 | 1.42 · 1.22 | 1.29 · 1.19 | 1.59 · 1.40 |
| Pads vs housing (seam), minimum–maximum | ≥ 1.25 | 1.32–1.59 | 1.25–1.36 | 1.30–1.59 | 1.39–1.51 |
| Rim on housing · on pads (minimum) | ≥ 1.25 · ≥ 1.12 | 1.51 · 1.45 | 1.53 · 1.15 | 1.51 · 1.46 | 1.67 · 1.14 |
| Rim on centre · on accent | ≥ 1.10 | 1.16 · 1.30 | 1.90 · 1.68 | 1.13 · 1.23 | 1.24 · 1.92 |
| Housing halo at the shape edge (50% of `--emboss-lo`) on `--bg` | light ≥ 1.25 | 1.03 | 1.30 | 1.02 | 1.32 |

Every icon and text pair clears 4.5:1; the lowest in the app is 4.97 (cream icon on Persimmon light's active pad). In dark mode the halo is near-black on near-black by design; the housing separates from the page by its own tone and rim, exactly as in the locked V3 look.

Known soft spot, by design: in **Pollen & Void dark** the idle centre (cream `#EFE8CE`) and the listening fill (pollen `#F4D340`) differ mainly in saturation (1.20:1 luminance). The Tide → Wave swap, the inlay flip and the halo carry the state there. Check it on a phone; if it reads weak, raise the halo's starting opacity to .8 for that mode only.

### 8.4 Rules

- No `transition` on any colour property. No colour literal outside the files listed in §2.
- Builders add no new colour pairs. `color-mix()` behind text or icons is not used.
- Active pad = whole pad fill + icon flip, never an outline or dot.

---

## 9. Preferences and first paint

### 9.1 Storage

One key, `tide.prefs.v1`, JSON `{ scheme, mode, tod, hubOpen }`. Unknown or invalid values fall back per field. Storage failures (private mode, quota) are swallowed; the app works for the session. The current tab and listening state are never stored.

### 9.2 Defaults

`scheme: 'persimmon-midnight'` · `mode: 'auto'` (follows the phone; dark when the OS states no preference) · `tod: 'auto'` · `hubOpen: true`.

### 9.3 `public/boot.js` (verbatim; runs before first paint)

```js
(function () {
  var d = document.documentElement, p = {};
  try { p = JSON.parse(localStorage.getItem('tide.prefs.v1') || '{}') || {}; } catch (e) {}
  var scheme = p.scheme === 'pollen-void' ? 'pollen-void' : 'persimmon-midnight';
  var mode = p.mode === 'light' || p.mode === 'dark' ? p.mode
    : (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  d.dataset.scheme = scheme;
  d.dataset.mode = mode;
  d.dataset.open = String(p.hubOpen !== false);
  d.style.colorScheme = mode;
  var bg = { 'persimmon-midnight': { dark: '#0B1222', light: '#F9F2E9' }, 'pollen-void': { dark: '#130A17', light: '#F8F5E4' } }[scheme][mode];
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', bg);
})();
```

---

## 10. Typography

| Role | Family | Use |
|---|---|---|
| `--font-display` | `'Unbounded', 'Lexend', system-ui, sans-serif` | the page title only (one word) |
| `--font-body` | `'Lexend', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` | menu, whisper, everything else |

- Self-hosted Latin subset WOFF2 committed to `src/assets/fonts/`: static 600 `unbounded-latin-wght.woff2` (`@fontsource/unbounded` 600, ~21 KB, keeping total fonts under 70 KB since only weight 600 is used) and variable `lexend-latin-wght.woff2` (`@fontsource-variable/lexend`, ~40 KB). Both are OFL. No request to Google at runtime.
- `@font-face` in `base.css`: `font-weight: 600` (Unbounded), `300 700` (Lexend); `font-display: block` for Unbounded, `swap` for Lexend. Weights used: Unbounded 600; Lexend 500 (and 400 if body copy appears later).
- Both files are preloaded in `index.html` (`<link rel="preload" as="font" type="font/woff2" crossorigin href="/src/assets/fonts/…">`; Vite rewrites the URL to the hashed asset) and precached by the service worker. Result: the title never renders in a fallback face — it is briefly invisible on a cold first load, and instant from cache after that, including offline.

---

## 11. Accessibility

- Every interactive element has an accessible name: pads `Home` / `Meals` / `Insights`, centre `Voice capture` (`aria-pressed`), emblem `Open navigation hub`, `☰` `Menu`.
- Touch targets at the smallest scale (u = 1px): pads ≈ 55px effective, centre 48px, emblem 58px, `☰` 48px, menu rows ≥ 44px. Pads hit-test on the path fill, not the bounding box.
- Keyboard: Tab order is title → `☰` → Home → Meals → Insights → centre (emblem when collapsed). `Escape` per §2.1. Visible focus everywhere (pad focus path, 2px `--fg` outlines).
- Collapse has a non-gesture path (`Escape`); expand is a plain button.
- `#whisper` is a polite live region; transcript updates are throttled to one announcement per 1.5s.
- Reduced motion per §4. Zoom is not blocked. `lang="en"`.

---

## 12. PWA

### 12.1 `vite.config.ts`

```ts
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: { target: 'es2022', cssMinify: true, assetsInlineLimit: 0 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['boot.js', 'icons/*'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
      manifest: {
        id: '/',
        name: 'Tide',
        short_name: 'Tide',
        description: 'Meals, in rhythm.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0B1222',
        theme_color: '#0B1222',
        categories: ['food', 'lifestyle'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: '/icons/icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
        shortcuts: [{ name: 'Shopping & Pantry', url: '/shopping' }],
      },
    }),
  ],
});
```

If the installed plugin version rejects an option name, keep the behaviour and adjust the key; do not drop precaching, the navigation fallback or auto-update.

### 12.2 Behaviour

- Installable as an Android WebAPK: HTTPS, manifest with 192 and 512 icons, a maskable icon, `display: standalone`, a registered service worker.
- Fully offline after the first visit: shell, fonts and icons are precached. Voice capture is the only feature that needs a connection, and it says so (§6.4).
- Updates apply silently on the next launch (`autoUpdate`); there is no update prompt UI.
- `theme-color` follows the active palette and mode at runtime (§7.3); the manifest value covers the splash screen.

### 12.3 App icon — a pointy-top hex, the hub in miniature

`public/icons/icon-maskable.svg` (all art inside the 80% safe circle):

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0B1222"/>
  <g id="art" stroke-linejoin="round">
    <polygon points="256,84 405,170 405,342 256,428 107,342 107,170" fill="#202A3E" stroke="#202A3E" stroke-width="24"/>
    <polygon points="256,116 377.2,186 377.2,326 256,396 134.8,326 134.8,186" fill="#36435D" stroke="#36435D" stroke-width="14"/>
    <polygon points="256,136 359.9,196 359.9,316 256,376 152.1,316 152.1,196" fill="none" stroke="#202A3E" stroke-width="5"/>
    <path d="M256 256V411M256 256L121.8 178.5M256 256L390.2 178.5" fill="none" stroke="#202A3E" stroke-width="14"/>
    <polygon points="256,186 316.6,221 316.6,291 256,326 195.4,291 195.4,221" fill="#202A3E" stroke="#202A3E" stroke-width="14"/>
    <polygon points="256,202 302.8,229 302.8,283 256,310 209.2,283 209.2,229" fill="#FB803C" stroke="#FB803C" stroke-width="10"/>
  </g>
</svg>
```

`public/icons/icon.svg` = the same `<g>` without the `<rect>`, wrapped in `<g transform="translate(256 256) scale(1.24) translate(-256 -256)">` (transparent background, hex fills the canvas). `scripts/icons.mjs` rasterises with `sharp`: `icon.svg` → `icon-192.png`, `icon-512.png`; `icon-maskable.svg` → `maskable-192.png`, `maskable-512.png`, `apple-touch-180.png`. PNGs are committed. The icon is fixed to Persimmon Midnight dark; it does not follow the palette.

---

## 13. Cloudflare Pages

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment | `NODE_VERSION=22` |
| SPA fallback | Ship **no `404.html`** and no `_redirects`; Pages then serves `index.html` for unknown paths. (If this is ever deployed as Workers static assets instead, set `not_found_handling = "single-page-application"`.) |
| Manual deploy | `npx wrangler pages deploy dist --project-name tide` |

### 13.1 `public/_headers` (verbatim)

```
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=(), usb=()
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/icons/*
  Cache-Control: public, max-age=86400

/sw.js
  Cache-Control: no-cache

/workbox-*.js
  Cache-Control: no-cache

/registerSW.js
  Cache-Control: no-cache

/boot.js
  Cache-Control: no-cache

/manifest.webmanifest
  Cache-Control: no-cache

/index.html
  Cache-Control: no-cache

/
  Cache-Control: no-cache
```

CSP consequences (MUST): no inline `<script>`, no inline `<style>`, no `style="…"` attributes in markup or in HTML strings passed to `innerHTML`. Setting custom properties through the CSSOM (`el.style.setProperty('--spin-deg', …)`) is allowed and is how the gesture works.

---

## 14. Audit gates

One failure blocks the release. **O** = Opus 5.5 (visual), **N** = Neon (performance, PWA, accessibility).

| # | Gate | Owner |
|---|---|---|
| G1 | Screen shows only: title, `☰`, hub (or emblem), and the whisper while listening. No hex canvas, date, greeting, app name, cards, footer, `×`. | O |
| G2 | Hub is `morph-nest`, pointy-top, with a pointy-top hex centre; housing, groove, centre, inlay, Tide Cell and emblem edges are parallel. No flat-top hex anywhere, including the app icon. | O |
| G3 | Paths, anchors and seam gaps match §5.1 exactly (seams 4.5–5.0 units everywhere, icons within 0.5 unit of their anchors). | O |
| G4 | Emboss: zero-offset halo + clipped inside rim only; 180° rotation test passes in all four modes. | O |
| G5 | Token values match §8.2 exactly; no colour literal outside the allowed files; no colour transitions. | O · N |
| G6 | Both light modes: housing clearly separates from the page, the rim is visible on housing and pads, the centre has no stark outline, the active pad is unmistakable against pads and centre. | O |
| G7 | Contrast: every row of §8.3 holds when measured on the build. | N |
| G8 | Pads are icon-only, `soft-duotone`, upright during spin; the active pad fills fully and flips its icon; no pad is active on Shopping. | O |
| G9 | Spin: ≥ 42° collapses into the emblem, < 42° springs back, tap or reverse-spin expands, `Escape` collapses, the armed ring shows at 42°, a centre tap never starts a spin. | N |
| G10 | Centre idle shows the right Tide Cell state for the local hour and for each manual choice; states morph, they do not swap. | O |
| G11 | Centre tap toggles listening in place: accent fill, Tide → Wave swap, halo pulse, second tap reverses. No popover, sheet, scrim, pill, input or layout shift. | O · N |
| G12 | Whisper is bare text, shows the copy in §6.4, and never appears unless listening or just stopped. Errors never leave the wave animating. | O · N |
| G13 | Menu: `☰` (three lines, 48px target), rows and order per §7.2, exactly two palettes, changes preview live and persist across reload, Android Back and `Escape` close it. | O · N |
| G14 | No flash of the wrong theme on reload in any of the four modes; `theme-color` matches the active `--bg`. | N |
| G15 | Only `transform` / `opacity` animate; spin, collapse and centre loops hold 60fps on a mid-range Android phone; reduced motion honoured. | N |
| G16 | JS + CSS ≤ 25 KB gzip; no runtime dependencies; no third-party requests. | N |
| G17 | Lighthouse: installable PWA, works offline after first load, maskable icon present; fonts load from the origin and from cache offline. | N |
| G18 | Layout holds at 320 × 568, 360 × 800, 412 × 915 and 800 × 360 with safe-area insets; nothing clips at rest. | N |
| G19 | Accessibility per §11: names, focus order, visible focus, target sizes, live region. | N |
| G20 | Deployed response headers match §13.1; deep links (`/meals`, `/shopping`) load directly; the console is free of CSP violations. | N |

---

## 15. Decisions the user should know about

| # | Decision | Why | Cost to reverse |
|---|---|---|---|
| 1 | App name is **Tide**. | Matches the Tide Cell at the hub's centre and the daily rhythm; four letters fit under any home-screen icon. | One manifest field and four `document.title` strings. |
| 2 | Voice captures are **shown, then discarded**. | There is no data layer in V1; the `tide:capture` event is the hook for it. | None — the data layer subscribes later. |
| 3 | No typed capture in V1. | It would need a floating field and the keyboard, which is the popover feel the brief rules out. | Add a page-level field with the data layer. |
| 4 | Night Tide Cell lost its outer ring and wiggle. | They signalled "alert" in V3; as a night-long idle state they nag and clash with the listening halo. | Restore two CSS rules and one `<circle>`. |
| 5 | Light-mode centre differs by palette: navy for Persimmon, pollen yellow for Pollen & Void. | Yellow cannot mark selection on a light plate (it fails 3:1), so pollen moves to the heart and plum marks selection. | Swap two tokens. |
| 6 | Persimmon light's selection colour is deeper (`#BB4802`) than V3's `#E55D11`. | Allows a cream icon (true flip) and ≥ 4:1 against the cream pads. | Swap two tokens; the icon returns to near-black. |
| 7 | Theme defaults to `Auto` (follows the phone). | Native Android behaviour; both modes are now first-class. | Change one default. |
| 8 | The emblem's nested ring is now a pointy hex, not a circle. | Brings the emblem in line with "everything pointy-top". | One path constant. |

Verified in headless Chrome during V1 visual audit: SVG `filter: drop-shadow()` lengths resolve in SVG user space and already scale with the `viewBox`, so plain `7px` / `2.5px` blur radii are final (no `--u` multiplier). Pollen & Void dark listening uses the pre-authorised `hub-halo-strong` (0.8 → 0) pulse from §8.3.

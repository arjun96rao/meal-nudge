# Meal App — V2 Design Plan & 3-Way Studio Specification

> Synthesized from user Round 1 critique, 6 geometric reference images, and Grok 4.7's feedback analysis ([v2-plan-grok.md](v2-plan-grok.md)).

## 1. Core Direction (Anti-Template, Tactile, Spatial)
- **Zero footer bar. Zero "Meal Nudge" title. Zero top-left date.** Top-left stays completely clean.
- **Persistent chrome is just two things:**
  1. A minimal **top-right `⋮` overflow** (holding **Settings**, **Full Shopping List**, **Export**, and **`Field` / `Quiet`** canvas toggle).
  2. A **floating thumb-zone hub** positioned naturally for right-thumb reach (~28%–32% up from bottom edge, right-aligned ~16–20px inset), plus a bottom-right corner control (`corner-fan`) to test placement honesty.
- **Tactile objecthood:** Inspired by physical pocket memory toys and geometric hex emblems — manufactured housing, crisp gaps, keylines, offset shadows, and active states that highlight **the entire pad (shape + icon + label together)**.
- **Centralized voice / dynamic intent capture:** Tapping the center button of *any* hub always opens the same voice/intent capture sheet (log a meal, skip, or add a shopping item ad-hoc).
- **Spatial Hex Field on Home (`field` vs `quiet`):**
  - `field`: Pan/zoom 2D hex constellation where **hex size = prep effort** (`s` quick / `m` normal / `l` batch), **ring style = pantry stock** (solid = stocked, dashed = partial, bare = missing), and **dish names stay hidden until tapped/focused**. Lower-right keeps thumb clearance for the hub.
  - `quiet`: Single ambient focus hex on an open ground for zero-noise moments.

---

## 2. The 12 Floating Hub Variants (`data-hub`)

All 3 models (**Claude Opus 5.5**, **Gemini 4 Neon**, **Grok 4.7**) implement all 12 exact slugs so the studio can compare them side-by-side live:

| # | Slug | Outer Silhouette | Center Button | Pads | Sizing | Behavior / Placement |
|---|---|---|---|---|---|---|
| 1 | `y-hex` | Flat-top hexagon | Circle on Y-joint | 3 (`Home`, `Meals`, `Insights`) | Uniform 120° | Elevated right-thumb, persistent (default) |
| 2 | `pocket-diamond` | Rounded squircle | 45° rounded diamond | 4 boomerang corner pads (+`Shop`) | Uniform | Elevated right-thumb, persistent |
| 3 | `simon-arc` | Circle | Circle | 4 curved radial arcs (+`Shop`) | Uniform | Elevated right-thumb, persistent |
| 4 | `memory-l` | Rounded square | Square | 4 interlocking L-tiles (+`Shop`) | Uniform | Elevated right-thumb, persistent |
| 5 | `y-oct` | Regular octagon | Circle | 3 sectors (`Home`, `Meals`, `Insights`) | Uniform 120° | Elevated right-thumb, flat bottom edge |
| 6 | `quad-hex` | Pointy-top hexagon | Circle | 4 H+V quadrant sectors (+`Shop`) | Uniform | Elevated right-thumb, persistent |
| 7 | `pair-pocket` | Rounded squircle | 45° diamond | 4 boomerang pads (+`Shop`) | Paired: W-side large, E-side compact | Elevated right-thumb, thumb-weighted |
| 8 | `pair-quad` | Flat-top hexagon | Hex / Circle | 4 geometric lattice sectors (+`Shop`) | Paired: 2 primary large + 2 compact | Elevated right-thumb, structured asymmetry |
| 9 | `morph-spoke` | Spoked hex emblem | Solid dot → Circle | 4 radial wedges (+`Shop`) | Uniform | Elevated; **collapsible** emblem ↔ open spokes |
| 10 | `morph-nest` | Concentric nested hexes | Solid dot → Circle | 3 arc-hex rings (`Home`, `Meals`, `Insights`) | Uniform | Elevated; **collapsible** rings ↔ open sectors |
| 11 | `morph-weave` | Woven hex emblem | Floating orb in cradle | 4 sculpted lobes (+`Shop`) | Uniform | Elevated; **collapsible** weave ↔ floating cradle |
| 12 | `corner-fan` | None until opened | Compact circle | 3 radial fan arcs (`Home`, `Meals`, `Insights`) | Uniform | **Bottom-right corner control**; expands 200° up-left |

---

## 3. Shared Studio Contract (CSS Variables & DOM Hooks)

Each model writes a single JSON file:
- Opus 5.5 → `docs/design/v2-opus-shell.json` (prefix `op2`)
- Gemini 4 Neon → `docs/design/v2-neon-shell.json` (prefix `ne2`)
- Grok 4.7 → `docs/design/v2-grok-shell.json` (prefix `gk2`)

### Phone Dimensions & Live Attributes
- Virtual phone container: `width: 320px; height: 620px; position: relative; overflow: hidden;`
- Root attributes set dynamically by the studio:
  - `data-hub`: one of the 12 slugs above
  - `data-mix`: `"tonal"` | `"simon"` | `"literal"`
  - `data-canvas`: `"field"` | `"quiet"`
  - `data-time`: `"dawn"` | `"midday"` | `"dusk"` | `"night"`
  - `data-tab`: `"home"` | `"meals"` | `"insights"` | `"shop"`
  - `data-open`: `"true"` | `"false"` (controls collapsed vs expanded state on `morph-spoke`, `morph-nest`, `morph-weave`, `corner-fan`)

### Shared CSS Custom Properties (Zero Hardcoded Visible Colors!)
- Core surfaces: `--bg`, `--surface`, `--surface-2`, `--fg`, `--muted`, `--border`
- Primary accent: `--accent`, `--accent-fg`, `--accent-soft`
- Pad pigments (driven by `data-mix` = tonal / simon / literal):
  - `--pad-1`, `--pad-2`, `--pad-3`, `--pad-4`
  - `--pad-1-fg`, `--pad-2-fg`, `--pad-3-fg`, `--pad-4-fg`
- Ambient & depth: `--time-tint`, `--housing`, `--housing-border`, `--shadow`, `--hard-shadow`
- Typography: `--font-display`, `--font-body`

### Required DOM Hooks (Studio Wires All Events — Zero `<script>` in JSON HTML)
- `[data-tab="home"|"meals"|"insights"|"shop"]`: Interactive nav pads. Studio syncs `.is-active` across matching tabs.
- `.center-btn` containing `.center-icon-slot`: Center voice capture button. Studio injects the active animated time-of-day SVG into every `.center-icon-slot` and toggles `.voice-sheet.is-open` on click.
- `[data-hub-toggle]`: Trigger(s) to toggle `data-open` (`true`/`false`) on collapsible hubs (`morph-*`, `corner-fan`).
- `.overflow-btn` & `.overflow-menu`: Top-right `⋮` button and its popover (Settings, Shopping List, Export, Field/Quiet toggle).
- `.voice-sheet` & `.voice-close`: Centralized voice capture sheet.
- `.hex-stage` & `[data-dish]` hex nodes: Interactive spatial hex canvas (studio enables drag-to-pan, zoom detents, and tap-to-focus dish reveal).

---

## 4. Non-Generic Color Schemes (12 × Dark/Light × 3 Mix Modes)
- **Keepers:** `sunset-fig`, `soft-lavender`
- **Moody Velvet / Fig / Plum Kin (5):** `soot-fig`, `wine-ash`, `dusk-mauve`, `olive-fig`, `candle-plum`
- **Midnight Blue + Orange (1):** `persimmon-midnight`
- **Wildcards (4):** `bone-oxblood`, `verdigris-night`, `pollen-void`, `milk-ruby`
- Every palette supports **Dark** & **Light** AND **Tonal** / **Simon Palette Mix** / **Simon Literal**.

---

## 5. Typography (10 Varieties × 2 Google Fonts = 20 Fonts)
1. **Soft Round (control):** `Nunito`, `M PLUS Rounded 1c`
2. **Old-Style Book:** `Newsreader`, `EB Garamond`
3. **High-Contrast Editorial:** `Bodoni Moda`, `Cormorant Garamond`
4. **Tactile Slab:** `Zilla Slab`, `Bitter`
5. **Typewriter / Mono:** `Courier Prime`, `Spline Sans Mono`
6. **Ink Hand / Expressive:** `Shantell Sans`, `Pangolin`
7. **Narrow Poster:** `Barlow Condensed`, `Archivo Narrow`
8. **Antique / Press:** `IM Fell English`, `Spectral`
9. **Constructed Geometric:** `Unbounded`, `Chivo`
10. **Humanist / Legibility:** `Atkinson Hyperlegible`, `Lexend`

---

## 6. Animated Transitional Center Icon Themes (9 Themes × 4 States)
Each model crafts **3 cohesive, non-generic 4-state (`dawn`, `midday`, `dusk`, `night`) animated SVG icon themes** with subtle CSS keyframe motion:
- **Grok 4.7:** `fig-seed`, `wick`, `kiln-mark`
- **Gemini 4 Neon:** `orbit-notch`, `solar-lattice`, `tidal-pulse`
- **Claude Opus 5.5:** 3 original bespoke non-generic themes of Opus's own invention

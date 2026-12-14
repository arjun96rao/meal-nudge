# Meal App — V3 Design Plan & 2-Builder Shell Specification

> Baseline: [v2-design-plan.md](v2-design-plan.md). V3 narrows 12 hubs to 5, removes all screen noise, makes every pad icon-only, replaces close buttons with a spin gesture, and locks geometry, colour and motion to numbers that port 1:1 to Jetpack Compose.
>
> Builders (parallel, independent): **Grok 4.7** → `docs/design/v3-grok-shell.json` (prefix `gk3`) · **Composer 2.5** → `docs/design/v3-composer-shell.json` (prefix `cp3`).
> Every number in this document is normative. "MUST" items are hard gates (§13). Where a table and prose disagree, the table wins.

## 0. What V2 proved (keep / kill)

| Verdict | Evidence in V2 files | V3 rule |
|---|---|---|
| **Keep** | Opus `y-hex`: pads are true SVG paths offset ±2.5px from the seam line, 5px gap, inner arc r=25 concentric with the r=20 centre. | All seams are parallel offsets (§3.2). |
| **Keep** | Opus `morph-nest`: pointy hex, corner-to-corner cut, concentric grooves clipped to the pads; Grok's collapsed 3-ring hex emblem. | `morph-nest` grooves + emblem (§3.6, §4.4). |
| **Keep** | Opus `Tide Cell`: one hex cell, fluid level + wave/bubble/rock/glint, transform/opacity only. | `tide-cell` pack (§10.1). |
| **Keep** | Whole-pad active fill (shape + icon flip together). | §5. |
| **Kill** | Opus `op2-drop` (`translate(2.5 3.5)`) and `op2-lip` (`translate(0 1.7)`): hard offset shadow and bottom lip. | Emboss is uniform, zero offset (§5.2). |
| **Kill** | Grok pads built from `clip-path: path()` on `<div>`s, 10px seams, 38px keep-out, hard `3px 3px 0` shadows. | SVG `<path>` only, 5px seams (§3, §12). |
| **Kill** | Grok faces rotated ±60° / ±45° (icon + label tilted); `quad-hex` icons at 45°. | Icons upright at computed anchors (§3.4). |
| **Kill** | Text labels in pads; abstract glyphs (hex-dot, rings, three dots) that need the label. | Icon-only pads, literal referents (§9). |
| **Kill** | Hex field canvas, `×` / nub toggles, 12 hubs, 12 schemes, 20 fonts. | §1, §4, §6, §7. |

---

## 1. Screen & chrome (zero noise)

Phone root: `<div class="${prefix}-phone" …>` — `width:320px; height:620px; position:relative; overflow:hidden; background:var(--bg); color:var(--fg); font-family:var(--font-body)`.

**Forbidden on screen:** hex background / any decorative canvas, date, greeting, "Meal Nudge" wordmark, footer or bottom bar, content cards, text inside pads, any `×` glyph.

| Element | Hook | Geometry (px, phone coords) | Style |
|---|---|---|---|
| Background | root `data-bg` | full canvas | `plain`: `var(--bg)`. `gradient`: `linear-gradient(165deg, var(--bg) 0%, var(--bg) 35%, var(--bg-wash) 100%)`. Nothing else. |
| Status bar | `.status-bar` | `top:0; height:30px` | `9:41` at `left:18px`, `--font-body` 600 12px. Punch-hole: circle Ø11 centred at (160, 15), fill `var(--punch)`. Right cluster at `right:16px`: signal, wifi, battery — inline SVG, 13px tall, `currentColor`, gap 5px. |
| Page title | `.page-title` | `left:20px; top:40px; height:44px`, vertically centred | `--font-display`, `--title-size`, `--title-weight`, `--title-tracking`. Four `<span data-page="home|meals|insights|shop">` reading `Home`, `Meals`, `Insights`, `Shopping`; only the one matching root `data-tab` is displayed. |
| Overflow | `.overflow-btn` | 48×48 hit box at `right:4px; top:38px` | `⋮` = three dots r=1.75, 6px pitch, `currentColor`. No background at rest; pressed = `var(--state-layer)` circle Ø40. `aria-label="More options"`. |
| Overflow menu | `.overflow-menu` (+`.is-open`) | `right:12px; top:86px; width:212px`, radius 16 | `var(--surface)`, 1px `var(--border)`, shadow as §5.1 level 2. Four 44px rows, `--font-body` 500 14px, in this order: `[data-action="settings"]` Settings · `[data-action="shopping"]` Shopping & Inventory · `[data-action="toggle-bg"]` Background: `Plain`/`Gradient` (two spans switched by root `data-bg`) · `[data-action="export"]` Export. Closed: `opacity:0; transform:translateY(-6px) scale(.97); visibility:hidden`. |
| Voice sheet | `.voice-sheet` (+`.is-open`), `.voice-scrim`, `.voice-close` | sheet `left:8px; right:8px; bottom:8px; height:236px`, radius 28 | `var(--surface)`, 1px `var(--border)`. Contents top→bottom, centred: handle 32×4 `var(--border)`; orb Ø72 `var(--accent-soft)` holding a 44px `.center-icon-slot` coloured `var(--fg)`; `Listening…` (`--font-display`, 20px); hint `Say a meal, “skip”, or something to buy` (`--font-body` 13px, `var(--muted)`); text button `Done` (`.voice-close`, min-height 44px, `var(--fg)` 600 — not `--accent`, which is not text-safe in every mode). Scrim `.voice-scrim.voice-close` covers the phone with `var(--scrim)`. Closed: sheet `transform:translateY(calc(100% + 16px))`, scrim `opacity:0`, both `visibility:hidden`. |

Z-order: page head 2 · hub 10 · overflow menu 20 · scrim 30 · voice sheet 31. Tapping any `.center-btn` opens the voice sheet (studio toggles `.is-open`).

---

## 2. Root contract (set by the studio, consumed by builder CSS)

| Attribute on `.${prefix}-phone` | Values | Drives |
|---|---|---|
| `data-hub` | `y-hex` · `hex-core` · `morph-nest` · `hex-fan` · `quad-hex` | which `.hub-shell` is displayed |
| `data-orient` | `flat` · `pointy` | ignored by `hex-fan` |
| `data-center` | `circle` · `hex` | ignored by `hex-core` (always hex) |
| `data-open` | `true` · `false` | full hub vs emblem (§4) |
| `data-surface` | `material` · `emboss` | §5 |
| `data-mix` | `tonal` · `analogous` | studio swaps `--pad-*` values (§6.3); builders write **no** `data-mix` selectors |
| `data-bg` | `plain` · `gradient` | §1 |
| `data-tab` | `home` · `meals` · `insights` · `shop` | page title; studio also syncs `.is-active` on every pad `[data-tab]` |
| `data-state` | `s1` · `s2` · `s3` · `s4` | centre icon state; studio mirrors it onto every `.center-icon-slot` |

`data-scheme`, `data-mode`, `data-font` are studio-internal: the studio resolves them to the CSS custom properties in §6–§7 and sets those on the root. Builders reference tokens only.

---

## 3. Hub geometry

### 3.1 Coordinate system & constants

SVG user units = canvas px. Origin **O** = hub pivot. x right, y **down**. Angle θ is clockwise on screen from +x: `u(θ) = (cos θ, sin θ)`, so 270° = up, 0° = right, 90° = down, 180° = left.

| Symbol | Value | Meaning |
|---|---|---|
| `R` | 76 | housing circumradius (centred hubs) |
| `a = R·√3/2` | 65.82 | housing apothem |
| `m` | 6 | housing lip (housing edge → pad outer edge) |
| `a_p = a − m` | 59.82 | pad-outer apothem |
| `R_p = a_p·2/√3` | 69.07 | pad-outer circumradius |
| `g` | **5.0** | seam gap, pad↔pad **and** pad↔centre (measured tolerance 4.5–5.0) |
| `r_c` | 24 | circle centre radius (Ø48) |
| `a_c` | 23 (`R_c` 26.56) | hex centre apothem (46 across flats); `hex-core`: `a_c` 26 (`R_c` 30.02) |
| keep-out | circle `r_k = r_c + g = 29` · hex `a_k = a_c + g = 28` (`R_k` 32.33) · `hex-core` `a_k = 31` (`R_k` 35.80) | pad inner boundary = centre shape offset outward by `g` |
| `ρ_h / ρ_p / ρ_s / ρ_i / ρ_c` | 10 / 4 / 2 / 1.5 / 4 | corner radii: housing · pad at housing vertex · pad where seam meets outer edge · pad where seam meets keep-out · centre hex |

Flat-top hex: vertices at 0°+60°k, edge normals at 30°+60°k. Pointy-top: vertices at 30°+60°k, edge normals at 0°+60°k. A hex centre always has the **same orientation as its housing** (edges parallel).

**Concentric-offset rule (MUST):** both sides of every gap are parallel offset curves. A convex corner of radius ρ facing a gap of width w is answered by radius ρ + w on the far side: housing `ρ_h` 10 ↔ pad `ρ_p` 4 (w = 6); centre hex `ρ_c` 4 ↔ pad concave corner 9 (w = 5); circle centre r 24 ↔ pad arc r 29.

### 3.2 Pad construction (one algorithm for every hub)

```
Pad_k = Outer_k  ∩  Wedge_k  −  KeepOut
Wedge_k (N pads, axis α_k, half-angle h = 180°/N):
          { p :  p·u(α_k + 90° − h) ≥ g/2   and   p·u(α_k − 90° + h) ≥ g/2 }      // two half-planes, each g/2 off the seam ray
Outer_k = pad-outer hex (apothem a_p, housing orientation)                        // hex-fan: see §3.7
KeepOut = circle radius r_k, or hex apothem a_k (housing orientation), centred on O
```

Then round corners with the §3.1 radii. Emit each pad as **one closed absolute path** (`M L A Q C Z` only, ≤ 2 decimals). Seam rays sit at `α_k ± h`. Pads never overlap the housing lip, a seam, or the keep-out.

**Pad order (MUST):** k = 0 `home` (`--pad-1`), 1 `meals` (`--pad-2`), 2 `insights` (`--pad-3`), 3 `shop` (`--pad-4`). 3-pad hubs: `α_k = α_0 + 120°·k`. Pads k ≥ 1 are pad 0 rotated about O.

### 3.3 Hub matrix

| Slug | Pads | Cut | `flat`: α₀ | `pointy`: α₀ | Centre | Icon px | Placement |
|---|---|---|---|---|---|---|---|
| `y-hex` | 3 | **edge-cut** — seams ⟂ housing edges, T-junctions; pentagon pads | 270° (upright Y) | 240° (= flat geometry rotated −30° about O) | `circle` \| `hex` | 22 | elevated |
| `hex-core` | 3 | **vertex-cut** — seams run corner-to-corner through both hexes (mitre); chevron pads | 240° (= pointy geometry rotated −30°) | 270° (upright Y) | hex only, `a_c` 26 | 22 | elevated |
| `morph-nest` | 3 | Y stays upright; `flat` → edge-cut, `pointy` → vertex-cut | 270° | 270° | `circle` \| `hex` | 20 | elevated |
| `hex-fan` | 3 | honeycomb lattice, 4 flat-top cells | lattice axes 270° / 210° / 150° | — | `circle` \| `hex` | 24 | bottom-right corner |
| `quad-hex` | 4 | "+" cut, seams at 0° / 90° / 180° / 270° | α_k = 225° + 90°·k | same | `circle` \| `hex` | 22 | elevated |

Resulting pad axes (screen directions): `y-hex` flat & `morph-nest` & `hex-core` pointy → home up, meals lower-right, insights lower-left. `y-hex` pointy & `hex-core` flat → home upper-left, meals right, insights lower-left. `quad-hex` → home NW, meals NE, insights SE, shop SW.

**Elevated placement.** `.hub-rotator` is a 160×160 box, `viewBox="-80 -80 160 160"`, at `left:calc(var(--pivot-x) - 80px); top:calc(var(--pivot-y) - 80px)`; `--pivot-y: 446px` (71.9% down = 28.1% up from the bottom). `--pivot-x: 228px` (`flat`) or `238px` (`pointy`), which puts the housing's right edge 16.0 / 16.2px from the screen edge.

### 3.4 Icon anchors (optical centre) — formulas

Icons are upright, never rotated to follow a pad, and centred on anchor **A** = the point of the pad's symmetry axis with maximum clearance to every boundary (on-axis Chebyshev centre). It gives equal clearance to the outer edge(s) and the centre gap. The area centroid is rejected for 3-pad hubs: seam-side "wings" drag it 4–7px toward the centre.

| Pad family | Anchor distance `d` from O along α_k | Clearance at A |
|---|---|---|
| Edge-cut, circle centre | `d = (a_p + r_k) / 2` | `(a_p − r_k) / 2` |
| Edge-cut, hex centre (edge faces pad) | `d = (a_p + a_k) / 2` | `(a_p − a_k) / 2` |
| Vertex-cut, circle centre | `d = (a_p + r_k) / (1 + √3/2)` | `d − r_k` |
| Vertex-cut, hex centre (vertex faces pad) | `d = (a_p + R_k) / (1 + √3/2)` | `d − R_k` |
| `morph-nest` | same four formulas with `a_p → a_f = a_p − 6 = 53.82` (icon stays inside the groove, §3.6) | — |
| Lattice cell (`hex-fan`) | A = cell centre | 26.0 |
| "+" quadrant (`quad-hex`) | no symmetry axis → A = area centroid of the pad, snapped to the diagonal: `A = (±31.1, ±31.1)` | 28.6 to both seams and the far straight edge, 14.5–15.0 to the centre gap |

**Locked anchors** (O-relative px; set as `--ax` / `--ay` on each `.nav-icon-slot`):

| Hub · orient · centre | `d` | home | meals | insights | shop | Clearance | Icon |
|---|---|---|---|---|---|---|---|
| `y-hex` · flat · circle | 44.41 | (0, −44.41) | (38.46, 22.21) | (−38.46, 22.21) | — | 15.41 | 22 |
| `y-hex` · flat · hex | 43.91 | (0, −43.91) | (38.03, 21.96) | (−38.03, 21.96) | — | 15.91 | 22 |
| `y-hex` · pointy · circle | 44.41 | (−22.21, −38.46) | (44.41, 0) | (−22.21, 38.46) | — | 15.41 | 22 |
| `y-hex` · pointy · hex | 43.91 | (−21.96, −38.03) | (43.91, 0) | (−21.96, 38.03) | — | 15.91 | 22 |
| `hex-core` · pointy | 51.24 | (0, −51.24) | (44.38, 25.62) | (−44.38, 25.62) | — | 15.44 | 22 |
| `hex-core` · flat | 51.24 | (−25.62, −44.38) | (51.24, 0) | (−25.62, 44.38) | — | 15.44 | 22 |
| `morph-nest` · flat · circle | 41.41 | (0, −41.41) | (35.86, 20.71) | (−35.86, 20.71) | — | 12.41 | 20 |
| `morph-nest` · flat · hex | 40.91 | (0, −40.91) | (35.43, 20.46) | (−35.43, 20.46) | — | 12.91 | 20 |
| `morph-nest` · pointy · circle | 44.38 | (0, −44.38) | (38.43, 22.19) | (−38.43, 22.19) | — | 15.38 | 20 |
| `morph-nest` · pointy · hex | 46.17 | (0, −46.17) | (39.98, 23.09) | (−39.98, 23.09) | — | 13.84 | 20 |
| `quad-hex` · all four combos | 43.98 | (−31.1, −31.1) | (31.1, −31.1) | (31.1, 31.1) | (−31.1, 31.1) | 14.5–15.0 | 22 |
| `hex-fan` · both centres | 57.00 | (0, −57.00) | (−49.36, −28.50) | (−49.36, 28.50) | — | 26.0 | 24 |

Rule: clearance ≥ icon/2 + 2px in every row (holds). Icon packs are drawn optically centred on (12, 12) (§9), so builders apply **no** per-icon nudges.

### 3.5 Pad 0 sharp vertices (before corner rounding, clockwise on screen)

| Configuration | Outer vertices | Inner boundary |
|---|---|---|
| Edge-cut, α₀ = 270° (`y-hex` flat, `morph-nest` flat) | (−50.55, −32.08) → (−34.54, −59.82) → (34.54, −59.82) → (50.55, −32.08) | circle: (23.77, −16.61) → arc r 29, sweep-flag 0 → (−23.77, −16.61) · hex: (23.00, −16.17) → (16.17, −28.00) → (−16.17, −28.00) → (−23.00, −16.17) |
| Vertex-cut, α₀ = 270° (`hex-core` pointy, `morph-nest` pointy) | (−57.32, −35.98) → (0, −69.07) → (57.32, −35.98) | circle: (23.77, −16.61) → arc r 29 → (−23.77, −16.61) · hex `a_k` 28: (25.50, −17.61) → (0, −32.33) → (−25.50, −17.61) · `hex-core` `a_k` 31: (28.50, −19.34) → (0, −35.80) → (−28.50, −19.34) |
| `y-hex` pointy | edge-cut list rotated −30°: (−59.82, −2.50) → (−59.82, −34.54) → (0, −69.07) → (27.74, −53.06) | circle: (12.28, −26.27) → arc r 29 → (−28.89, −2.50) · hex: (11.83, −25.50) → (0, −32.33) → (−28.00, −16.17) → (−28.00, −2.50) |
| `hex-core` flat | vertex-cut list rotated −30°: (−67.63, −2.50) → (−34.54, −59.82) → (31.65, −59.82) | (15.01, −31.00) → (−17.90, −31.00) → (−34.35, −2.50) |
| `quad-hex` flat, NE pad | (2.50, −59.82) → (34.54, −59.82) → (67.63, −2.50) | circle: (28.89, −2.50) → arc r 29 → (2.50, −28.89) · hex: (30.89, −2.50) → (16.17, −28.00) → (2.50, −28.00) |
| `quad-hex` pointy, NE pad | (59.82, −2.50) → (59.82, −34.54) → (2.50, −67.63) | circle: (2.50, −28.89) → arc r 29 → (28.89, −2.50) · hex: (2.50, −30.89) → (28.00, −16.17) → (28.00, −2.50) |

`quad-hex` NW / SE / SW pads are the NE pad mirrored in x, y, and both. Housing (centred hubs): regular hex R 76 — flat vertices (±76, 0), (±38, ±65.82); pointy = same rotated 30° — corners rounded ρ 10.

### 3.6 Per-hub signatures

- **`y-hex`** — plain faces, widest pads (3,099px² with circle centre). The baseline.
- **`hex-core`** (flagship) — hex-in-hex. Core is larger (52 across flats vs 46) so the three pads form a uniform 28.8px chevron frame; every seam bisects a corner of the core **and** a corner of the housing (true mitre). The pad's inner bend follows the core corner at radius 9. The core face carries one concentric inset keyline: hex at apothem `a_c − 4 = 22`, 1px, `var(--center-fg)` at opacity .28.
- **`morph-nest`** — concentric rings read outside-in: housing edge (65.82) · pad edge (59.82) · **nest groove** (hex contour at apothem `a_p − 4 = 55.82`, stroke 1.25px `var(--housing)`, mitre joins, clipped to each pad face so it stops at the seams) · keep-out · centre edge · **centre inlay** (circle r 20 or hex apothem 19, stroke 1.25px, `var(--center-fg)` at opacity .28). Nothing else is drawn between the groove and the centre. Centre icon renders at 26px here (28px elsewhere).
- **`quad-hex`** — four mirror-congruent pads. The 0°/180° seam meets a flat centre hex at its vertices and the 90°/270° seam meets it at edge midpoints (swapped for pointy); both are produced by the same offset rule.
- **`hex-fan`** — §3.7.

### 3.7 `hex-fan` (hex-lattice corner fan)

Four flat-top lattice cells, apothem `a_f = 26` (`R_f` 30.02, 60.0 × 52.0px), pitch `d = 2·a_f + g = 57`. O = centre cell **C** (the centre button). Pads are C's three neighbours on the up-left side; fan axis = 210°.

| Cell | Centre | Sharp vertices (flat-top, from the 0° vertex, clockwise) |
|---|---|---|
| C (centre) | (0, 0) | (30.02, 0) (15.01, 26.00) (−15.01, 26.00) (−30.02, 0) (−15.01, −26.00) (15.01, −26.00) |
| `home` (270°) | (0, −57.00) | (30.02, −57.00) (15.01, −31.00) (−15.01, −31.00) (−30.02, −57.00) (−15.01, −83.00) (15.01, −83.00) |
| `meals` (210°) | (−49.36, −28.50) | (−19.34, −28.50) (−34.35, −2.50) (−64.37, −2.50) (−79.39, −28.50) (−64.37, −54.50) (−34.35, −54.50) |
| `insights` (150°) | (−49.36, 28.50) | (−19.34, 28.50) (−34.35, 54.50) (−64.37, 54.50) (−79.39, 28.50) (−64.37, 2.50) (−34.35, 2.50) |

- Cell corners ρ 4. Every pad↔pad and pad↔centre gap is exactly 5px by lattice construction.
- `data-center="hex"`: centre face = cell C. `data-center="circle"`: centre face = circle r 26 (inscribed in cell C); each pad then grows a **foot** so the gap to the circle stays 5px: replace the pad's C-facing edge with the two cell vertices dropped along their seam-parallel lines to an arc of radius 31 about O. For `home`: … (15.01, −31.00) → (13.28, −28.01) → arc r 31 → (−13.28, −28.01) → (−15.01, −31.00) …; rotate −60° / −120° about O for `meals` / `insights`. (§3.2 with `Outer_k` = the cell's three far edges, h = 30°, `r_k` = 31.)
- **Housing** = union of the four cells each grown to apothem `a_f + m = 32`. Sharp outline, clockwise: (36.95, 0) (18.48, 32.00) (−14.44, 32.00) (−30.88, 60.50) (−67.84, 60.50) (−86.31, 28.50) (−69.87, 0) (−86.31, −28.50) (−67.84, −60.50) (−34.92, −60.50) (−18.48, −89.00) (18.48, −89.00) (36.95, −57.00) (20.51, −28.50). Convex corners ρ 10, the four concave notches ρ 3.
- **Placement (MUST):** `.hub-rotator` is 126×152, `viewBox="-88 -90 126 152"`, `right:12px; bottom:18px`; `transform-origin: 88px 90px`. Pivot lands at phone (270, 540). Resting bounds: x 183.7–307, y 451–600.5 — nothing clips. Transient clipping while the user is mid-spin is permitted.

### 3.8 Touch targets

Effective target `E = √(pad face area)`; MUST be ≥ 44px, and the pad MUST contain an inscribed circle ≥ Ø30.

| Target | Area px² | `E` px | Largest inscribed Ø | dp @360 (×1.125) | dp @412 (×1.2875) |
|---|---|---|---|---|---|
| `y-hex` / `morph-nest` pad | 3,043–3,099 | 55.2–55.7 | 34.0–37.2 | 62 | 71 |
| `hex-core` pad | 2,856 | 53.4 | 30.8 | 60 | 69 |
| `quad-hex` pad | 2,249–2,263 | 47.4–47.6 | 34.0–37.2 | 53 | 61 |
| `hex-fan` pad | 2,342–2,373 | 48.4–48.7 | 52.0 | 54 | 62 |
| Centre: circle Ø48 · hex 46 flats · `hex-core` / `hex-fan` 52 | — | 46–52 | — | 52–58 | 59–67 |
| Emblem | 58×58 | 58 | — | 65 | 75 |
| Overflow button | 48×48 | 48 | — | 54 | 62 |

Pads are hit-tested on the path fill (`pointer-events: fill` on `.pad-face`), never on a bounding box.

---

## 4. Minimise / maximise by spin (zero `×`)

**Forbidden:** any `×`, chevron, nub, or `[data-hub-toggle]` control on or near the hub. The only way to collapse is the spin (or its accessibility action); the only way to expand is the emblem.

### 4.1 DOM (per hub; 5 shells in the HTML, one displayed)

```html
<div class="hub-shell" data-variant="y-hex">                <!-- position:absolute; inset:0; pointer-events:none -->
  <div class="hub-rotator" role="group" aria-label="Navigation hub">   <!-- pointer-events:auto; will-change:transform -->
    <svg class="hub-svg" viewBox="-80 -80 160 160" aria-hidden="false">
      <g class="hub-geo" data-o="flat" data-c="circle">       <!-- one per orient×centre combo: 4/2/4/2/4 = 16 total -->
        <path class="hub-housing" d="…"/>
        <path class="hub-rim" d="…"/>         <!-- emboss inside highlight on the housing; hidden in material -->
        <path class="hub-arm" d="…"/>         <!-- armed ring, opacity 0 → 1 (§4.3) -->
        <g class="pad-layer">
          <g class="pad" data-tab="home" role="button" tabindex="0" aria-label="Home">
            <path class="pad-face" d="…"/>      <!-- fill var(--pad-1) -->
            <path class="pad-accent" d="…"/>    <!-- fill var(--accent); opacity 0 → 1 when .is-active -->
            <path class="pad-state" d="…"/>     <!-- fill var(--state-layer); opacity 0 → 1 while pressed -->
            <path class="pad-rim" d="…"/>       <!-- material: 1px hairline · emboss: clipped inside highlight -->
            <path class="pad-focus" d="…"/>     <!-- stroke 2px var(--fg), opacity 0 → 1 on :focus-visible -->
          </g>
          … meals, insights (, shop)
          <path class="center-face" d="…"/>     <!-- fill var(--center) -->
          <path class="center-rim" d="…"/>      <!-- same role as .pad-rim -->
        </g>
      </g>
      …
    </svg>
    <div class="hub-icons" aria-hidden="true">               <!-- pointer-events:none -->
      <span class="nav-icon-slot" data-icon="home"></span>   <!-- one per pad, NOT per combo -->
      <span class="nav-icon-slot" data-icon="meals"></span>
      <span class="nav-icon-slot" data-icon="insights"></span>
    </div>
    <button type="button" class="center-btn" aria-label="Voice capture"><span class="center-icon-slot"></span></button>
  </div>
  <button type="button" class="hub-emblem" data-hub-expand aria-label="Open navigation hub">…svg…</button>
</div>
```

- `.hub-shell { display:none }`; `.${p}-phone[data-hub="X"] .hub-shell[data-variant="X"] { display:block }`. `.hub-geo` groups are shown by matching root `data-orient` / `data-center` to `data-o` / `data-c` (`hex-core` has `data-o` only, `hex-fan` has `data-c` only).
- `.center-btn` is a transparent HTML hit target (Ø48, or Ø52 on `hex-core` / `hex-fan`), `border-radius:50%`, centred on the pivot; the visible centre is `.center-face` in the SVG.
- `.nav-icon-slot { position:absolute; left:calc(var(--pivot-lx) + var(--ax)); top:calc(var(--pivot-ly) + var(--ay)); width:var(--icon); height:var(--icon); color:var(--pad-N-fg) }` where (`--pivot-lx`, `--pivot-ly`) is the pivot inside the rotator box: (80px, 80px), or (88px, 90px) for `hex-fan`. `--ax` / `--ay` come from §3.4 per root attribute combination. Active pad's slot: `color:var(--accent-fg)`.
- No `.pad-label`, no `<text>` inside any `.hub-shell`.

### 4.2 Transforms (MUST be exactly these function lists so the studio can drive both builders)

```css
.P .hub-rotator{
  transform-origin: var(--pivot-lx) var(--pivot-ly);
  transform: translate(0px,0px) rotate(var(--spin-deg,0deg)) scale(calc(1 - .12*var(--spin-progress,0)));
  transition: transform 320ms cubic-bezier(.2,.9,.25,1.1), opacity 140ms linear, visibility 0s;   /* spring-back and expand */
}
.P .hub-shell.is-spinning .hub-rotator{ transition:none }
.P[data-open="false"] .hub-rotator{
  transform: translate(var(--dock-dx),var(--dock-dy)) rotate(calc(var(--spin-sign,1)*120deg)) scale(.34);
  opacity:0; visibility:hidden; pointer-events:none;
  transition: transform 360ms cubic-bezier(.3,0,.1,1), opacity 140ms linear 200ms, visibility 0s linear 360ms;
}
.P .nav-icon-slot,.P .center-icon-slot{            /* icons stay upright while the hub turns */
  transform: translate(-50%,-50%) rotate(calc(-1*var(--spin-deg,0deg)));
}
.P .hub-emblem{
  position:absolute; right:14px; bottom:18px; width:58px; height:58px;   /* centre = phone (277, 573) */
  transform: rotate(calc(var(--spin-sign,1)*-60deg)) scale(.6); opacity:0; visibility:hidden; pointer-events:none;
  transition: transform 280ms cubic-bezier(.2,0,0,1), opacity 160ms linear, visibility 0s linear 280ms;
}
.P[data-open="false"] .hub-emblem{
  transform: rotate(var(--spin-deg,0deg)) scale(1); opacity:1; visibility:visible; pointer-events:auto;
  transition: transform 300ms cubic-bezier(.2,.9,.25,1.2) 160ms, opacity 160ms linear 160ms, visibility 0s;
}
```

(`.P` = `.${prefix}-phone`.) The open-state transition serves both the < 42° spring-back and the expand from the emblem.

| Hub | Pivot (phone px) | `--dock-dx` | `--dock-dy` |
|---|---|---|---|
| Centred hubs, `flat` | (228, 446) | 49px | 127px |
| Centred hubs, `pointy` | (238, 446) | 39px | 127px |
| `hex-fan` | (270, 540) | 7px | 33px |

`scale(.34)` makes the 152px hub land at ≈52px, inside the 58px emblem, so the collapse reads as one object shrinking into the token.

### 4.3 Studio gesture controller (shared; zero `<script>` in the JSON)

The studio owns all behaviour. Builders only honour these hooks.

| Step | Studio does |
|---|---|
| Pivot | centre of the active `.center-btn`'s `getBoundingClientRect()`. Builders MUST keep `transform-origin` on that point. |
| Arm | `pointerdown` inside `.hub-rotator`, ≥ 20px from the pivot (centre dead-zone). |
| Start | pointer travel ≥ 8px → add `.is-spinning` to `.hub-shell`, capture the pointer, suppress the pad/centre click. |
| Track | `θ = atan2(y − Py, x − Px)`; `Δ += wrap(θ_now − θ_prev)` into (−180°, 180°]; clamp Δ to ±140°. Set on `.hub-shell`: `--spin-deg: Δdeg`, `--spin-progress: min(1, abs(Δ)/42)`. Toggle `.is-armed` while `abs(Δ) ≥ 42`. |
| Release | `abs(Δ) ≥ 42°` → set `--spin-sign: 1` (clockwise) or `-1`, set root `data-open="false"`, remove `--spin-deg`, `--spin-progress`, `.is-spinning`, `.is-armed`. Otherwise remove them only (hub springs back in 320ms). |
| Expand | click on `.hub-emblem[data-hub-expand]`, or a ≥ 42° spin on the emblem (same tracking, pivot = emblem centre, no dead-zone) → root `data-open="true"`. |
| Accessible spin | `Escape` with focus inside `.hub-rotator`, and the studio's "Spin" control → same collapse with `--spin-sign: 1`. `Enter` / `Space` on the emblem expands (native button). |

Builders MUST give visible `.is-armed` feedback using opacity only: a housing-shaped ring path `.hub-arm` (stroke 2px `var(--accent)`, fill none) at `opacity:0` → `1`.

### 4.4 Emblem

Inline SVG `viewBox="-29 -29 58 58"`, three layers, no text:

| Layer | Geometry | Fill |
|---|---|---|
| `.emblem-body` | hex R 29, ρ 6; flat-top, or pointy when root `data-orient="pointy"` (always flat for `hex-fan`) | `var(--housing)` + the active surface treatment (§5) |
| `.emblem-face` | concentric hex R 21, ρ 3, cut by the hub's own seam pattern: 1.5px lines in `var(--housing)` from r 9 to the face edge at the hub's seam angles (3 for 3-pad hubs, 4 for `quad-hex`, 2 at 180° and 240° for `hex-fan`) | `var(--pad-1)` |
| `.emblem-core` | circle r 6 or hex R 7 per `data-center` (`hex-core`: hex) | `var(--accent)` |

`morph-nest` adds one 1px ring at R 25 in `var(--hairline)` (nested-ring echo).

---

## 5. Surfaces (`data-surface`)

Shared: housing fill `var(--housing)`; pad fill `var(--pad-N)`; centre fill `var(--center)`, icon `var(--center-fg)`; seam = the 5px gap showing the housing. **Active pad (both surfaces):** `.pad-accent` to `opacity:1` over 160ms and the slot's colour flips to `var(--accent-fg)` instantly — whole pad + icon, never an outline or dot indicator. No transition on any colour property (§12).

### 5.1 `material` — tonal layers, hairline, diffuse elevation

| Part | Spec |
|---|---|
| Housing | stroke 1.25px `var(--housing-border)`. `filter: drop-shadow(0 1px 2px var(--shadow-ambient)) drop-shadow(0 8px 16px var(--shadow-key))`. |
| Pads | `.pad-rim` = 1px stroke `var(--hairline)` on the pad edge. No pad shadow. |
| Centre | 1px stroke `var(--hairline)`; `filter: drop-shadow(0 2px 5px var(--shadow-key))` on `.center-face` (level 2). |
| Pressed | `.pad-state` `opacity:1` in 90ms (10% `--fg` state layer). No movement. |
| Shadow rule | dx = 0 always; blur ≥ 2 × dy; never a second copy of a shape. |

### 5.2 `emboss` — even, uniform, soft

Exactly two components on housing, pads, centre and emblem body — nothing else:

| Component | Spec |
|---|---|
| Ambient halo | `drop-shadow(0 0 Bpx var(--emboss-lo))`, **offset (0, 0)**. B = 7 on `.hub-housing`, 2.5 on `.pad-layer` (one filter for the whole group; each pad and the centre get an even halo inside the 5px seams). |
| Perimeter rim | `.pad-rim` (with `.hub-rim` on the housing and `.center-rim` on the centre) = the shape's own path, stroke 2px `var(--emboss-hi)`, clipped by an SVG `<clipPath>` of the same shape → a 1px inside highlight, **identical on every side**. |
| Pressed | pad group `transform: scale(.965)` about its icon anchor (`transform-box:view-box; transform-origin:<A>`), 100ms. |
| No strokes | housing, pads and centre carry no border in emboss. |

**Forbidden in emboss (hard gate):** any shadow or `box-shadow` with dx ≠ 0 or dy ≠ 0; `inset` shadows with an offset; translated duplicate shapes (V2 `drop` / `lip`); a stroke or gradient that is heavier on one side; `linear-gradient` on a face. Test: rotate the hub 180° — the housing and pad treatment must be pixel-indistinguishable.

---

## 6. Colour — 4 schemes, 7 modes, 2 pad mixes

All values are opaque sRGB (analogous "translucency" is pre-composited so Compose needs no blending), generated in OKLCH and verified with the WCAG 2.x contrast formula. The studio sets every token on the phone root; builder CSS/HTML contains **no colour literal**.

### 6.1 Core tokens

| Token | persimmon-midnight · dark | persimmon-midnight · light | pollen-void · dark | pollen-void · light | candle-plum · dark | candle-plum · light | verdigris-night · dark |
|---|---|---|---|---|---|---|---|
| `--bg` | `#0B1222` | `#F3F6FB` | `#130A17` | `#F9F7EC` | `#1B0A14` | `#FBF4E6` | `#04121B` |
| `--bg-wash` | `#141A33` | `#FEE8DA` | `#221026` | `#F5EDCC` | `#2C0F1D` | `#FEE4E6` | `#011F22` |
| `--surface` | `#161E2F` | `#FCFCFE` | `#1F1523` | `#FEFDF7` | `#27151F` | `#FFFBF4` | `#0E1E27` |
| `--surface-2` | `#1E273B` | `#EBEFF7` | `#291E2E` | `#F3F1E2` | `#331D2A` | `#F5EEDE` | `#162832` |
| `--fg` | `#F3EEE6` | `#131E37` | `#F2EFE0` | `#24172A` | `#F6EDE0` | `#351428` | `#E5F2ED` |
| `--muted` | `#A1ABBE` | `#556178` | `#AFA2B5` | `#65586B` | `#BCA2B0` | `#745666` | `#97B0B8` |
| `--border` | `#2B354A` | `#CED4E2` | `#372B3D` | `#D7D1BB` | `#422B37` | `#DACEBA` | `#243540` |
| `--accent` | `#FB803C` | `#E55D11` | `#F4D340` | `#50305E` | `#F4C26A` | `#7B2F5F` | `#68CDB7` |
| `--accent-fg` | `#241006` | `#1D0902` | `#201A03` | `#F7D644` | `#28131F` | `#FBF4E6` | `#011A1C` |
| `--accent-soft` | `rgba(251,128,60,.18)` | `rgba(229,93,17,.16)` | `rgba(244,211,64,.18)` | `rgba(80,48,94,.16)` | `rgba(244,194,106,.18)` | `rgba(123,47,95,.16)` | `rgba(104,205,183,.18)` |
| `--housing` | `#202A3E` | `#F0F4FA` | `#2E2234` | `#F6F4E9` | `#37212D` | `#F8F3E9` | `#1A2B36` |
| `--housing-border` | `#344058` | `#C9D1E2` | `#45374C` | `#D7D1BB` | `#513444` | `#DDCFBC` | `#2C424E` |
| `--hairline` | `#49556F` | `#AEB8CB` | `#58495F` | `#BEB89F` | `#674759` | `#C6B4A0` | `#405663` |
| `--center` | `#ECE3D6` | `#17233C` | `#EFE8CE` | `#221527` | `#F3E7CE` | `#3A192D` | `#D8EEE5` |
| `--center-fg` | `#0D1528` | `#F9F4EE` | `#1B121F` | `#F8F6E7` | `#210F1A` | `#FBF4E6` | `#071822` |
| `--state-layer` | `rgba(243,238,230,.10)` | `rgba(19,30,55,.10)` | `rgba(242,239,224,.10)` | `rgba(36,23,42,.10)` | `rgba(246,237,224,.10)` | `rgba(53,20,40,.10)` | `rgba(229,242,237,.10)` |
| `--scrim` | `rgba(2,3,9,.56)` | `rgba(2,3,9,.32)` | `rgba(5,2,7,.56)` | `rgba(5,2,7,.32)` | `rgba(7,2,4,.56)` | `rgba(7,2,4,.32)` | `rgba(0,4,8,.56)` |
| `--shadow-key` | `rgba(1,2,5,.46)` | `rgba(14,26,50,.16)` | `rgba(3,1,4,.46)` | `rgba(35,19,42,.16)` | `rgba(4,1,2,.46)` | `rgba(42,16,32,.16)` | `rgba(0,2,5,.46)` |
| `--shadow-ambient` | `rgba(1,2,5,.34)` | `rgba(14,26,50,.10)` | `rgba(3,1,4,.34)` | `rgba(35,19,42,.10)` | `rgba(4,1,2,.34)` | `rgba(42,16,32,.10)` | `rgba(0,2,5,.34)` |
| `--emboss-hi` | `rgba(255,255,255,.13)` | `rgba(255,255,255,.88)` | `rgba(255,255,255,.13)` | `rgba(255,255,255,.88)` | `rgba(255,255,255,.13)` | `rgba(255,255,255,.88)` | `rgba(255,255,255,.13)` |
| `--emboss-lo` | `rgba(1,2,5,.55)` | `rgba(14,26,50,.20)` | `rgba(3,1,4,.55)` | `rgba(35,19,42,.20)` | `rgba(4,1,2,.55)` | `rgba(42,16,32,.20)` | `rgba(0,2,5,.55)` |
| `--punch` | `#020204` | `#020204` | `#030204` | `#030204` | `#040203` | `#040203` | `#010304` |

Scheme logic: dark modes keep a light paper centre (hero) on a tinted night housing; light modes use a near-white housing plate with tinted pads and an ink centre. `pollen-void` light inverts on purpose — active pad is void plum with a pollen icon, because pollen yellow cannot reach 3:1 on a light plate. `verdigris-night` has no light mode; the studio disables the toggle.

### 6.2 Verified contrast (minimum required → measured, same column order as §6.1)

| Pair | Required | Measured |
|---|---|---|
| `--accent-fg` on `--accent` (active pad icon) | ≥ 4.5 | 7.17 · 5.41 · 11.76 · 7.61 · 10.61 · 7.95 · 9.44 |
| `--accent` vs `--housing` (active pad reads as a state) | ≥ 3.0 | 5.65 · 3.22 · 10.21 · 9.89 · 9.01 · 7.87 · 7.63 |
| `--center-fg` on `--center` | ≥ 4.5 | 14.31 · 14.31 · 14.84 · 16.05 · 14.92 · 14.14 · 14.86 |
| `--fg` on `--bg` | ≥ 7 | 16.18 · 15.28 · 16.80 · 15.88 · 16.46 · 14.96 · 16.48 |
| `--muted` on `--bg-wash` (worst background) | ≥ 4.5 | 7.41 · 5.28 · 7.40 · 5.65 · 7.49 · 5.34 · 7.55 |
| every pad vs `--housing` (seam visibility), both mixes | ≥ 1.15 | min 1.32 · 1.17 · 1.30 · 1.16 · 1.31 · 1.16 · 1.32 |

### 6.3 Pad tokens (`data-mix`) — pad 1 `home`, 2 `meals`, 3 `insights`, 4 `shop`

**`tonal`** — one neutral hue, four quiet luminance steps; all four pads share one icon colour.

| Mode | `--pad-1` | `--pad-2` | `--pad-3` | `--pad-4` | `--pad-1-fg` … `--pad-4-fg` | Icon contrast (pads 1→4) |
|---|---|---|---|---|---|---|
| persimmon-midnight · dark | `#313D55` | `#36435D` | `#3B4965` | `#41506D` | `#E9EFF9` | 9.42 · 8.58 · 7.81 · 7.01 |
| persimmon-midnight · light | `#DDE3EF` | `#D6DEEC` | `#D0D8E8` | `#C9D3E5` | `#1A263F` | 11.71 · 11.14 · 10.53 · 10.00 |
| pollen-void · dark | `#423449` | `#493A50` | `#504058` | `#57465F` | `#F2ECF6` | 9.95 · 9.03 · 8.17 · 7.40 |
| pollen-void · light | `#E8E4CF` | `#E2DEC7` | `#DDD9BF` | `#D8D3B8` | `#2B1E31` | 12.33 · 11.64 · 11.07 · 10.45 |
| candle-plum · dark | `#4F3142` | `#563748` | `#5E3D4F` | `#654256` | `#F6EBF1` | 9.77 · 8.88 · 8.01 · 7.33 |
| candle-plum · light | `#ECE2CE` | `#E7DCC7` | `#E2D7BF` | `#DDD1B7` | `#3A192D` | 12.04 · 11.39 · 10.84 · 10.23 |
| verdigris-night · dark | `#293F4C` | `#2E4553` | `#334C5B` | `#395362` | `#E7F0F5` | 9.52 · 8.69 · 7.82 · 7.03 |

**`analogous`** — a soft same-spectrum sweep (hue span ≤ 62°, OKLCH chroma ≤ 0.105, no primaries). Dark modes read as tinted glass, light modes as pastel.

| Mode | Sweep (pads 1→4) | `--pad-1` / `-fg` | `--pad-2` / `-fg` | `--pad-3` / `-fg` | `--pad-4` / `-fg` | Icon contrast |
|---|---|---|---|---|---|---|
| persimmon-midnight · dark | persimmon → tangerine → warm amber → muted coral | `#723D21` / `#FEE5D9` | `#72471F` / `#FFE6D2` | `#6E5322` / `#FDECD1` | `#6C352F` / `#FEE4E0` | 7.25 · 6.64 · 6.19 · 7.95 |
| persimmon-midnight · light | same | `#FEC4A8` / `#4D1E02` | `#FECA9E` / `#452501` | `#F9D394` / `#3D2A02` | `#FDBDB4` / `#4F1A16` | 9.10 · 9.32 · 9.65 · 8.79 |
| pollen-void · dark | saffron → ochre → honey → warm peach | `#645014` / `#F9EFC9` | `#634315` / `#FCE8CA` | `#71561F` / `#FFF1CF` | `#6D4528` / `#FEE6D4` | 6.75 · 7.48 · 6.14 · 6.90 |
| pollen-void · light | same | `#F2D786` / `#392C01` | `#F3C992` / `#3F2804` | `#FCD78E` / `#3C2B02` | `#FCCAA5` / `#472302` | 9.67 · 8.95 · 9.91 · 9.36 |
| candle-plum · dark | plum → dusty rose → muted berry → warm fig | `#66375D` / `#FDE2F6` | `#784350` / `#FEE8EC` | `#66304B` / `#FEE2EE` | `#743E3B` / `#FFE4E1` | 7.66 · 6.61 · 8.29 · 6.99 |
| candle-plum · light | same | `#EFC0E3` / `#4A1B42` | `#FCC5D0` / `#501C2B` | `#F2BCD4` / `#501937` | `#FEC4BE` / `#521D1B` | 8.72 · 9.10 · 8.41 · 8.94 |
| verdigris-night · dark | verdigris → seafoam → deep jade → cool mist | `#175C50` / `#D3F8EE` | `#38664E` / `#DCFBE9` | `#15513C` / `#D0F5E4` | `#385B67` / `#DDF3FB` | 6.87 · 5.98 · 7.86 · 6.39 |

Lowest icon contrast anywhere: 5.98:1 (guarantee ≥ 4.5:1 holds with margin). The active pad always overrides its mix colour with `--accent` / `--accent-fg`.

---

## 7. Fonts (4 locked)

Studio loads: `https://fonts.googleapis.com/css2?family=Zilla+Slab:wght@400;500;600;700&family=M+PLUS+Rounded+1c:wght@400;500;700;800&family=Unbounded:wght@400;500;600&family=Lexend:wght@400;500;600&display=swap`

| `data-font` | `--font-display` | `--font-body` | `--title-size` / `-weight` / `-tracking` | Pairing note |
|---|---|---|---|---|
| `zilla-slab` | `'Zilla Slab', serif` | `'Zilla Slab', serif` | 26px / 600 / −0.01em | Tactile slab; body 500 at 14px, 400 at 13px. Self-paired. |
| `mplus-rounded` | `'M PLUS Rounded 1c', sans-serif` | `'M PLUS Rounded 1c', sans-serif` | 24px / 800 / 0 | Soft round control; body 500. No 600 weight exists — use 500 or 700. |
| `unbounded` | `'Unbounded', sans-serif` | `'Lexend', sans-serif` | 20px / 600 / −0.02em | Unbounded is for the title, `Listening…` and nothing longer than two words; every sentence and menu row is Lexend 400/500. |
| `lexend` | `'Lexend', sans-serif` | `'Lexend', sans-serif` | 24px / 600 / −0.015em | Legibility floor; body 400, menu rows 500. |

Builders reference only the five custom properties; no `font-family` literal, no `@import`, no `@font-face` in the JSON.

---

## 8. Motion tokens

| Use | Duration | Easing | Property |
|---|---|---|---|
| Pad press | 90ms (material) / 100ms (emboss) | linear / `cubic-bezier(.2,0,0,1)` | opacity / transform |
| Active cross-fade | 160ms | linear | opacity |
| Spin spring-back, expand | 320ms | `cubic-bezier(.2,.9,.25,1.1)` | transform, opacity |
| Collapse | 360ms | `cubic-bezier(.3,0,.1,1)` | transform, opacity |
| Menu, sheet | 200ms / 320ms | `cubic-bezier(.2,0,0,1)` | transform, opacity |
| Centre-icon state change | 480ms | `cubic-bezier(.3,.7,.2,1)` | transform, opacity |
| Centre-icon loops | 900ms–6s | ease-in-out | transform, opacity |

`@media (prefers-reduced-motion: reduce)`: every `animation` → `none`; every transition ≤ 1ms except opacity ≤ 120ms, so collapse / expand becomes a plain cross-fade between hub and emblem (same transform lists, no visible rotation).

---

## 9. Nav icon packs (4 total, 2 per builder)

| Pack `id` | Builder | Style lock |
|---|---|---|
| `faceted-hex` | Grok 4.7 | Hex-informed geometry: every straight segment lies on a multiple of 30°; stroke 1.75, `stroke-linejoin="miter"`, `stroke-linecap="butt"`; no curves except full circles. |
| `arch-mono` | Grok 4.7 | Architectural monoline: stroke 1.5, round caps and joins; verticals plumb, arcs are true semicircles or quarter circles; no fills. |
| `soft-duotone` | Composer 2.5 | One tone shape per icon (`fill="currentColor" fill-opacity=".2" stroke="none"`) under a crisp 1.8 stroke, round joins. |
| `warm-organic` | Composer 2.5 | Rounded, hand-friendly forms: stroke 2, round caps/joins, no straight run longer than 6 units, no sharp corner. |

**Referents (MUST — literal, not abstract):** `home` = a dwelling (gable roof + body, door or hearth) · `meals` = a bowl or plate with a utensil or steam · `insights` = a chart (rising bars, or a trend line with nodes) · `shop` = a basket or tote with a handle (not a cart, not a document). The four silhouettes must differ in outline class: pointed top / round bottom-heavy / stepped or diagonal / trapezoid with arc.

**Per-icon contract:**

- Root exactly `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="…" stroke-linecap="…" stroke-linejoin="…" aria-hidden="true">` — no `width` / `height` (the slot sizes it), no `class`, no `id`, no `style`.
- Allowed children: `path circle rect line polyline polygon ellipse g`. Forbidden: `text image use defs clipPath mask filter linearGradient radialGradient style`, any colour other than `currentColor` / `none`.
- All geometry inside [2, 22]²; glyph bounding box between 17×17 and 20×20; bounding-box centre within ±0.5 of (12, 12); optical weight centred (no top- or side-heavy glyph).
- ≤ 8 elements and ≤ 700 characters per icon; one stroke width per pack; must stay legible at 20px.
- No animation. Packs are prefix-free so the studio can inject any of the 4 packs into either phone.

---

## 10. Centre icon packs (3 packs × 4 states — every builder implements all 3)

States are contextual, not clock-bound: `s1` Calm / Resting · `s2` Active / Prep · `s3` Away / Transit · `s4` Alert / Nudge. The user's classifier will choose the state later; nothing may encode a time of day.

**Pack contract:** one `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" aria-hidden="true" class="${prefix}-ci ${prefix}-ci-<id>">` containing every state's layers; rendered at 28px in the hub (26px in `morph-nest`) and 44px in the voice sheet. The slot carries `data-state`, so pack CSS is phone-agnostic:

- Every selector starts with `.center-icon-slot[data-state="sN"] .${prefix}-ci-<id>` or `.${prefix}-ci-<id>`. Never `.${prefix}-phone`.
- State changes are transitions on transform / opacity of persistent elements (480ms) — the icon **morphs**, it does not swap. Each state also has at most one looping motif.
- Any `id` is written `${prefix}-ci-<id>-<name>-{{uid}}` (and referenced as `url(#…-{{uid}})`); the studio replaces `{{uid}}` per slot. SVG `<clipPath>` is the only permitted `defs` content.
- ≤ 8 simultaneously animated elements, ≤ 3KB SVG, ≤ 3KB CSS per pack; `currentColor` only; fills at opacity .25–.6 for depth.
- Reduced motion: loops stop on a designed still pose, and the four still poses must remain distinguishable.

### 10.1 `tide-cell` — hex cell, living fluid

Pointy hex cell R 13 centred (16, 16), stroke 1.75, corner ρ 1.5. Fluid = `currentColor` body clipped to the cell interior (inset 2.25), whose level is a `translateY` on one group.

| State | Level (of interior height) | Surface | Motif |
|---|---|---|---|
| `s1` | 30% | flat, slow swell: crest `translateX` ±1.5 over 6s | one still glint line |
| `s2` | 72% | lively wave, ±2.5 over 2.4s | 2 bubbles rising 9px, 2.2s, staggered 1.1s |
| `s3` | 50% | surface tilted 8°, rocking ±6° about the cell centre, 3.6s | one bubble drifting sideways |
| `s4` | 88% (brimming) | tight ripple `scaleY` 1 ↔ 1.25, 1.2s | ring outside the cell: scale 1 → 1.35, opacity .6 → 0, 1.6s; cell wiggles ±4° twice every 3.2s |

### 10.2 `audio-wave` — voice-first waveform

Five vertical bars, width 2.5, pitch 5, round caps, centred on (16, 16), max height 20. Each bar is one element whose `scaleY` (origin centre) carries the state.

| State | Bar profile (fraction of max, left → right) | Motion |
|---|---|---|
| `s1` calm pulse | .25 · .40 · .55 · .40 · .25 | all breathe ±.08 over 3.2s, 120ms phase step |
| `s2` energetic bars | .55 · .90 · .70 · 1.0 · .60 | each ±.30, periods 0.9 / 1.1 / 1.0 / 1.3 / 0.95s |
| `s3` compact beacon | .14 · .14 · .30 · .14 · .14 (dots + short core) | two arcs right of the core (r 5 and r 8): opacity 0 → .8 → 0, 2.4s, 400ms apart |
| `s4` active listening | travelling sine: .35 → 1.0 → .35 sweeping left → right, 1.1s | side brackets at x 3 and x 29 fade to opacity 1 |

### 10.3 `geo-plus` — sculpted hex plus

Not a generic `+`: a hex hub (R 2.4) with four separate arms, each a chamfered blade (30° cut ends, width 3.4, length 8.5) separated from the hub by a 1.5-unit gap that echoes the hub seams.

| State | Form | Motion |
|---|---|---|
| `s1` | upright plus at rest | whole mark scales .96 ↔ 1 over 5s |
| `s2` | arms slide outward 1.5 units (open, assembling) | quarter-turn (90°) every 2.4s with an eased snap |
| `s3` | arms retract 2 units and scale to .7 — a compact seed, rotated 30° | slow drift, 360° per 24s |
| `s4` | plus + four chevron ticks between the arms (burst) | ticks scale 1 → 1.25 and fade 1 → 0 over 1.4s; mark bumps to 1.08 on each cycle |

---

## 11. JSON schema (both files, identical shape)

```jsonc
{
  "model": "Grok 4.7",                 // or "Composer 2.5" — exact string
  "prefix": "gk3",                     // or "cp3"
  "designPhilosophy": "…",             // ≤ 400 chars, one paragraph
  "androidComposeNotes": {             // every key required, each ≤ 600 chars
    "hubLayout": "…",                  // dp scaling, pivot, placement
    "padPaths": "…",                   // how §3.2 becomes Path objects + hit testing
    "gesture": "…",                    // pointerInput mapping of §4.3
    "surfaces": "…",                   // shadow / rim implementation in Compose
    "icons": "…",                      // ImageVector / Canvas plan for nav + centre packs
    "motion": "…",                     // Animatable / graphicsLayer mapping, reduced motion
    "risks": "…"                       // anything that will not port 1:1, with the fallback
  },
  "css": "…",                          // ≤ 60KB; shell CSS only (no pack CSS, no tokens)
  "html": "…",                         // ≤ 150KB; exactly one root: <div class="${prefix}-phone" …>
  "navIconPacks": [                    // exactly 2, ids per §9
    { "id": "faceted-hex", "name": "…", "rationale": "…", "strokeWidth": 1.75,
      "icons": { "home": "<svg …>", "meals": "<svg …>", "insights": "<svg …>", "shop": "<svg …>" } },
    { "id": "arch-mono", … }
  ],
  "centerIconPacks": [                 // exactly 3, ids and order: tide-cell, audio-wave, geo-plus
    { "id": "tide-cell", "name": "…", "rationale": "…",
      "svg": "<svg viewBox=\"0 0 32 32\" …>",
      "css": "…",
      "stateNotes": { "s1": "…", "s2": "…", "s3": "…", "s4": "…" } },
    …
  ]
}
```

No other top-level keys. The root element in `html` ships with these defaults: `data-hub="y-hex" data-orient="flat" data-center="circle" data-open="true" data-surface="material" data-mix="tonal" data-bg="plain" data-tab="home" data-state="s1"`, and the `home` pads carry `.is-active`. Icon slots ship empty.

**Studio duties (not the builders'):** set tokens and root attributes; inject `navIconPacks[*].icons` into `.nav-icon-slot[data-icon]` and the chosen centre `svg` (with `{{uid}}` replaced) into every `.center-icon-slot`; append pack CSS once; sync `.is-active`; toggle `.overflow-menu.is-open` and `.voice-sheet.is-open` / scrim; run §4.3; expose all 4 nav packs for both phones.

---

## 12. Validation & Android (Compose) renderability rules

Machine-checkable hard gates. One failure = the shell is rejected before any panel review.

| # | Rule |
|---|---|
| V1 | File parses as JSON; keys, types, counts and ids exactly per §11; size limits respected. |
| V2 | Zero `<script`, zero `on*=` attributes, zero `javascript:`, zero `<link>`, `<iframe>`, `<img>`, `@import`, `url(` (except `url(#…)` fragment references). |
| V3 | Zero colour literals in `css`, `html`, pack `css`, pack `svg`: no `#rgb`/`#rrggbb`, `rgb(`, `hsl(`, `oklch(`, named colours. Allowed: `var(--token)`, `color-mix(in srgb, var(--x) N%, var(--y))`, `currentColor`, `transparent`, `none`. |
| V4 | Every selector in `css` starts with `.${prefix}-phone`. Pack CSS selectors follow §10. Private classes and all ids are prefixed `${prefix}-`; the hook classes in this document are used unprefixed. |
| V5 | Every `@keyframes` name starts with `${prefix}-`. A `@media (prefers-reduced-motion: reduce)` block exists in `css` and in each pack `css` and satisfies §8. |
| V6 | `transition` and `@keyframes` touch **only** `transform` and `opacity` (plus `visibility` with duration `0s`). Forbidden to animate: `fill`, `stroke`, `color`, `background`, `filter`, `box-shadow`, `d`, `stroke-dashoffset`, `width`, `height`, `top`, `left`, `inset`, `margin`, `border-radius`. |
| V7 | Forbidden anywhere: `clip-path` (CSS property), `mask`, `mask-image`, `-webkit-mask*`, `backdrop-filter`, `mix-blend-mode`, `conic-gradient`, `filter` functions other than `drop-shadow` (max 2 per element, only on `.hub-housing`, `.pad-layer`, `.center-face`, `.emblem-body`), `box-shadow` anywhere except `.overflow-menu` and `.voice-sheet` (dx = 0, blur ≥ 2 × dy), SMIL (`<animate*>`), `<foreignObject>`, `<pattern>`, `<filter>`. |
| V8 | Every hub shape (housing, pad, centre face, groove, emblem) is an inline SVG `<path>` using only absolute `M L A Q C Z`, ≤ 2 decimals. SVG `<clipPath>` containing a single path is allowed. |
| V9 | Structure: 5 `.hub-shell` (one per slug); 16 `.hub-geo` (4 / 2 / 4 / 2 / 4); each geo has 3 pads (4 in `quad-hex`) + 1 `.center-face` + 1 `.hub-housing`; each shell has 1 `.hub-rotator`, 1 `.center-btn`, 1 `.hub-emblem`, and 3 (or 4) `.nav-icon-slot`. |
| V10 | Zero `<text>` and zero text nodes inside any `.hub-shell`. Zero `×`, `✕`, `&times;`, `close` / `collapse` controls anywhere except the voice sheet's `Done`. Zero `[data-hub-toggle]`. |
| V11 | Geometry: seam gaps measure 4.5–5.0px at every point, including around the centre; anchors match §3.4 within 0.5px; `hex-fan` resting bounds stay inside the 320×620 canvas; elevated pivot = (228 / 238, 446) ± 1px. |
| V12 | Touch: §3.8 minimums hold; every interactive element has `aria-label`; pads and centre are keyboard-focusable with a visible focus state (`.pad-focus` opacity toggle; `.center-btn` and `.hub-emblem` use a static 2px `var(--fg)` outline). |
| V13 | Contrast: builders introduce no new colour pairs; any `color-mix` result used behind an icon must keep ≥ 4.5:1 in all 7 modes. |
| V14 | Emboss: no shadow with a non-zero offset, no duplicate translated shapes, 180° rotation test passes (§5.2). |
| V15 | `transform` function lists on `.hub-rotator`, `.hub-emblem`, `.nav-icon-slot`, `.center-icon-slot` are exactly those of §4.2 (the studio writes `--spin-deg`, `--spin-progress`, `--spin-sign` and nothing else). |

**Compose mapping the builders must design for (and describe in `androidComposeNotes`):**

| Web | Compose |
|---|---|
| Canvas px | `dp = px × (screenWidthDp / 320)` — 1.125 at 360dp, 1.2875 at 412dp. E ≥ 44px ⇒ ≥ 49.5dp. |
| Pad / housing `<path>` | `Path` built from the §3.2 formulas (or `PathParser`), drawn in `Canvas` / `drawBehind`; hit test with point-in-path, not bounds. |
| `.hub-rotator` transform | one `Modifier.graphicsLayer { rotationZ; scaleX; scaleY; translationX; translationY; alpha }` with `TransformOrigin` at the pivot. |
| `--spin-deg`, threshold 42° | `pointerInput` + `awaitEachGesture`, slop = `viewConfiguration.touchSlop`, angle unwrap as §4.3; haptic on arming. |
| Icon counter-rotation | child `graphicsLayer { rotationZ = -spin }`. |
| `drop-shadow` | `Paint.setShadowLayer` / `BlurMaskFilter` inside `drawWithCache`; static, never animated. |
| Rim (stroke clipped to shape) | `clipPath(path) { drawPath(path, style = Stroke(2.dp)) }`. |
| Active / pressed layers | `animateFloatAsState` on alpha / scale. |
| Centre icons | `Canvas` with `Animatable` floats per parameter (level, bar scale, arm offset); `clipPath` for the tide cell. |
| Collapse a11y | `semantics { customActions = listOf(CustomAccessibilityAction("Minimize hub") { … }) }`; pads `Role.Tab` + `selected`; emblem `Role.Button`. |
| Reduced motion | honour `Settings.Global.ANIMATOR_DURATION_SCALE == 0`. |

---

## 13. Acceptance checklist (3-model panel, 2 rounds)

Each item scores 0 (fails) / 1 (minor defect) / 2 (clean). Hard gates (**G**) must score 2. A shell passes a round with every gate at 2 and ≥ 85% of its panel's points. The two cross-builder pre-review rounds use §12 plus the gate items below.

**Opus 5.5 — Visual**

| # | Item |
|---|---|
| O1 **G** | Screen is noise-free: only status bar, title, `⋮`, hub. No hex canvas, date, wordmark, footer, cards. |
| O2 **G** | Seams are constant 4.5–5px parallel gaps everywhere and meet the centre boundary with no wedge, notch or broken corner, in all 16 geometries. |
| O3 | Concentric-offset rule holds at every corner (10 / 4, 4 / 9, 24 / 29). |
| O4 **G** | `emboss` is even on all sides: no directional offset, no bottom lip; 180° test passes. |
| O5 | `material` reads as M3 tonal layers: hairline 1–1.25px, diffuse shadow, no hard edge. |
| O6 | `hex-core` reads as hexagon-in-hexagon with true mitres; `morph-nest` reads as nested rings; `hex-fan` reads as honeycomb; the five hubs are distinguishable at a glance. |
| O7 | `tonal` is calm; `analogous` is a soft same-spectrum sweep — no Simon primaries — in all 7 modes. |
| O8 | Active pad fills the whole pad and flips the icon; it is unmistakable against inactive pads and the centre. |
| O9 | `gradient` wash is subtle and scheme-matched; plain is flat. |
| O10 | All 4 fonts sit correctly in the title, menu and sheet with no clipping (`Shopping`, `Shopping & Inventory`). |

**Fable 5.2 — Iconography & interaction**

| # | Item |
|---|---|
| F1 **G** | Pads contain an icon only — no text, in any hub or state. |
| F2 **G** | Icons are upright and sit on the §3.4 anchors (±0.5px) in every hub × orient × centre combination, including all four `quad-hex` pads. |
| F3 | Each nav icon is named correctly without a label in a 5-second cold read; the four silhouettes stay distinct at 20px. |
| F4 | Each pack is internally cohesive (one stroke weight, one corner logic) and obeys its §9 style lock and per-icon contract. |
| F5 **G** | No `×` anywhere on the hub; a ≥ 42° spin collapses it; < 42° springs back; tap or reverse-spin on the emblem expands it. |
| F6 | Live spin feedback tracks the pointer 1:1 via `--spin-deg`, icons stay upright while turning, `.is-armed` cue appears at 42°. |
| F7 | Collapse reads as one object shrinking into the 58px emblem at (277, 573); expand reverses it; the emblem carries the hub's seam pattern. |
| F8 | All 3 centre packs implement 4 clearly different states that morph (not swap) and never imply a time of day. |
| F9 | Centre icons stay legible at 26–28px and at 44px in the sheet; reduced-motion poses remain distinct. |
| F10 | Centre tap opens the minimal voice sheet; scrim and `Done` close it; menu holds exactly the four items in order. |

**Neon — Android & performance**

| # | Item |
|---|---|
| N1 **G** | V1–V10 and V15 pass mechanically (no script, no colour literal, scoping, keyframe prefixes, structure, exact transform lists). |
| N2 **G** | Only `transform` / `opacity` animate; nothing triggers layout or paint per frame during spin, collapse, or centre-icon loops. |
| N3 **G** | Touch targets meet §3.8 (E ≥ 44px ⇒ ≥ 49.5dp at 360dp); hit testing is by path. |
| N4 | Every shape is a plain SVG path (`M L A Q C Z`); no CSS `clip-path`, mask, blend, backdrop, conic gradient or filter beyond the allowed `drop-shadow`s. |
| N5 | Shadows are static and limited to the listed elements; the rotating layer is a single composited layer (`will-change: transform` on `.hub-rotator` only). |
| N6 | `prefers-reduced-motion` fully honoured (§8). |
| N7 | `androidComposeNotes` covers all 7 keys concretely: dp scaling, `Path` construction, `pointerInput` spin, shadow / rim drawing, icon plan, animation mapping, named risks with fallbacks. |
| N8 | Geometry is formula-driven (reproducible from §3 constants at any dp scale), not hand-nudged per pixel. |
| N9 | Accessibility: labels, focus order home → meals → insights (→ shop) → centre, keyboard collapse (`Escape`) and expand, contrast ≥ 4.5:1 for every icon in all 7 modes × 2 mixes. |
| N10 | Payload: `css` ≤ 60KB, `html` ≤ 150KB, each centre pack ≤ 3KB + 3KB, each nav icon ≤ 700 chars. |

Tie-break between builders after round 2: fewer gate defects, then O2 + F2 + N2 combined score, then smaller payload.

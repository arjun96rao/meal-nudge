# V2 Design Plan

Chrome is an object in the thumb’s arc, plus a canvas, plus one overflow. No bottom bar. No wordmark. No date. The top-left stays empty (that corner already lost). The only persistent chrome is a top-right `⋮` and a floating hub whose center always opens the same voice / intent capture.

Round 1 keepers, translated: Opus cradle and Opus tactile (proportioned, hard shadow), Neon’s detached float, Material active-state that fills the **whole** pad (icon and label together), Calm Zen’s emptiness as a mode you can turn on. Kill the bar those ideas were bolted to.

## 1. Core Design Diagnosis

- **Anti-template.** The rejection is of the category: wordmark header, date chip, four-tab bar, indigo-amber wellness UI, Inter-class sans. Familiar patterns read as someone else’s app.
- **Tactile objecthood.** The references are toys you could pick up: housing, gap, center button, corner pads. The hub should look manufactured (keyline, offset shadow, fixed ratios), not like a dock with icons pasted on.
- **Spatial cognition.** Home is a map of meals, not a feed. Size and ring carry prep effort and stock; words appear only on the hex you are touching.
- **Right-thumb ergonomics.** Primary reach is the lower-right, center of the hub about 30% up the screen. A corner button is the control case, not the default. Rare tasks (full shopping list, settings) leave the thumb and live in `⋮`.
- **Ambient time.** Time of day is a slow change in the center glyph and the ground pigment. It is not a clock, a date, or a greeting line.

## 2. Twelve Floating Hubs

Shared build rules: open hub box 176dp; center target ≥56dp; every pad’s touch box ≥48dp (a “small” pad is a shorter arc, never a speck); housing gap 6% of the box; Opus-style 1.5px keyline and a hard 3px offset shadow on tactile variants; active pad fills shape + icon + label together. Elevated means the hub’s center sits at 30% of viewport height, 20dp off the right edge. Labels: `Home` `Meals` `Insights` `Shop`.

| Slug | Outer | Center | Items | Sizing | Placement | Why it earns a slot |
|---|---|---|---|---|---|---|
| `pocket-diamond` | squircle | diamond, 45° | 4 boomerang pads | uniform | elevated, stays open | The pocket toy. Clearest “object” read. |
| `simon-arc` | circle | circle | 4 radial arcs | uniform | elevated, stays open | Classic Simon. Best multi-hue stress test. |
| `memory-l` | rounded square | square | 4 interlocking L tiles | uniform | elevated, stays open | Keychain geometry. Sharpest non-circle toy. |
| `y-hex` | flat-top hex | circle on the Y joint | 3 sectors, 120° | uniform | elevated, stays open | The clean 3-cut. Recommended default. |
| `y-oct` | regular octagon | circle | 3 sectors, 120° | uniform | elevated, stays open | Same cut, flat bottom; sits in the hand better if the hex point feels sharp. |
| `quad-hex` | pointy hex | circle | 4 quadrants, H+V cuts | uniform | elevated, stays open | Four items with hex logic, not toy plastic. |
| `pair-pocket` | squircle | diamond | 4 boomerangs | paired: NW+SW large, NE+SE small | elevated, stays open | Same toy, thumb-weighted. Large pads face the screen; small pads sit under the bezel. |
| `pair-quad` | hex | circle | 4 sectors | paired: N+W radius 1.4×, S+E shorter | elevated, stays open | Asymmetry on an axis, still one silhouette. Gives `Insights` a wide pad. |
| `morph-spoke` | spoked hex | solid dot → circle | 4 wedges | uniform | elevated; tap lengthens spokes | Emblem 1. Collapse test for a 4-item hub. |
| `morph-nest` | nested hexes | solid dot → circle | 3 sectors | uniform | elevated; tap breaks the outer rings | Emblem 2. Calmest morph. Zen heir. |
| `morph-weave` | woven hex | solid dot → circle | 4 lobes | uniform | elevated; tap opens weave into a cradle | Emblem 3 plus the liked cradle, floating. Orb = 42% of the box, notch depth = 18%. Neon’s cradle failed this ratio. |
| `corner-fan` | none until open | circle, 16dp inset | 3 arc buttons | uniform | bottom-right corner; tap fans 200° up-left | Placement control. If this wins, elevation was costume. |

Lab default if one hub ships first: **`y-hex`**. First trio to judge in the hand: `y-hex`, `pocket-diamond`, `morph-spoke`. The other nine exist so a favorite toy can overturn that call.

## 3. Three Items or Four

**Product mapping is 3 on the hub.**

| Hub pad | Screen |
|---|---|
| Home | Today’s routine and the hex field (stock shown as rings) |
| Meals | Windows and the plan |
| Insights | When you actually eat |

Center, every variant: one capture sheet. Voice can log a meal, skip, or add a shopping item without opening Shopping.

**Top-right `⋮`:** Settings, Shopping (the full list), export. Shopping stays a ledger you open on purpose. You do not shop on a cadence, and the capture button already *is* the add-item verb.

**4-item mapping, lab only** (`pocket-diamond`, `simon-arc`, `memory-l`, `quad-hex`, `pair-pocket`, `pair-quad`, `morph-spoke`, `morph-weave`): the fourth pad is `Shop`. `⋮` then holds Settings and export only. Use this to see whether a fourth pad makes the object feel finished or makes a rare task look like a daily one. `Insights` is the long word; if labels collide, that variant fails, even if the silhouette is pretty.

Collapsed morphs show no labels. Open morphs and every persistent hub show icon and word inside the pad.

## 4. Spatial Hex Canvas

Home only. Meals, Insights, and Shopping are focused screens. The metaphor dies if every tab is a map.

- **One hex = one meal.** Size is prep, in three steps only: small (no-prep), medium (normal), large (batch). A continuous size scale turns the field into noise.
- **Ring = stock.** Solid ring, can cook. Dashed ring, partial. No ring, missing something. Fill stays a quiet tonal of the ground. The field is not a second Simon toy.
- **Words.** No labels at rest. The focused hex (tap, or zoom past the day detent) shows the dish name and nothing else. Ingredients live in the ring.
- **Layout.** Today’s meals cluster at the origin. Days step sideways. Vertical position is not a feed. Three zoom detents: day, a few days, far. No free zoom into dust.
- **Thumb clearance.** The canvas pads its lower-right so a hex can sit fully outside the hub. The hub does not pan or zoom.
- **Toggle `field` / `quiet`.** Lives in `⋮`, remembered. `field` is the default, capped at today’s meals on first run (about four hexes). `quiet` is one active-window hex on an empty ground: the minimal mode, available because a full canvas will sometimes be too much, not because the app should boot into a blank card.
- **Ground.** A flat pigment that shifts with the icon’s time of day. No date, no greeting, no floating labels at the edges.

## 5. Center Icon Themes

The center action never changes. Recognition comes from place and press (a short radial pulse), so the glyph can be a metaphor. Each theme is one drawing that crossfades in 400ms across four day-states, plus a slow loop of a single element. Dawn 05–09, midday 09–16, dusk 16–20, night 20–05.

**`fig-seed`.** A fig in section.
Dawn: closed silhouette, one pale split. Midday: open, seeds as a regular dot grid. Dusk: the split narrows, seeds drop to half opacity. Night: one seed inside a hairline outline. Loop: seed opacity breathes.

**`wick`.** One lamp, one flame.
Dawn: short wick, ember. Midday: tall flame, still. Dusk: flame leans, a longer shadow line inside the glyph. Night: cap on the lamp, a slit of light. Loop: 2s lean, same silhouette.

**`orbit-notch`.** Ring + disk + one notch. Heir to the pulse idea, with the notch as the clock.
Dawn: disk entering the notch low-left. Midday: disk seated at the top notch. Dusk: disk at lower right, ring warmer. Night: disk inside the ring, notch closed into a lid. Loop: 2px breath on the ring only.

**`kiln-mark`.** A ceramic stamp, same mark all day.
Dawn: clay disk, one hairline crack. Midday: the maker’s mark pressed in (four ticks around a pit, not a plus). Dusk: a glaze drip on one edge. Night: the mark alone, disk gone. Loop: the glaze edge catches a sheen.

Do not ship a microphone, fork, bowl, leaf, sparkle, or calendar as the center. Those read as a category icon, and they cannot survive four states without becoming four unrelated icons.

## 6. Color and Type

Twelve palettes. Two mix modes on every palette. Dark is a remix of the pigments, not an invert. Light grounds are bone, milk, ash, or soot-paper. One accent does the hub and the focused hex ring. Large gradient meshes, glass, and purple-blue glows are out.

| Slug | Role | Temperature |
|---|---|---|
| `sunset-fig` | keep | dried fig, pit gold, milk, soot |
| `soft-lavender` | keep | dusty lilac, grey paper, one petal |
| `soot-fig` | kin | charred fig, ash, cream pit |
| `wine-ash` | kin | dried wine, plum-grey, bone |
| `dusk-mauve` | kin | bruised mauve, newsprint |
| `olive-fig` | kin | green-black olive, fig only as a spark |
| `candle-plum` | kin | beeswax, plum skin, wick-soot |
| `persimmon-midnight` | the odd pair | persimmon on midnight navy |
| `bone-oxblood` | wildcard | paper bone, oxblood |
| `verdigris-night` | wildcard | oxidized copper, blue-black |
| `pollen-void` | wildcard | pollen yellow, void plum-black |
| `milk-ruby` | wildcard | warm milk, ruby glass |

**Tonal mix.** Housing is bone or soot. Pads are one hue in four steps. The active pad takes the accent fill; icon and label take the paper color.

**Simon mix.** Three or four hues taken from that palette, held to the same lightness so the hub stays one object. `sunset-fig` example: fig flesh, pit gold, wine, olive pit. `persimmon-midnight` example: persimmon, navy, bone, a muted rust. Literal red/yellow/green/blue is a third lab flag, `simon-literal`, default off, so the photographed toys can be judged in their real paint and then turned off.

Banned as palette seeds: indigo-amber, terracotta-on-cream, sage-wellness, and any “AI chat” neon on black. `persimmon-midnight` is the only orange/navy, and it stays midnight, not sand.

**Ten type pairs.** One pair at a time. Display font for the hub label and a focused dish name; text font for any sentence. Weights stay 500–700. Round 1 sans faces stay retired except Nunito, which is the control.

| Variety | Display | Text |
|---|---|---|
| Soft round (control) | Nunito | M PLUS Rounded 1c |
| Old-style book | Newsreader | EB Garamond |
| Fashion contrast | Bodoni Moda | Cormorant Garamond |
| Slab | Zilla Slab | Bitter |
| Typewriter | Courier Prime | Spline Sans Mono |
| Ink hand | Shantell Sans | Pangolin |
| Narrow news | Barlow Condensed | Archivo Narrow |
| Antique | IM Fell English | Spectral |
| Constructed | Unbounded | Chivo |
| Legibility floor | Atkinson Hyperlegible | Lexend |

Unbounded, Bodoni Moda, Barlow Condensed, and IM Fell English are for one to three words. Sentences stay on the text face of the pair. If a pair fails at 14px on a pad, it fails the lab. Atkinson + Lexend is the floor when the eccentric pairs lose.

## Decision to Test First

1. Hub `y-hex` vs `pocket-diamond` vs `morph-spoke`, all elevated, tonal `sunset-fig`.
2. Same three with Simon mix, then one pass of `simon-literal` on `pocket-diamond` only.
3. `corner-fan` last, as the placement veto.
4. Home in `field` with four hexes, then the `quiet` toggle.
5. Icon `orbit-notch` and `fig-seed` across a forced dawn→night scrub.
6. Type: Nunito pair, then IM Fell + Spectral, then Unbounded + Chivo. Keep the pair that still feels like a person at label size.

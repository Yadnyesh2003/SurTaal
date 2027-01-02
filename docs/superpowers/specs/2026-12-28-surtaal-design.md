# SurTaal: technical design and plan

Date: 2026-12-28. Status: **approved.** Build plan: `docs/superpowers/plans/2026-12-28-surtaal.md`.

## 1. Goal

A static, frontend-only tabla practice website. An instructor writes and saves taals, kaydas, relas and chakradhars. A student picks one, sees every bol in a grid, and plays along while the grid highlights and scrolls. A harmonium lehra can play in sync.

**Not in scope now:** backend, login, real access control, sharing between devices, Python export, the asset loader, the Tihaai Check button.

## 2. What the existing files tell us

| Finding | Effect on the plan |
|---|---|
| `player.html` is one 1,389-line file with a working Web Audio scheduler, 13 tabla samples and layered bol recipes. | Port the recipes and scheduling idea. Rebuild the UI. |
| Tabla `na`/`tin` sit at about 279 Hz (C#). The harmonium mapping puts Sa on C. | Lehra defaults to Sa = C# (one key up from the mapping) so it is in tune with the tabla. Sa stays selectable. |
| The 39 harmonium samples (`h36`–`h74`) are chromatic, 3.4–6.3 s long, with no loop points. | Any lehra note can be played. Very long holds need a crossfade loop. |
| The player plays `na` for any bol it does not know. | The new parser flags unknown bols instead. |
| Common thekas use `ka`, `kat`, `ga`, `dhage`, which have no sample. | Add aliases: `ka`/`kat` → `ke`, `ga` → `ge`, `dhage` → `[dha ge]`. |
| `DESIGN.md` gives tokens and component rules under the name "TaalMala", with no screen layout. | Take all styling from `DESIGN.md`, use the name SurTaal, and use the layout in section 5. Nothing visual comes from `player.html`. |

## 3. Approaches

| Option | Trade-off |
|---|---|
| **A. React + TypeScript + Vite (chosen)** | Reactive, typed data model, static output, easiest to attach a backend and roles to later. Needs a build step. |
| B. Svelte + Vite | Smaller bundle, but a smaller ecosystem and fewer developers to hand it to. |
| C. Extend `player.html` | No build step, but sections, two pages and a sync engine would make one file unmanageable. |

**Stack:** React, TypeScript, Vite, Zustand (state), React Router with hash URLs (works on any static host), CSS variables for design tokens with CSS Modules, Zod (checks imported JSON), Vitest and Playwright.

## 4. Pages and permissions

Routes: `#/instructor` and `#/student`. A landing page links to both. These are demo pages only: anyone can open either.

| Ability | Instructor | Student |
|---|---|---|
| Play, stop, BPM, lay, lehra, Sa | yes | yes |
| Open default presets | yes | yes |
| Open instructor-saved items | yes | yes, view only |
| Create, edit, rename | own items | no |
| Delete | own items | no |
| Import / export JSON | yes | no |
| Bol keyboard and editor | yes | no |

Default presets are read-only. To change one, the instructor uses **Duplicate**, which creates an own copy.

Saved items live in one browser's `localStorage`. A student on another device will not see them. Until there is a backend, the way to publish to everyone is: export JSON, add it to `assets/presets/`, redeploy.

## 5. Screen layout

`player.html` is used for behavior and bol data only. Blocks are cards with the `DESIGN.md` radius, spacing, type and shadow tokens. The header holds a light/dark switch.

```
┌ Header (fixed): SurTaal · Instructor/Student · preset name ──────────┐
├ Transport (fixed under header) ──────────────────────────────────────┤
│ [▶ Tabla] [▶ Lehra] [▶ Both] [■]  Avartan 2  Matra 7  Lay 1x        │
│ BPM ──●── 80  [Vilambit|Madhya|Drut|Ati drut]  Lay ▾  Avartans/lay   │
│ Taal ▾  Matras  Lehra ▾  Sa ▾  Sur ±  Tabla vol  Lehra vol          │
└──────────────────────────────────────────────────────────────────────┘
  Library: Defaults ▾ | My saved ▾   [New] [Save] [Rename] [⋯]
  ── Mukh ──────────────────────────────── [Loop] 
   |X dha  dha  ti  te |2 dha dha tin na |0 ta ta ti te |3 dha dha dhin na|
   (instructor) notation input  [⌨ Bol keyboard] [Load bols into grid]
  ── Dohra ─ …
  ── Palta 1 ─ …                                        [+ Add palta]
  ── Tihai 1 ─ …                                        [+ Add tihai]
  Bol keyboard (instructor, docked at bottom when enabled)
```

On narrow screens the fixed transport collapses to play, stop and BPM, with the rest in a drawer, and each row shows one vibhag.

**Following along:** the playing cell is highlighted and its row is scrolled to just below the fixed bars. If the user scrolls by hand, following pauses and a **Follow** button appears. Reduced-motion settings turn off smooth scrolling.

## 6. Notation

| Symbol | Meaning |
|---|---|
| space | next beat (one box) |
| `\|` | vibhag boundary |
| `[a b …]` | strokes sharing one beat, equally spaced |
| `S` (capital) | rest; works inside brackets: `[S dha]` |
| new line | next avartan (optional; boxes also wrap by taal length) |

- Bols are case-insensitive. A lone capital `S` is always a rest.
- A bare compound word (`tirakita`) is one box and expands to `[ti ra ke te]`.
- The text is played exactly as written. A dohra written as `[dha dha]` pairs is **not** doubled again.
- Errors are shown under the input with their position: unknown bol, unclosed bracket, nested bracket, or "vibhag 2 has 3 beats, needs 4".
- Editing a single box rewrites the text, so text and grid never disagree.

## 7. Composition structures

| Type | Sections (min–max) | Default strokes per box |
|---|---|---|
| Theka | theka (1), variation (0–many) | 1 |
| Kayda | mukh (1), dohra (1), palta (1–many), tihai (1–many) | mukh 1, others 2 |
| Rela | mukh (1), dohra (0–1), palta (1–many), tihai (1–many) | 4 |
| Chakradhar | lead-in (0–1), chakradhar (1–many) | 2 |
| Custom | part (1–many) | 1 |

"Strokes per box" only sets the hint and the empty-box layout. What is typed decides what plays. Mukh and dohra cannot be deleted; the last remaining palta or tihai cannot be deleted. Variations can all be deleted. The dohra has an optional **Draft from mukh** button that pairs the mukh bols, which you can then edit.

**Chakradhar rule.** A chakradhar is a phrase ending in a tihai, played three times, with the last of the nine final strokes landing on sam. The instructor writes the phrase once; the app shows all three repeats and marks the landing.

**Sam landing.** A tihai or chakradhar may end with one extra box after a full avartan, which is the landing on sam. A small label shows "lands on sam" or "ends on matra N". It never blocks saving.

## 8. Data model

```ts
type Composition = {
  schemaVersion: 1;
  id: string;                 // stable; renaming changes only name
  name: string;
  type: 'theka' | 'kayda' | 'rela' | 'chakradhar' | 'custom';
  taalId: TaalId | 'custom';
  customTaal?: { matras: number; vibhags: number[]; marks: ('X'|'0'|number)[] };
  defaults: { bpm: number; lay: LayMode; avartansPerLay: number; lehraId?: string };
  sections: Section[];
};

type Section = {
  id: string;
  kind: 'theka'|'variation'|'mukh'|'dohra'|'palta'|'tihai'|'leadIn'|'chakradhar'|'part';
  title: string;              // "Palta 2"
  notation: string;           // source of truth; the grid is parsed from this
  repeat?: number;            // 3 for chakradhar
};
```

Example, `assets/presets/teentaal_tite_kayda.json`:

```json
{
  "schemaVersion": 1,
  "id": "default-teentaal-tite",
  "name": "Teentaal Tite Kayda",
  "type": "kayda",
  "taalId": "teentaal",
  "defaults": { "bpm": 80, "lay": "1", "avartansPerLay": 2 },
  "sections": [
    { "id": "mukh", "kind": "mukh", "title": "Mukh",
      "notation": "| dha dha ti te | dha dha tin na | ta ta ti te | dha dha dhin na |" },
    { "id": "dohra", "kind": "dohra", "title": "Dohra",
      "notation": "| [dha dha] [ti ta] [dha dha] [dhin na] | [dha dha] [ti te] [dha dha] [tin na] | [ta ta] [ti te] [ta ta] [tin na] | [dha dha] [ti te] [dha dha] [dhin na] |" },
    { "id": "palta-1", "kind": "palta", "title": "Palta 1",
      "notation": "| [dha dha] [S dha] [ti te] [dha dha] | [dha dha] [ti ta] [dha dha] [tin na] | [ta ta] [S ta] [ti te] [ta ta] | [dha dha] [ti te] [dha dha] [tin na] |" },
    { "id": "tihai-1", "kind": "tihai", "title": "Tihai 1", "notation": "" }
  ]
}
```

**Taals:** Teentaal 16, Tilwada 16, Ektaal 12, Chautaal 12, Jhaptal 10, Keherwa 8, Rupak 7, Dadra 6, plus Custom (3–32). Vibhags and sam/tali/khali marks come from `player.html`, except that chautaal's last vibhag is tali 4 (the player marks it khali).

**Default presets:** a theka for each taal, teentaal variations (your example), teentaal tite kayda, and empty templates for tirakita kayda, rela and chakradhar. Any `*.json` added to `assets/presets/` is picked up at the next build.

**Making your own content a default:** write it on the instructor page, export it, put the file in `assets/presets/` and rebuild. The export is already in preset format. Its file name comes from the item's name (`teentaal_tirakita_kayda.json`), so it replaces the empty template of the same name. Saved items carry their own ids, so your local copy and the new default both appear until you delete the local one.

**Storage:** `localStorage` key `surtaal.compositions.v1`. A failed write (quota, private mode) shows an error and keeps the work on screen. Import checks the file with Zod and reports what is wrong; a clashing id is imported as a copy. Export produces the same shape as above.

## 9. Audio and sync

**One clock for everything.** Tabla and lehra are both computed from a single position, counted in matras, on the `AudioContext` clock. They cannot drift apart.

- A scheduler wakes every 25 ms (from a Web Worker, so a background tab does not stutter) and schedules about 120 ms ahead.
- **BPM change while playing:** keep the current position, apply the new speed from that instant, cancel sounds not yet started and reschedule them. The held harmonium note gets a new end time.
- **Lehra switched on mid-cycle:** it works out the note for the current matra and starts there, so it joins already in sync.
- **Lay (1x/2x/4x):** speeds up the tabla only. The lehra stays on the base avartan, as in live practice. Lay changes happen on sam.
- **Highlighting** reads the same audio clock each animation frame.
- **Sur** shifts tabla and harmonium together. **Sa** transposes only the harmonium.
- Tabla samples load first; harmonium samples load when a lehra is first chosen. Playback waits for what it needs and shows a loading state.

**Play buttons:** Tabla, Lehra, Both. While playing, the Tabla and Lehra buttons turn each part on or off without restarting.

**BPM presets:** Vilambit 40, Madhya 80, Drut 160, Ati drut 240. The slider covers 20–300.

**Lehra file** (`assets/lehras/lehras.json`, a list), written relative to Sa, one note group per matra:

```json
{ "id": "teentaal-1", "name": "Teentaal lehra", "taalIds": ["teentaal", "tilwada"],
  "matras": 16, "draft": true, "notation": "S' - [N S'] d | ..." }
```

`-` holds the previous note, `[a b]` splits a matra, `S'` is the upper octave and `,N` the lower, `r g d n` are komal and `M'` is tivra. Notes go from `,S` to `g'`, so `M'` cannot mean upper Ma, and every note can be played in every Sa. The earlier spelling (`M#`, `N.`) is still read. These are drafts, not taken from a traditional source, and are labeled "draft" until a musician has checked them. There is at least one lehra each for 6, 7, 8, 10, 12 and 16 matras, and only lehras matching the current taal are offered. For a custom taal the lehra is off unless one matches its length.

**Lehra editor** (`#/instructor/lehra`, instructor only): 28 harmonium keys, by screen or laptop. Keys write one note after another in a chosen length, or are recorded: one avartan of theka counts in, the next is recorded, snapped to 1, 1/2 or 1/4 matra. Each note holds until the next. The unsaved lehra can be played with the tabla. The keys have a full screen mode, in landscape on phones. Lehras are saved in the browser under `surtaal.lehras.v1`, and imported and exported as JSON, one or a list.

## 10. Bol keyboard

**Three modes:** Write + Play, **Write only** (silent), Play only.

**Bol keyboard switch** beside each input. When on, mapped keys insert bols at the cursor and Backspace removes a whole bol. When off, the field types normally. On phones, turning it on keeps the system keyboard closed and you tap the on-screen keys.

| Keys | Insert |
|---|---|
| Q W E R T Y U I | dha dhin ge ghe tu tin ta na |
| A L D F G H J K | ti te re ra ke fngke de kre |
| S | `S` rest |
| `[` `]` | brackets |
| `\` or `\|` | vibhag bar |
| 1–6 | compound suggestions |
| Space / Enter | space / load into grid |

`Te` moves from S to L so that S can be the rest. Compound buttons insert the spelled-out form (for example `[ti ra ke te]`), so the instructor learns how they are built.

With the switch off and no field focused, Space starts and stops playback, as today.

## 11. Design, themes and accessibility

`DESIGN.md` values become CSS variables with role names, and components use only those. Inter font, bundled. Radius, spacing, type scale and shadow are the same in both themes.

| Role | Light | Dark |
|---|---|---|
| Page | `#fffdf8` | `#090909` |
| Card | `#fff8ec` | `#191412` |
| Text | `#241b18` | `#fff8ec` |
| Secondary text | `#756761` | `#b9aaa3` |
| Accent | `#8b3729` | `#e58f7b` |
| Text on accent | `#ffffff` | `#090909` |

The dark column is derived from `DESIGN.md`: its black surfaces and cream and brown hues, with the maroon lightened because `#8b3729` on black is only 2.54:1. All text pairs above measure at least 5.1:1, which passes WCAG 2.2 AA. Borders, focus ring, current-cell and error colors are set and checked the same way in phase 1.

The theme follows the device setting at first. The header switch overrides it and the choice is remembered.

Every control gets default, hover, focus-visible, active, disabled, loading and error states. Everything works by keyboard, touch targets are at least 24 px, and playback position is not shown by color alone.

## 12. Code layout

```
assets/            tabla-v1, harmonium-v1 (existing), presets/, lehras/
src/domain/        taals, notation parser, composition schema, sam landing
src/audio/         clock, scheduler, tabla voice, harmonium voice, sample loader
src/store/         transport, editor, library (localStorage)
src/components/    Header, Transport, Grid, SectionEditor, BolKeyboard, Library
src/pages/         Landing, Instructor, Student
```

`domain` and `audio` contain no React, so a backend later replaces only the library store.

## 13. Build phases

| # | Phase | Done when |
|---|---|---|
| 1 | Project setup, design tokens for both themes, header and routes | Both pages load from a static build |
| 2 | Taals, notation parser, schema (tests first) | All your example strings parse to the right boxes |
| 3 | Clock and tabla playback, transport | Theka plays; BPM and lay change live |
| 4 | Grid, highlight, auto-scroll, fixed bars | A long kayda stays visible while playing |
| 5 | Section editor, add/remove, bol keyboard | A kayda can be written by laptop keys and by touch |
| 6 | Save, rename, duplicate, delete, import, export | Survives reload; export then import is identical |
| 7 | Lehra and sync | Stays aligned through BPM changes and late start |
| 8 | Student page and default presets | No editing or JSON controls reachable |
| 9 | Mobile, accessibility, browser checks | Chrome, Edge, Firefox, Safari, Android, iOS |

**Testing:** unit tests for the parser, sam landing, schema and clock math; Playwright for save, import and student restrictions; listening tests by you for sound and sync.

## 14. Decisions from your answers (2026-12-28)

1. **Lehras:** no notation available, so I draft simple ones for later checking.
2. **Missing bols:** tirakita kayda, rela and chakradhar ship as empty templates. You fill them on the instructor page and export them into `assets/presets/`.
3. **Theme:** light and dark, both mapped from `DESIGN.md`.
4. **Sharing:** same-browser saving is accepted. A backend comes later.

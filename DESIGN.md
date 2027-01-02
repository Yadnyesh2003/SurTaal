# SurTaal — Design System & UI Implementation Guide

**Status:** Approved design direction  
**Product:** SurTaal — Indian Classical Music Accompaniment & Tabla Practice  
**Product surface:** Responsive web application (landing, instructor workspace, student practice workspace)  
**Primary references:** SurTaal technical spec, implementation plan, and README supplied with this task.

---

## 1. Context and goals

### Design intent

Build a sleek, modern SurTaal practice instrument using **Design 2's Inter typography and the modern studio palette of section 3.2**, while retaining **Design 1's structured, compact, card-based grid layout and the exact practice-workspace hierarchy defined in the SurTaal specification**.

SurTaal is a tabla practice application, not a marketing-only website. The interface must prioritize reading bols, understanding taal structure, controlling playback, and editing compositions. Visual polish must never reduce the clarity or usable area of the bol grid.

### Product goals

1. Make the current taal, composition, playback state, and practice position immediately understandable.
2. Keep transport controls consistently available while the user follows a long composition.
3. Present Mukh, Dohra, Palta, Tihai, Theka, Variation, Lead-in, and Chakradhar content as clear, independently understandable sections.
4. Give instructors a capable notation and composition workflow without exposing editing controls to students.
5. Make the student experience focused: choose a composition, play, follow the active matra, and practise.
6. Support light and dark themes with the same layout, spacing, typography, and component geometry.
7. Use relevant imagery selectively to establish the musical identity of SurTaal, not as decoration inside dense practice controls.

### Source-of-truth product constraints

The design must preserve these existing product decisions:

- Product name is **SurTaal**. The name TaalMala must not appear in the UI.
- The application is frontend-only and static for the current release. Do not imply that accounts, server persistence, cross-device sharing, or real access control exist.
- Routes are the landing page, `#/instructor`, and `#/student`.
- Instructor and student pages share playback capability. Only the instructor can create, edit, rename, delete, import, export, and use the bol editor/keyboard.
- Default presets are read-only. An instructor duplicates a preset before editing.
- Instructor-saved items are stored in the current browser's `localStorage`; they are not automatically shared to another device.
- Existing tabla and harmonium audio assets must not be moved, renamed, or edited.
- The notation text is the source of truth; the grid is parsed from it. Editing a grid cell must update the notation.
- The tabla and harmonium lehra share one matra clock. The UI must not suggest that the two are independently timed.
- Lehra presets currently carry a draft designation until checked by a musician. Do not present draft lehras as verified traditional compositions.
- Do not add backend, login, sharing, Python export, asset loader, or Tihaai Check functionality as part of this design pass.

---

## 2. Visual direction

### 2.1 Design 2 visual identity

Use the "modern studio" palette:

- Dark theme: obsidian page, charcoal-indigo cards, tabla-amber accent.
- Light theme: clean off-white page, white cards, rich amber accent.
- Vermilion marks sam, amber marks taali, and dashed sky blue marks khali, in both themes.
- Glow is reserved for what is sounding now, and for the landing picture.

The result should feel like a contemporary music practice tool with subtle Indian classical character—not a festival poster, ornate traditional theme, or generic SaaS dashboard.

### 2.2 Design 1 layout and structure

Use a structured, information-dense layout:

- Fixed application header.
- Fixed transport bar directly below the header on desktop.
- Main content in a centered, responsive workspace.
- Library and composition actions in a distinct toolbar.
- Composition content divided into stacked section cards.
- Each section contains its title, contextual actions, and a clearly grouped bol grid.
- Vibhag boundaries and sam / taali / khali markers must be visually explicit.
- Instructor notation editor and bol keyboard must be integrated into the relevant section workflow.
- On narrow screens, the transport collapses and the bol grid adapts to one vibhag per row.

Do not copy visual styling from the legacy `player.html`.

### 2.3 Overall aesthetic

The UI should be:

- Sleek and modern, with calm surfaces and deliberate spacing.
- Content-first, with the bol grid receiving the strongest visual priority.
- Energetic rather than sterile: dark studio surfaces with amber light.
- Consistent: use semantic tokens for every color, spacing, radius, typography, border, and shadow.
- Restrained: use gradients, glass effects, glow, ornament, and animation only when they improve hierarchy or feedback.
- Responsive without turning the desktop interface into a completely different product on mobile.

Avoid excessive rounded pills, giant hero typography, decorative background patterns behind notation, and large imagery inside the active practice workspace.

---

## 3. Design tokens and foundations

All raw color values must live in `src/styles/tokens.css`. Components and CSS Modules must use semantic CSS variables only. Do not introduce raw hex values in component styles.

### 3.1 Typography

**Primary family:** Inter  
**Font stack:** `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`

Bundle Inter using the existing `@fontsource-variable/inter` dependency. Do not depend on a remote font request at runtime.

Use a readable scale. The values below preserve Design 2's Inter identity while correcting its undersized heading scale for an application with dense notation and controls.

| Token | Size | Weight | Intended use |
|---|---:|---:|---|
| `--font-xs` | 0.75rem / 12px | 500 | Hints, metadata, compact labels |
| `--font-sm` | 0.875rem / 14px | 400–500 | Secondary labels, helper text |
| `--font-md` | 1rem / 16px | 400 | Body copy and default controls |
| `--font-lg` | 1.125rem / 18px | 500–600 | Card headings, toolbar labels |
| `--font-xl` | 1.25rem / 20px | 600 | Page subsection headings |
| `--font-2xl` | 1.5rem / 24px | 600 | Page headings |
| `--font-3xl` | 1.875rem / 30px | 650–700 | Landing-page hero heading only |
| `--font-4xl` | 2.25rem / 36px | 700 | Optional landing-page display heading |

Base body line-height must be 1.5 (24px at 16px). Compact controls may use 1.25–1.4 where needed. Do not use a 13px line-height for 13px body text; it is too compressed for readable application content.

Typography rules:

- Use sentence case for headings and controls.
- Use tabular numerals for BPM, matra, avartan, and numeric readouts.
- Bol labels must remain highly legible and must not be rendered in a condensed or decorative font.
- Use a separate Devanagari-capable fallback when multilingual text is introduced: `Noto Sans Devanagari, Mangal, sans-serif`.
- Avoid using weight alone to communicate playback state or section type.

### 3.2 Color tokens

The following values define the intended Design 2 identity and the approved SurTaal light/dark mapping. Keep them centralized in `tokens.css`.

#### Light theme

| Semantic token | Value | Usage |
|---|---|---|
| `--page` | `#f8f9fa` | Main application background |
| `--card` | `#ffffff` | Cards, panels, raised content |
| `--pad` | `#ffffff` | Matra pads and secondary buttons |
| `--text` | `#14161d` | Primary text |
| `--text-muted` | `#566072` | Secondary text and supporting labels |
| `--accent` | `#d97706` | Accent fills: primary actions, selected states, taali marker |
| `--accent-text` | `#b45309` | Accent used as text or icon: links, wordmark |
| `--on-accent` | `#0d0e12` | Text/icons on accent fills |
| `--sam` | `#dc2626` | Sam marker |
| `--on-sam` | `#ffffff` | Text on the sam marker |
| `--khali` | `#0284c7` | Khali marker (always with a dashed line) |
| `--border` | `#e2e8f0` | Subtle card and section borders |
| `--control-border` | `#7b8698` | Input and control boundaries |
| `--focus` | `#b45309` | Keyboard focus indicator |
| `--error` | `#b91c1c` | Error text, icons, and error borders |
| `--on-error` | `#ffffff` | Text on error fills |
| `--success` | `#15703d` | Confirmed success feedback |
| `--warning` | `#92500a` | Draft and caution status |
| `--active-cell` | `#fef3c7` | Active matra background |
| `--active-cell-outline` | `#b45309` | Active matra outline |
| `--muted-cell` | `#f1f4f8` | Rest / neutral grid cell |

#### Dark theme (the standout look)

| Semantic token | Value | Usage |
|---|---|---|
| `--page` | `#0d0e12` | Main application background |
| `--card` | `#171923` | Cards, panels, raised content |
| `--pad` | `#1f2230` | Matra pads and secondary buttons |
| `--text` | `#f8fafc` | Primary text |
| `--text-muted` | `#a3abbf` | Secondary text and supporting labels |
| `--accent` | `#f59e0b` | Accent fills: primary actions, selected states, taali marker |
| `--accent-text` | `#f59e0b` | Accent used as text or icon: links, wordmark |
| `--on-accent` | `#0d0e12` | Text/icons on accent fills |
| `--sam` | `#ef4444` | Sam marker |
| `--on-sam` | `#0d0e12` | Text on the sam marker |
| `--khali` | `#38bdf8` | Khali marker (always with a dashed line) |
| `--border` | `#282c3a` | Subtle card and section borders |
| `--control-border` | `#6f7891` | Input and control boundaries |
| `--focus` | `#fbbf24` | Keyboard focus indicator |
| `--error` | `#f87171` | Error text, icons, and error borders |
| `--on-error` | `#0d0e12` | Text on error fills |
| `--success` | `#4ade80` | Confirmed success feedback |
| `--warning` | `#fbbf24` | Draft and caution status |
| `--active-cell` | `#46300b` | Active matra background |
| `--active-cell-outline` | `#f59e0b` | Active matra outline |
| `--muted-cell` | `#12141b` | Rest / neutral grid cell |

`--accent` is for fills and markers only. In the light theme it is too pale for text, so text and icons use `--accent-text`. `--active-glow` is the soft light around what is sounding, `--hero-glow` the light behind the landing picture.

**Contrast requirement:** The approved text pairings must meet WCAG 2.2 AA (4.5:1 for normal text and 3:1 for large text and non-text UI boundaries). Recalculate contrast whenever a token changes. Do not assume that a visually similar tint has the same contrast. Active-cell text must remain readable in both themes. The active state must use more than color alone: add an outline and a non-color cue such as a clear active marker or accessible state.

The `--success`, `--warning`, `--active-cell`, `--active-cell-outline`, and `--muted-cell` values are semantic additions for the application. Verify their contrast and adjust them in `tokens.css` if automated tests fail.

### 3.3 Spacing

Use this shared scale. Values are intentionally compact enough for a practice workspace while retaining readable separation.

| Token | Value |
|---|---:|
| `--space-1` | 4px |
| `--space-2` | 6px |
| `--space-3` | 8px |
| `--space-4` | 10px |
| `--space-5` | 12px |
| `--space-6` | 14px |
| `--space-7` | 16px |
| `--space-8` | 20px |
| `--space-9` | 24px |
| `--space-10` | 32px |
| `--space-11` | 40px |
| `--space-12` | 48px |

Use the scale consistently. Do not create one-off spacing values for individual components. If a new spacing need recurs, extend the token scale deliberately.

### 3.4 Radius and elevation

| Token | Value | Usage |
|---|---:|---|
| `--radius-xs` | 8px | Small controls, compact chips |
| `--radius-sm` | 12px | Inputs and buttons |
| `--radius-md` | 16px | Section cards and panels |
| `--radius-lg` | 24px | Landing-page feature panels |
| `--radius-pill` | 999px | Status tags and genuinely pill-shaped controls |

Use soft, low-contrast elevation. Avoid heavy drop shadows on every card.

- `--shadow-1`: subtle shadow for floating menus and raised panels.
- `--shadow-2`: stronger shadow only for dialogs and the mobile bol keyboard drawer.

Cards should primarily be distinguished by surface color and border, not by stacked shadows.

### 3.5 Layout dimensions and breakpoints

- Application content max-width: 1440px.
- Main workspace horizontal padding: 24px desktop, 16px tablet, 12px small mobile.
- Header height: approximately 56–64px.
- Desktop transport sits directly below the fixed header.
- The transport's total height must remain compact enough to preserve practice space.
- Main content must account for the combined fixed header and transport height using layout variables or measured offsets; do not hardcode an assumed offset into individual sections.
- Primary responsive breakpoints: 1024px, 768px, and 640px. Add a narrower 375px and 320px QA viewport.

The desktop transport may wrap into multiple compact rows. At widths below 640px, it must collapse to Play, Stop, and BPM with the remaining controls in the **Mixer** drawer. At 375×812, the transport must occupy no more than 25% of viewport height.

---

## 4. Page structure and layout

### 4.1 Application shell

The application shell must preserve this hierarchy:

1. Fixed header.
2. Fixed transport bar directly below the header.
3. Main workspace.
4. Library toolbar.
5. Composition section cards.
6. Optional instructor editor controls and docked bol keyboard.

The header must show:

- SurTaal wordmark/name.
- Current page context: Instructor or Student.
- Current composition name when one is selected.
- Light/dark theme switch.

The header must not become a large marketing navigation bar inside the practice pages.

### 4.2 Landing page

The landing page is a compact product entry point, not a long marketing funnel.

It should contain:

- A clear SurTaal identity and one-sentence explanation: practice tabla compositions with a synchronized harmonium lehra.
- Two prominent destination cards: **Instructor workspace** and **Student practice**.
- A small number of product benefits: structured bol grids, synchronized tabla and lehra, and reusable compositions.
- One relevant musical visual (see Image and asset direction). The image must not compete with the two primary actions.
- A clear note that saved instructor items are currently stored in the same browser, if the landing page describes saving or sharing.

Avoid invented claims such as cloud sync, collaboration, account security, or a library shared across devices.

### 4.3 Instructor and student workspace

Desktop layout:

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Fixed header: SurTaal · Instructor / Student · Composition · Theme  │
├─────────────────────────────────────────────────────────────────────┤
│ Fixed transport: Play/Pause · [Tabla|Lehra|Both] · Stop · position · │
│ BPM · Mixer / presets · Taal · Lay · beat strip                     │
└─────────────────────────────────────────────────────────────────────┘
  Main workspace
  ┌─────────────────────────────────────────────────────────────────┐
  │ Library: Defaults | My saved       New  Save  Rename  More       │
  └─────────────────────────────────────────────────────────────────┘
  ┌─────────────────────────────────────────────────────────────────┐
  │ Mukh                                             Loop             │
  │ [X dha] [dha] [ti] [te] | [2 dha] [dha] [tin] [na] ...            │
  └─────────────────────────────────────────────────────────────────┘
  ┌─────────────────────────────────────────────────────────────────┐
  │ Dohra                                            Loop             │
  │ [ ... grouped bol cells ... ]                                    │
  └─────────────────────────────────────────────────────────────────┘
  ┌─────────────────────────────────────────────────────────────────┐
  │ Palta 1                                          Loop             │
  │ [ ... grouped bol cells ... ]                     + Add palta     │
  └─────────────────────────────────────────────────────────────────┘
  └─────────────────────────────────────────────────────────────────┘
  │ Tihai 1                                          Loop             │
  │ [ ... grouped bol cells ... ]                                    │
  └─────────────────────────────────────────────────────────────────┘

  Instructor only: notation input · Bol keyboard switch · Load bols into grid
```

The diagram is a hierarchy guide, not a requirement to force all controls into one horizontal line.

### 4.4 Transport bar

The transport bar is fixed under the header on desktop and must remain visible while the user scrolls the composition.

Desktop controls, in priority order:

1. One round Play/Pause button, a Tabla | Lehra | Both choice, and Stop. Space does what the round button does.
2. Large Avartan, Matra, Lay, and BPM readouts. The BPM readout is the number field itself.
3. BPM slider.
4. Vilambit, Madhya, Drut, Ati drut presets.
5. Taal and lay mode.
6. The beat strip: one dot for each matra, grouped by vibhag, with sam highlighted.
7. Behind the **Mixer** button: avartans-per-lay, Sur, lehra, Sa, tabla volume, and lehra volume.

Pause keeps the place in the piece. Stop goes back to the start.

The interface must preserve the specified values and behavior:

- BPM range: 20–300.
- BPM presets: Vilambit 40, Madhya 80, Drut 160, Ati drut 240.
- Lay options include 1x, 2x, 4x and the supported automatic modes.
- The tabla and lehra toggles must not restart playback when toggled during a running session.
- Lehra is unavailable when no compatible lehra exists for the selected taal.
- Playback loading, sample-load failure, and empty composition states must be visible and understandable.
- Space toggles playback only when focus is not inside a field, button, or dialog.

On mobile:

- Keep Play, Stop, and BPM visible.
- Put remaining transport settings in the **Mixer** drawer.
- The drawer must be keyboard accessible and scroll independently if its contents exceed the viewport.
- Do not allow the transport to obscure the active bol row.

### 4.5 Library toolbar

The library toolbar must visually separate selection from composition actions.

- Group default presets and instructor-saved items.
- Clearly mark presets as read-only.
- Use explicit actions: New, Save, Rename, Duplicate, Delete, Import, Export.
- Hide actions that are not available to the current role rather than showing disabled controls without explanation.
- Students must not see editing, JSON, or destructive actions.
- If there are no saved items, show a concise empty state and a clear next action for the instructor.
- If an instructor has unsaved changes, changing composition, creating a new item, or importing must invoke the specified Save / Discard / Cancel confirmation flow.

### 4.6 Composition section cards

Each section card must contain:

- Section title and type context.
- Optional loop action.
- Bol grid.
- Instructor-only edit affordances.
- Tihai / Chakradhar landing label when applicable.
- A clear empty state when the section has no bols.

The section card must not visually overwhelm the grid. Use a subtle border, raised surface, consistent radius, and compact header.

Section names must follow the composition structure in the spec. Do not invent new composition types or change minimum / maximum section rules.

### 4.7 Bol grid

The bol grid is the core product interface and must receive the highest visual priority in the practice workspace.

- One cell represents one matra.
- Vibhag boundaries must be visually distinct.
- Sam, taali, and khali markers must be visible and consistently positioned.
- Each matra is a pad: its number small and muted at the top left, its bol large and centered.
- Bols sharing one beat (for example `[dha dha]`) must remain within one cell, as one pill each in playing order.
- A rest (`S`) must be distinguishable from an empty/unwritten cell.
- Empty sections must display **No bols yet** rather than a blank unexplained area.
- A chakradhar must show all three repeats and identify the sam landing.
- Long compositions must wrap into rows without losing the relationship between rows and vibhags.
- On screens below 640px, each row must show one vibhag.
- The active cell must use accent fill, a strong outline, a soft glow, and an additional visual cue. It grows slightly (1.04) unless reduced motion is preferred. Do not rely on color alone.
- Active-row auto-scroll must place the row below the fixed bars.
- Manual wheel, touch, or paging-key scroll pauses following and reveals a **Follow** action.
- Reduced-motion preferences disable smooth scrolling.

Cell sizing must prioritize readable bols. Do not shrink cells until text becomes illegible to fit an entire long composition on one line. Horizontal overflow may be contained within a grid region when necessary, but the page itself must not scroll sideways.

### 4.8 Instructor notation editor

- Place the notation input with the section it edits.
- Include a concise notation hint.
- Provide a **Load bols into grid** action.
- Keep parser errors and warnings adjacent to the input, with position information where available.
- Loading invalid notation must preserve the previous valid grid.
- Warnings may load when the parser permits them; errors must not silently replace the valid grid.
- Editing one cell must update the notation source of truth.
- Presets must show **Duplicate to edit** and must not expose active editing controls.
- Confirm before replacing a filled dohra with **Draft from mukh**.

### 4.9 Lehra editor

- Instructor-only, on its own page behind the **Compositions | Lehras** tabs. Students only choose and play.
- Order: transport, library, lehra grid with its notation, harmonium.
- The lehra grid uses the same pads and vibhag headings as the bol grid.
- Harmonium keys are ivory and black in both themes, and light up in the accent color while held. Each shows its swara and laptop key.
- Below 800px the keys scroll sideways inside their card, with buttons for the lower, middle and upper octave.
- A **Harmonium | Keyboard** switch shows the same keys as plain buttons by octave, like the bol keyboard. Both write into the grid at once.
- **Full screen** covers the page with the keys, which take at least 60% of the height. Read-only lehras show the keys and **Exit** alone. While editing, one row of tools and one row with the status and the notation stay above them.
- In full screen the key modes are one menu, tools become icons when the row is narrow, and Play sounds the lehra with the tabla. Keyboard mode has one octave in each row, and its buttons act on touch.
- On phones full screen is in landscape. Where the browser cannot turn the screen, the view turns itself.
- Recording must say in words whether it is counting in or recording. Undo must bring back what was there before.

### 4.10 Bol keyboard

- The bol keyboard is instructor-only.
- It must support Write + Play, Write only, and Play only modes.
- Its on-screen keys must preserve the current text caret.
- On mobile, enabling the bol keyboard must prevent the system keyboard from opening for the notation field, as specified.
- Dock the keyboard at the bottom when enabled; the page must receive matching bottom padding so content is not obscured.
- The keyboard panel must scroll internally on small screens.
- When no input is selected, show **Choose a line to write in**.
- Physical keyboard shortcuts must not break Tab navigation, arrow keys, Ctrl/Cmd shortcuts, or normal text editing when the bol keyboard is off.

---

## 5. Component-level rules

Every interactive component must define and implement the relevant states: **default, hover, focus-visible, active, disabled, loading, and error**. A state may be omitted only when it genuinely cannot occur; do not create fake loading or error visuals for static elements.

### 5.1 Buttons

Variants:

- Primary: high-priority action such as Play, Save, or Load bols into grid.
- Secondary: normal actions such as Duplicate or New.
- Tertiary / ghost: low-emphasis actions such as section-level options.
- Destructive: Delete and other irreversible actions.

Rules:

- Button labels must describe the action.
- Icon-only buttons require accessible names and tooltips where appropriate.
- Primary action must be visually distinct without using oversized dimensions.
- Destructive actions require confirmation.
- Loading buttons must prevent duplicate submission and expose a readable loading label or status.
- Disabled buttons must remain legible and must not appear interactive.

Keyboard, pointer, and touch:

- Native button semantics.
- Enter and Space activate.
- Pointer hover may change surface or border, but must not be the only feedback.
- Touch target must be at least 24×24 CSS px; aim for 40–44px for frequently used controls.

### 5.2 Inputs, selects, and sliders

- Every input must have a persistent visible label or programmatic accessible name.
- Menus are native selects with the `field` class. They stay narrow, and open as a list of at most 264px that scrolls inside. Browsers that cannot style the list show their own.
- Placeholder text must not be the only label.
- Numeric BPM and matra inputs must validate and explain invalid values.
- Slider values must be available to screen readers and must be adjustable by keyboard.
- The BPM slider and numeric field must stay synchronized.
- Error text must be associated with its input.
- Focus border and focus ring must remain visible in both themes.
- On mobile, controls must not be so tightly packed that adjacent controls are difficult to operate.

### 5.3 Transport controls

- Play/Pause, Tabla, Lehra, Both, and Stop must have clear labels and distinguishable states.
- Active playback state must not be indicated by color alone; include text, icon state, or `aria-pressed`.
- The Avartan, Matra, and Lay readouts must use tabular numerals.
- Rapid BPM changes must not cause visual flicker or misleading readouts.
- Loading samples must communicate what is loading.
- A failed harmonium load must provide Retry and must not stop otherwise-working tabla playback.
- Playing an empty composition must show **This item has no bols yet.** and must not appear to start.

### 5.4 Section cards and loop controls

- Cards use the shared surface, border, radius, and spacing tokens.
- Section titles must be semantic headings in a logical hierarchy.
- Loop state must be announced accessibly.
- Loop controls must have explicit labels, not ambiguous icons.
- Section add/remove controls must follow the composition structure's rules.
- Long section titles must wrap or truncate with an accessible full label; they must not overlap actions.

### 5.5 Dialogs and toasts

- Use the shared Dialog and Toast patterns.
- Do not use browser `alert`, `confirm`, or `prompt`.
- Dialogs must trap focus, close with Escape when safe, and return focus to the invoking control.
- Destructive confirmation must name the item being deleted.
- Unsaved-change confirmation must offer Save, Discard, and Cancel.
- Toasts must be announced through an appropriate live region and remain visible long enough to be read.
- Errors must not be communicated only through transient toast messages; persistent input errors must remain adjacent to the relevant field.

### 5.6 Theme switch

- Offer explicit Light / Dark accessible naming.
- First visit follows the device color-scheme preference.
- A user override is remembered under the existing `surtaal.theme` key.
- Switching theme must not change layout, spacing, typography, component geometry, or interaction behavior.
- All states and borders must remain legible after switching.

### 5.7 Navigation and role context

- Instructor and Student navigation must be clear at all widths.
- Current page must be programmatically identified.
- Do not imply that these are secure roles or authenticated permissions; they are separate demo workspaces in the current frontend-only product.
- Student UI must not expose instructor-only actions through hidden menus, keyboard shortcuts, or responsive drawers.

---

## 6. Image and asset direction

The AI implementation agent should add appropriate visual assets to SurTaal where they materially improve the experience. Images must be relevant, high quality, optimized, and consistent with the warm visual identity.

### 6.1 Where imagery belongs

Use imagery selectively:

1. **Landing page:** one strong hero visual or a restrained image composition that communicates Indian classical music practice—such as a tabla and harmonium in a calm, contemporary practice setting.
2. **Landing feature cards (optional):** small, consistent visuals only if they improve comprehension of the feature. Prefer simple icons when an image would add noise.
3. **Empty states (optional):** a small, low-contrast illustration for an empty library or first composition state. Keep the action and explanatory text dominant.

### 6.2 Where imagery must not be used

- Do not place large decorative images in the transport bar.
- Do not place images behind bol notation or active matra cells.
- Do not add thumbnails to every composition section.
- Do not use stock-photo collages, generic corporate team imagery, unrelated music equipment, or ornamental backgrounds that reduce contrast.
- Do not use imagery as a substitute for clear icons, labels, or state indicators.

### 6.3 Asset quality and implementation requirements

- Prefer original, generated, or properly licensed imagery. Do not use copyrighted artist photography, album art, or branded assets without permission.
- Visuals should feel authentic and respectful to Indian classical music; avoid inaccurate instruments, distorted tabla construction, or culturally mismatched props.
- Use the same warm lighting and restrained color treatment across all added images.
- Images must be responsive, have appropriate `object-fit`, and not cause layout shift. Reserve aspect ratio or dimensions before load.
- Provide descriptive alt text for informative images. Use empty alt text for purely decorative images.
- Optimize assets for web delivery (appropriate dimensions, modern format such as WebP/AVIF where supported, and compressed file size).
- Store assets in the project's existing public/assets convention or an explicitly documented image directory. Do not move or modify the existing `assets/tabla-v1` or `assets/harmonium-v1` audio assets.
- Do not introduce a runtime image service or asset loader; this is outside the approved scope.
- If the agent generates an image, it must inspect the result for visual artifacts and verify that the instruments and hands are anatomically and structurally plausible.
- The agent must document each added asset's purpose, source/license, and location in the implementation summary.

### 6.4 Suggested image art direction

**Landing visual:** editorial-quality still life or realistic photographic scene with a tabla pair and harmonium in a warm, uncluttered practice room. Soft natural side lighting, deep brown wood, muted ivory textiles, subtle maroon accents, generous negative space, no visible logos, no text baked into the image. Use a wide crop suitable for a landing-page panel.

**Empty-state illustration:** minimal line illustration of a tabla / rhythmic motif, using the semantic accent and muted surface colors. Keep it small and secondary.

Do not add an image merely to fill space. If the landing layout works better with a typographic treatment and one small instrument image, prefer that over a large generic hero.

---

## 7. Responsive behavior and edge cases

### Desktop (1024px and above)

- Fixed header and transport.
- Full transport controls available without horizontal page overflow.
- Bol grids show as many complete vibhag groups as fit while preserving cell readability.
- Library actions remain visible and grouped.
- Section cards use consistent vertical rhythm.

### Tablet (640px–1023px)

- Transport may wrap into two compact rows.
- Library actions may move into an overflow menu, but common actions must remain discoverable.
- Bol grids may scroll horizontally within their own container if required.
- Section headings and actions must wrap without collision.

### Mobile (below 640px)

- Transport reduces to Play, Stop, and BPM; other settings are in the Mixer.
- One vibhag per grid row.
- Section cards use compact padding.
- Bol keyboard docks at the bottom and scrolls internally.
- No horizontal page scroll at 320px width.
- The active row must remain visible below fixed bars.
- Dialogs must fit within the viewport and scroll internally when necessary.
- Touch targets must be at least 24×24 CSS px, with 40–44px preferred for primary controls.

### Long content and overflow

- Long composition names must wrap or truncate safely without overlapping transport controls.
- Long section names must not push loop or edit controls off-screen.
- Long notation input must scroll internally and preserve the caret.
- Large compositions must remain navigable; active-row following must not jump unpredictably.
- The grid must preserve vibhag grouping across wrapped rows.
- Dialogs, drawers, menus, and the bol keyboard must have bounded height and internal scrolling.
- The page must never develop unintended horizontal overflow.

### Empty and failure states

Provide clear states for:

- No composition selected.
- No saved instructor items.
- Empty template / section with no bols.
- Invalid notation.
- Unknown bol.
- Unclosed or nested bracket.
- Vibhag beat-count warning.
- Failed localStorage write.
- Corrupt saved data.
- Import validation failure.
- Tabla or harmonium sample loading.
- Harmonium sample failure with Retry.
- Preset opened in read-only mode.
- Saved item removed in another tab.
- Unsaved changes when navigating away or opening another item.

Use the exact product messages in the specification where they are defined. Do not silently discard work or imply a save succeeded when it failed.

---

## 8. Accessibility requirements and testable acceptance criteria

Target **WCAG 2.2 AA**.

### Keyboard

- Every interactive element must be reachable and operable using the keyboard.
- Tab order must follow visual and semantic order.
- Focus-visible indicators must be present, clearly visible, and not clipped by card or drawer overflow.
- Enter and Space must activate buttons and appropriate controls.
- Escape must close dismissible dialogs and drawers when safe.
- Grid-cell editing must support the documented Enter-to-save and Escape-to-cancel behavior.
- The bol keyboard must not intercept Tab, arrow keys, Ctrl/Cmd shortcuts, or normal text editing.
- Space playback shortcut must not fire while an input, button, or dialog has focus.

### Screen readers and semantics

- Use semantic landmarks: header, navigation, main, and section.
- Use a logical heading hierarchy.
- Every control must have an accessible name.
- Icon-only controls must include accessible labels.
- Grid cells must expose useful names, such as **Matra 3, ti**.
- Active playback position must be programmatically exposed without announcing every animation frame excessively.
- Playback state, loop state, loading state, and errors must be announced appropriately.
- Do not rely on color alone for sam, taali, khali, active playback, errors, or disabled state.
- Decorative images must have empty alt text; informative images must have meaningful alt text.

### Contrast and visual access

- Normal text contrast must be at least 4.5:1.
- Large text contrast must be at least 3:1.
- Essential UI boundaries and state indicators must meet 3:1 against adjacent colors.
- Focus indicators must be visible in both themes.
- The active cell must remain identifiable for users with color-vision deficiencies.
- Text must remain usable at 200% zoom without loss of functionality.
- Respect `prefers-reduced-motion`.

### Touch and target size

- All controls must be at least 24×24 CSS px.
- Frequently used controls should target 40–44px.
- Touch interactions must not depend on hover.
- The bol keyboard must preserve caret position when a key is tapped.
- Manual touch scrolling must pause auto-follow and reveal the Follow action.

### Automated acceptance checks

The implementation must include tests that verify:

1. Both themes meet the specified contrast thresholds for text, muted text, accent, error, control borders, and focus indicators on page and card surfaces.
2. No axe accessibility violations on landing, instructor, and student pages in both themes at desktop and 375px mobile widths.
3. No horizontal page overflow at 320px.
4. Transport occupies no more than 25% of a 375×812 viewport.
5. Keyboard focus is visible on every interactive component.
6. Student pages do not render instructor-only controls.
7. Dialog focus is trapped and returned to the invoking element.
8. Active playback state is not communicated by color alone.
9. Reduced-motion preference disables smooth auto-scroll.
10. All images have appropriate alt behavior and reserved dimensions/aspect ratios.

---

## 9. Content and tone standards

Use concise, confident, musician-friendly language. The UI should be clear to a learner without assuming specialist software knowledge.

### Naming and labels

Use the product's established terminology:

- Taal
- Matra
- Vibhag
- Avartan
- Sam
- Taali
- Khali
- Mukh
- Dohra
- Palta
- Tihai
- Chakradhar
- Theka
- Lehra
- Sur
- Sa
- Lay

Do not rename these concepts to generic terms such as "track", "measure", or "playlist".

### Action labels

Prefer explicit labels:

- **Play** / **Pause**
- **Play Lehra**
- **Play Both**
- **Stop**
- **Load bols into grid**
- **Duplicate to edit**
- **Draft from mukh**
- **Add palta**
- **Add tihai**
- **Choose a line to write in**
- **This item has no bols yet.**
- **Follow**

Avoid vague labels such as "Go", "Do it", "Manage", or unlabeled icon buttons.

### Feedback examples

- Empty section: **No bols yet**
- Empty composition playback: **This item has no bols yet.**
- Preset editing: **Duplicate to edit**
- Sample loading: **Loading tabla samples…**
- Lehra failure: **Lehra could not be loaded. Retry.**
- Removed saved item: **This item was removed by the instructor.**
- Unsaved changes: explain that the current changes have not been saved and offer **Save**, **Discard**, and **Cancel**.

Do not claim that instructor items are shared across devices. Explain browser-local saving when relevant.

---

## 10. Anti-patterns and prohibited implementations

The implementation must not:

- Use raw hex colors outside `src/styles/tokens.css`.
- Use typography, color, spacing, radius, or shadow values that bypass the token system.
- Use TaalMala branding or name anywhere in the UI.
- Copy visual styling from `player.html`.
- Turn the practice workspace into a marketing dashboard.
- Hide the bol grid below oversized hero imagery or decorative content.
- Use low-contrast text, placeholder-only labels, or hidden focus indicators.
- Indicate playback, sam, taali, khali, errors, or selection by color alone.
- Add decorative imagery behind the bol grid or transport.
- Use unlicensed copyrighted images or misleading depictions of instruments.
- Add a remote image loader, backend, login, cloud sharing, or other out-of-scope features.
- Show instructor controls on the student page.
- Allow students to edit, save, import, export, rename, or delete compositions.
- Modify or delete default presets through the application.
- Silently replace a valid grid with invalid notation.
- Silently discard unsaved work or failed localStorage writes.
- Use browser alert / confirm / prompt.
- Let fixed bars cover the active grid row.
- Allow sideways page scrolling at mobile widths.
- Use animation that ignores reduced-motion preferences.
- Add one-off design exceptions to solve local layout problems when a shared token or component rule can solve them.

---

## 11. Migration notes for the current implementation

1. Keep the existing React + TypeScript + Vite + Zustand + hash-router architecture.
2. Keep domain and audio modules independent of React and the store.
3. Keep CSS variables in `src/styles/tokens.css`; component styles consume semantic variables.
4. Use Design 2's Inter family and the palette, with the light/dark role mapping in this document.
5. Preserve Design 1's card-and-grid structure and the precise screen hierarchy in the SurTaal technical spec.
6. Keep the fixed header and fixed transport behavior; do not replace them with a static marketing navigation.
7. Keep the current composition data model, notation parser, section rules, shared audio clock, and localStorage behavior.
8. Keep the existing audio assets untouched.
9. Add only the image assets justified by Section 6. Do not add an image loader or runtime dependency.
10. Update screenshots and visual regression references only after the token and layout changes are complete.
11. Run unit tests, build, E2E, and accessibility checks after migration.

---

## 12. QA checklist

### Visual system

- [ ] Inter is bundled and applied consistently.
- [ ] Light and dark themes use the approved palette.
- [ ] Theme switching changes colors only, not layout geometry.
- [ ] All component styles use semantic tokens.
- [ ] No raw hex values exist outside `tokens.css`.
- [ ] Spacing, radius, typography, and elevation use the shared scales.
- [ ] The UI feels modern and restrained rather than ornate or generic.

### Layout and workflows

- [ ] Header is fixed and displays SurTaal, page context, composition, and theme switch.
- [ ] Transport is fixed directly below the header on desktop.
- [ ] Mobile transport shows Play, Stop, BPM, and a Mixer drawer.
- [ ] Library toolbar separates preset selection from item actions.
- [ ] Composition sections render as consistent cards.
- [ ] Bol grids preserve matra cells and vibhag grouping.
- [ ] Active cell highlighting and auto-follow work without obscuring content.
- [ ] Manual scroll pauses following and reveals Follow.
- [ ] Instructor editor and bol keyboard are instructor-only.
- [ ] Student page has no editing or JSON controls.
- [ ] Empty, error, loading, and unsaved-change states are clear.

### Images and assets

- [ ] Added images directly support the SurTaal product identity.
- [ ] No decorative images reduce bol-grid readability.
- [ ] Image source/license is documented.
- [ ] Images are optimized and have reserved dimensions/aspect ratios.
- [ ] Alt text is correct for informative and decorative images.
- [ ] Existing tabla and harmonium audio assets are unchanged.

### Accessibility and responsive QA

- [ ] WCAG 2.2 AA contrast checks pass in both themes.
- [ ] All controls are keyboard operable with visible focus.
- [ ] Screen-reader names and state announcements are present.
- [ ] Touch targets are at least 24×24 CSS px.
- [ ] Reduced-motion behavior is verified.
- [ ] No horizontal page scroll at 320px.
- [ ] Transport is at most 25% of a 375×812 viewport.
- [ ] Desktop, tablet, and mobile layouts are checked in Chromium, Firefox, and WebKit.
- [ ] Automated accessibility checks pass on all routes and both themes.

### Engineering verification

- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] `npm run e2e` passes.
- [ ] Audio and synchronization behavior remain unchanged.
- [ ] No out-of-scope features have been introduced.

---

**Final design rule:** SurTaal must feel like a focused, modern Indian classical music practice instrument. The studio palette provides the atmosphere; the structured Design 1 layout keeps the practice workflow precise, readable, and fast.

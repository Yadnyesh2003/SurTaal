# TaalMala — Indian Classical Music Accompaniment

## Mission
Create implementation-ready, token-driven UI guidance for TaalMala — Indian Classical Music Accompaniment that is optimized for consistency, accessibility, and fast delivery across marketing site.

## Brand
- Product/brand: TaalMala — Indian Classical Music Accompaniment
- URL: https://www.taalmala.com/
- Audience: buyers, teams, and decision-makers
- Product surface: marketing site

## Style Foundations
- Visual style: structured, tokenized, content-first
- Main font style: `font.family.primary=Inter`, `font.family.stack=Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`, `font.size.base=16px`, `font.weight.base=400`, `font.lineHeight.base=25.6px`
- Typography scale: `font.size.xs=11.52px`, `font.size.sm=12.16px`, `font.size.md=12.8px`, `font.size.lg=13.12px`, `font.size.xl=13.44px`, `font.size.2xl=13.76px`, `font.size.3xl=14.08px`, `font.size.4xl=15.2px`
- Color palette: `color.text.primary=#241b18`, `color.text.secondary=#756761`, `color.text.tertiary=#ffffff`, `color.text.inverse=#8b3729`, `color.surface.base=#000000`, `color.surface.muted=#fffdf8`, `color.surface.raised=#fff8ec`, `color.surface.strong=#090909`
- Spacing scale: `space.1=4px`, `space.2=6.4px`, `space.3=7.2px`, `space.4=11.2px`, `space.5=11.52px`, `space.6=12px`, `space.7=12.8px`, `space.8=16px`
- Radius/shadow/motion tokens: `radius.xs=9px`, `radius.sm=24px`, `radius.md=30px`, `radius.lg=999px` | `shadow.1=rgba(103, 37, 28, 0.22) 0px 12px 34px 0px`

## Accessibility
- Target: WCAG 2.2 AA
- Keyboard-first interactions required.
- Focus-visible rules required.
- Contrast constraints required.

## Writing Tone
Concise, confident, implementation-focused.

## Rules: Do
- Use semantic tokens, not raw hex values, in component guidance.
- Every component must define states for default, hover, focus-visible, active, disabled, loading, and error.
- Component behavior should specify responsive and edge-case handling.
- Interactive components must document keyboard, pointer, and touch behavior.
- Accessibility acceptance criteria must be testable in implementation.

## Rules: Don't
- Do not allow low-contrast text or hidden focus indicators.
- Do not introduce one-off spacing or typography exceptions.
- Do not use ambiguous labels or non-descriptive actions.
- Do not ship component guidance without explicit state rules.

## Guideline Authoring Workflow
1. Restate design intent in one sentence.
2. Define foundations and semantic tokens.
3. Define component anatomy, variants, interactions, and state behavior.
4. Add accessibility acceptance criteria with pass/fail checks.
5. Add anti-patterns, migration notes, and edge-case handling.
6. End with a QA checklist.

## Required Output Structure
- Context and goals.
- Design tokens and foundations.
- Component-level rules (anatomy, variants, states, responsive behavior).
- Accessibility requirements and testable acceptance criteria.
- Content and tone standards with examples.
- Anti-patterns and prohibited implementations.
- QA checklist.

## Component Rule Expectations
- Include keyboard, pointer, and touch behavior.
- Include spacing and typography token requirements.
- Include long-content, overflow, and empty-state handling.
- Include known page component density: links (48), buttons (9), cards (9), navigation (4).

- Extraction diagnostics: Audience and product surface inference confidence is low; verify generated brand context.

## Quality Gates
- Every non-negotiable rule must use "must".
- Every recommendation should use "should".
- Every accessibility rule must be testable in implementation.
- Teams should prefer system consistency over local visual exceptions.

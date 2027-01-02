# Icon guide

Status: standing owner decision, 2027-01-02. Applies to this repository and
to every consuming build.

## Pointer

- **Primary:** Lucide — https://lucide.dev/icons/ — ISC licence (Feather-derived
  subset: MIT). Lucide is the native icon set of the shadcn-admin-kit / Atomic
  CRM stack.
- **Reserve only:** Tabler — https://tabler.io/icons — MIT licence. Use it only
  for a glyph Lucide genuinely lacks, and flag the exception in
  `fixtures/registers/assets.csv` (`iconSet=tabler`).
- Do not introduce Flowbite or any other set.
- Never copy, trace or ship Salesforce icons, tab-style motifs or any other
  proprietary artwork. Measured colours, sizes, radii and spacing remain org
  measurements; only the glyph artwork comes from the open set.

## What this repository carries

- **No icon artwork files** — no `.svg` files, no vendored SVGs, no inline icon
  sprites or path data. Chart visualisation markup in
  `src/components/analytics/WidgetRenderer.jsx` is data visualisation, not an
  icon.
- **A pointer and selection guidance** — this file.
- **A name-only icon register** — `fixtures/registers/assets.csv`, `type=icon`.
  Each row records the role, chosen set and glyph name, and where it is used.
  Icons carry no path, hash, image spec or generation prompt.
- **Licence notices** — `THIRD-PARTY-NOTICES.md` ships the ISC and MIT notices.
- **Build-time package use** — consuming builds install `lucide-react` as a
  normal dependency. `src/components/Icon.jsx` maps semantic local names to
  `lucide-react` glyph imports; `src/components/ui/icon-placeholder.tsx` also
  resolves `lucide-react`. Nothing is copied into this repository.

## Selection guidance for agents

1. Choose **one family only** — Lucide primary; Tabler only as a flagged
   exception when Lucide lacks the glyph.
2. Stay on the **24px grid** and keep stroke style consistent (Lucide default
   stroke width 2, round caps and joins). Rendered size and colour come from
   the measured layout (currently 16px currentColor where measured).
3. Pick the glyph whose **meaning matches the role** in the register; do not
   substitute by visual similarity alone.
4. Record **role**, chosen **set** and **glyph name**, and **where it is used**
   in `fixtures/registers/assets.csv`. Add the matching `ICONS` mapping in
   `src/components/Icon.jsx`.
5. Decorative icons get `aria-hidden="true"`; icon-only controls need an
   accessible name (`aria-label`). No emoji or glyph characters as icons.
6. **Never add icon SVG files, inline `<svg>` icons or copied path data.** If a
   glyph is missing, choose another Lucide glyph or propose a flagged Tabler
   exception instead.

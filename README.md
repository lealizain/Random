# Stethoscope Income

A static website with two halves:

- **Pay atlas** — what every internal medicine subspecialty earns in the United States: by subspecialty,
  across 60 metro areas, in the urban core, suburbs and rural areas, and in private practice versus
  public (government) employment.
- **Fellowship match**: how hard each internal medicine fellowship was to match into in the 2025 and 2026 NRMP matches, split by MD, DO and IMG applicants.
- **Journal** — a running log of a money-making journey in medicine, with the logged figures charted over time.

There is no build step and no dependency.

## Pages

| Section | What it shows |
|---|---|
| Pay index | All 24 paths as bars drawn to scale, headline figures, a sample result sheet, top and bottom metros |
| Explorer | Pick a specialty and metro; price cards for city / suburb / rural, private and public employers, plus the pay range of every path in that market |
| Paths | A card per subspecialty: pay, modeled range, training length, what the field does |
| Cities | Map and ranking of average physician pay in 60 metros |
| Employers | All 11 practice settings, and private-vs-public pay per path |
| Fellowship match | NRMP internal medicine fellowship results for the 2025 and 2026 matches: match rate by fellowship, MD, DO and IMG results, who filled the spots, year-over-year changes, pay against difficulty, and a sortable table of every figure |
| Journal | A money log; each entry covers how it felt, the numbers, what they mean and what is next, with a chart of the logged figures and a share link per entry |
| Method | What is published, what is modeled, formulas and sources |

## Design

The site currently ships with four switchable looks so one can be chosen: Clean, Dark, Editorial and
Bright. A floating switcher at the bottom of the page sets `data-look` on `<html>`; every colour, font
and shape comes from the tokens at the top of `assets/css/styles.css`, followed by per-look overrides.
Once a look is chosen, the switcher and the three unused look blocks can be removed.

Motion (scroll reveals, growing bars, counting figures, the hero pulse line) is added only when the
visitor has not asked for reduced motion.

## Adding a journal note

Notes live in `assets/js/journal.js`, and the format is documented at the top of that file. Each note
has `felt`, `numbers`, `meaning` and `next` (how it felt, the numbers, what it means, what is next), and gets a share link of
the form `#entry-<id>`. `JOURNAL_META` in the same file fills in the byline (name, goal, date
opened). The file ships with no notes and a commented template; a note flagged `example: true`
is marked "Sample" on the site.

## Running it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly in a browser also works.

## Files

- `index.html` — markup for all sections (hash-routed single page)
- `assets/css/styles.css` — design tokens, light and dark themes, layout
- `assets/js/data.js` — specialties, practice settings, model assumptions
- `assets/js/geo.js` — metro data and simplified U.S. map paths (from us-atlas / U.S. Census Bureau)
- `assets/js/journal.js` — journal entries (edit this to post)
- `assets/js/fellowship.js`: NRMP fellowship match figures for the 2025 and 2026 matches (field order documented at the top)
- `assets/js/app.js` — charts, map, routing, tooltips

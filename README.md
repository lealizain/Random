# Stethoscope Income

A static website with two halves:

- **Pay atlas** — what every internal medicine subspecialty earns in the United States: by subspecialty,
  across 60 metro areas, in the urban core, suburbs and rural areas, and in private practice versus
  public (government) employment.
- **Journal** — a running log of a money-making journey in medicine, with the logged figures charted over time.

There is no build step and no dependency.

## Pages

| Section | What it shows |
|---|---|
| Pay index | All 24 paths as color-coded strips drawn to scale, headline figures, a sample result sheet, top and bottom metros |
| Explorer | Pick a specialty and metro; a lab-report style result sheet prices city / suburb / rural for private and public employers, with H and L flags and a reference range for every path |
| Paths | A card per subspecialty: pay, modeled range, training length, what the field does |
| Cities | Map and ranking of average physician pay in 60 metros |
| Employers | All 11 practice settings, and private-vs-public pay per path |
| Journal | A money log written as SOAP notes (Subjective, Objective, Assessment, Plan), with a flowsheet and trace of the logged figures and a share link per note |
| Method | What is published, what is modeled, formulas and sources |

## Design

The site is styled as a medical chart room: a paper ground, black form rules, six flat filing-label
colors (one per organ system), heavy condensed headlines (Archivo) and typed blue-ink values
(Courier Prime). Hatched fills always mean "estimate". It is a single light theme by design.

## Data: what is measured and what is modeled

**Published survey figures** come from the
[Doximity 2026 Physician Compensation Report](https://www.doximity.com/reports/physician-compensation-report/2026)
(pay earned in 2025): national averages for 12 specialties, all-physician averages for 60 metros,
and all-physician averages for 11 practice settings.

**Estimates.** Twelve of the 24 paths have no published Doximity average (for example interventional
cardiology, critical care, hospital medicine, sleep medicine). They are marked `Est.` on the site and
the basis for each is stated in `assets/js/data.js`.

**Modeled figures.** No public survey reports pay by subspecialty x metro x city/suburb/rural x employer.
Every figure marked `≈` is:

```
pay ≈ specialty average × place factor × employer factor

metro index = metro average ÷ national average ($438,269)
major city  = metro index × 0.97        (assumption)
suburbs     = metro index × 1.02        (assumption)
rural       = (½ metro index + ½) × 1.06 (assumption)
private     = 1.064  (mean of single-specialty, multi-specialty and solo practice ÷ national)
public      = 0.711  (government setting ÷ national)
```

The city / suburb / rural factors are assumptions, not survey results. Use the site for orientation,
not for contract negotiation.

## Adding a journal note

Notes live in `assets/js/journal.js`, and the format is documented at the top of that file. Each note
has `s` (Subjective), `numbers` (Objective), `a` (Assessment) and `p` (Plan), and gets a share link of
the form `#entry-<id>`. `JOURNAL_META` in the same file fills in the chart label (name, goal, date
opened). The three notes shipped in the file are specimens with made-up figures, flagged
`example: true`; delete them when the first real note goes in.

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
- `assets/js/app.js` — charts, map, routing, tooltips

# Stethoscope Income

A static website with two halves:

- **Pay atlas** — what every internal medicine subspecialty earns in the United States: by subspecialty,
  across 60 metro areas, in the urban core, suburbs and rural areas, and in private practice versus
  public (government) employment.
- **Journal** — a running log of a money-making journey in medicine, with the logged figures charted over time.

Open `index.html` in a browser. There is no build step and no dependency.

## Pages

| Section | What it shows |
|---|---|
| Journal | Dated entries, a chart of logged figures (net worth, income, saved, invested, debt), a share link per entry |
| Pay atlas | ECG-style trace of the 12 published specialty averages, headline figures, ranked bars for all 24 paths |
| Subspecialties | A card per subspecialty: pay, modeled range, training length, what the field does |
| Pay explorer | Pick a subspecialty and metro; see city / suburb / rural pay for private and public employers, plus a heat table of every subspecialty |
| Cities | Map and ranking of average physician pay in 60 metros |
| Private vs public | All 11 practice settings, and private-vs-public pay per subspecialty |
| Method | What is published, what is modeled, formulas and sources |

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

## Adding a journal entry

Entries live in `assets/js/journal.js`. Copy one `{ ... }` block to the top of the list and change the
fields; the format is documented at the top of that file. Each entry gets a share link of the form
`#entry-<id>`. The three entries shipped in the file are examples with made-up figures, flagged
`example: true`. Delete them when the first real entry goes in.

## Files

- `index.html` — markup for all sections (hash-routed single page)
- `assets/css/styles.css` — design tokens, light and dark themes, layout
- `assets/js/data.js` — specialties, practice settings, model assumptions
- `assets/js/geo.js` — metro data and simplified U.S. map paths (from us-atlas / U.S. Census Bureau)
- `assets/js/journal.js` — journal entries (edit this to post)
- `assets/js/app.js` — charts, map, routing, tooltips

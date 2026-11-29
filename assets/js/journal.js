/* Stethoscope Income — journal entries.

   HOW TO ADD AN ENTRY
   Copy one { ... } block below, paste it at the top of the list, and change the fields.
     id       short, unique, lowercase with hyphens. It becomes the share link: #entry-<id>
     date     YYYY-MM-DD
     title    the headline
     tags     optional short labels
     body     one string per paragraph
     numbers  optional. Any of: income (earned that month), saved, invested,
              debt (total still owed), netWorth. Whole dollars, no commas.
              Entries with numbers are charted on the Journal page.

   The three entries below are EXAMPLES with made-up figures. They are flagged
   `example: true`, which shows an "Example" label on the site. Delete them when
   the first real entry goes in. */
window.JOURNAL = [
  {
    id: "example-month-three",
    date: "2026-11-01",
    title: "Example: a month where a side project paid",
    example: true,
    tags: ["Monthly check-in", "Side income"],
    body: [
      "This is a sample entry that shows how a monthly check-in looks. Replace it with your own.",
      "A real entry might cover what came in, what went out, one decision that worked and one that did not."
    ],
    numbers: { income: 10100, saved: 2800, invested: 1500, debt: 176900, netWorth: -141500 }
  },
  {
    id: "example-month-two",
    date: "2026-10-01",
    title: "Example: the second check-in",
    example: true,
    tags: ["Monthly check-in"],
    body: [
      "Sample text. Short entries are fine: a few sentences and the month's numbers are enough to keep the chart moving."
    ],
    numbers: { income: 9400, saved: 2300, invested: 1200, debt: 178600, netWorth: -146200 }
  },
  {
    id: "example-month-one",
    date: "2026-09-01",
    title: "Example: the starting line",
    example: true,
    tags: ["Baseline"],
    body: [
      "Sample text. A first entry usually sets the baseline: what is owed, what is saved, and what the goal is."
    ],
    numbers: { income: 9000, saved: 2000, invested: 1000, debt: 180000, netWorth: -150000 }
  }
];

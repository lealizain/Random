/* Stethoscope Income — journal.

   CHART LABEL
   Fill these in when you are ready. Empty fields show as "Not filled in yet". */
window.JOURNAL_META = {
  name: "",     // your name or a pen name
  goal: "",     // the goal, in one line (shown as "Chief complaint")
  opened: ""    // date of the first real note, YYYY-MM-DD
};

/* NOTES
   Each note is a SOAP note. Copy one { ... } block, paste it at the top of the
   list, and change the fields.
     id       short, unique, lowercase with hyphens. It becomes the share link: #entry-<id>
     date     YYYY-MM-DD
     title    the headline
     type     optional, such as "Monthly check-in"
     s        Subjective: how the month felt, in your own words
     numbers  Objective. Any of: income (earned that month), saved, invested,
              debt (total still owed), netWorth. Whole dollars, no commas.
     a        Assessment: what the numbers mean, what worked and what did not
     p        Plan: the next move

   The three notes below are SPECIMENS with made-up figures. They are flagged
   `example: true`, which stamps them "Specimen" on the site. Delete them when
   the first real note goes in. */
window.JOURNAL = [
  {
    id: "specimen-month-three",
    date: "2026-11-01",
    title: "Specimen: a month where a side project paid",
    type: "Monthly check-in",
    example: true,
    s: "Sample text. This is where the month goes in your own words: the worry, the win, the thing that kept coming up.",
    numbers: { income: 10100, saved: 2800, invested: 1500, debt: 176900, netWorth: -141500 },
    a: "Sample text. What the numbers mean: which decision worked, which did not, and why you think so.",
    p: "Sample text. The next move, written down so the following note can check whether it happened."
  },
  {
    id: "specimen-month-two",
    date: "2026-10-01",
    title: "Specimen: the second check-in",
    type: "Monthly check-in",
    example: true,
    s: "Sample text. Short notes are fine. A few sentences and the month's numbers keep the trace moving.",
    numbers: { income: 9400, saved: 2300, invested: 1200, debt: 178600, netWorth: -146200 },
    a: "Sample text.",
    p: "Sample text."
  },
  {
    id: "specimen-month-one",
    date: "2026-09-01",
    title: "Specimen: the starting line",
    type: "Baseline",
    example: true,
    s: "Sample text. A first note usually sets the baseline: what is owed, what is saved, and what the goal is.",
    numbers: { income: 9000, saved: 2000, invested: 1000, debt: 180000, netWorth: -150000 },
    a: "Sample text.",
    p: "Sample text."
  }
];

/* Stethoscope Income — journal.

   CHART LABEL
   Fill these in when you are ready. Empty fields show as "Not filled in yet". */
window.JOURNAL_META = {
  name: "",     // your name or a pen name
  goal: "",     // the goal, in one line (shown as "Chief complaint")
  opened: ""    // date of the first real note, YYYY-MM-DD
};

/* NOTES
   Each note is a SOAP note. Copy the template below into the list and fill it in.
   Put the newest note first.
     id       short, unique, lowercase with hyphens. It becomes the share link: #entry-<id>
     date     YYYY-MM-DD
     title    the headline
     type     optional, such as "Monthly check-in"
     s        Subjective: how the month felt, in your own words
     numbers  Objective. Any of: income (earned that month), saved, invested,
              debt (total still owed), netWorth. Whole dollars, no commas.
     a        Assessment: what the numbers mean, what worked and what did not
     p        Plan: the next move

   TEMPLATE
   {
     id: "2026-12-check-in",
     date: "2026-12-01",
     title: "",
     type: "Monthly check-in",
     s: "",
     numbers: { income: 0, saved: 0, invested: 0, debt: 0, netWorth: 0 },
     a: "",
     p: ""
   },

   A note with `example: true` is stamped "Specimen" on the site. */
window.JOURNAL = [
];

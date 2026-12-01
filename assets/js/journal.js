/* Stethoscope Income — journal.

   CHART LABEL
   Fill these in when you are ready. Empty fields show as "Not filled in yet". */
window.JOURNAL_META = {
  name: "",     // your name or a pen name
  goal: "",     // the goal, in one line
  opened: ""    // date of the first real note, YYYY-MM-DD
};

/* NOTES
   Copy the template below into the list and fill it in.
   Put the newest note first.
     id       short, unique, lowercase with hyphens. It becomes the share link: #entry-<id>
     date     YYYY-MM-DD
     title    the headline
     type     optional, such as "Monthly check-in"
     felt     how the month felt, in your own words
     numbers  any of: income (earned that month), saved, invested,
              debt (total still owed), netWorth. Whole dollars, no commas.
     meaning  what the numbers mean, what worked and what did not
     next     the next move

   TEMPLATE
   {
     id: "2026-12-check-in",
     date: "2026-12-01",
     title: "",
     type: "Monthly check-in",
     felt: "",
     numbers: { income: 0, saved: 0, invested: 0, debt: 0, netWorth: 0 },
     meaning: "",
     next: ""
   },

   A note with `example: true` is marked "Sample" on the site. */
window.JOURNAL = [
];

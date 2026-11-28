/* Internal Medicine Pay Atlas — specialty and practice-setting data.
   basis: "survey"   = average published in the Doximity 2026 Physician Compensation Report (2025 pay)
          "derived"  = Doximity cardiology average scaled by a ratio from a second survey
          "estimate" = no published national survey average was found; see `note` */
window.ATLAS = {
  source: {
    name: "Doximity 2026 Physician Compensation Report",
    year: 2025,
    url: "https://www.doximity.com/reports/physician-compensation-report/2026"
  },
  national: 438269,

  groups: [
    { id: "heart", name: "Heart & vessels" },
    { id: "gut", name: "Digestive & liver" },
    { id: "cancer", name: "Cancer & blood" },
    { id: "lung", name: "Lungs, ICU & sleep" },
    { id: "systems", name: "Kidney, hormones, immune & infection" },
    { id: "general", name: "Generalist & life-stage care" }
  ],

  specialties: [
    { id: "ep", name: "Clinical Cardiac Electrophysiology", short: "EP", group: "heart", pay: 667000, basis: "derived", fellowship: 5,
      blurb: "Heart-rhythm specialists who perform ablations and implant pacemakers and defibrillators.",
      note: "Doximity cardiology average scaled by MedAxiom's 2025 electrophysiology-to-all-cardiology ratio (about 1.10)." },
    { id: "ic", name: "Interventional Cardiology", short: "INT CARD", group: "heart", pay: 668000, basis: "derived", fellowship: 4,
      blurb: "Catheter-based treatment of coronary and structural heart disease: stents, TAVR, emergency heart-attack care.",
      note: "Doximity cardiology average scaled by MedAxiom's 2025 interventional-to-all-cardiology ratio (about 1.10)." },
    { id: "cards", name: "Cardiovascular Disease", short: "CARDS", group: "heart", pay: 604635, basis: "survey", fellowship: 3,
      blurb: "General cardiology: heart failure, coronary disease, valve disease, imaging and prevention." },
    { id: "ahf", name: "Advanced Heart Failure & Transplant Cardiology", short: "AHF", group: "heart", pay: 590000, basis: "estimate", fellowship: 4,
      blurb: "Care of end-stage heart failure, mechanical pumps (LVADs) and heart-transplant patients.",
      note: "No national survey average found. Set slightly below general cardiology because the work is concentrated in academic transplant centers." },
    { id: "achd", name: "Adult Congenital Heart Disease", short: "ACHD", group: "heart", pay: 520000, basis: "estimate", fellowship: 5,
      blurb: "Lifelong care for adults born with structural heart defects.",
      note: "No national survey average found. Set below general cardiology; nearly all positions are at academic centers." },

    { id: "gi", name: "Gastroenterology", short: "GI", group: "gut", pay: 531345, basis: "survey", fellowship: 3,
      blurb: "Digestive tract, pancreas and liver disease, with a heavy endoscopy and colonoscopy workload." },
    { id: "hep", name: "Transplant Hepatology", short: "HEP", group: "gut", pay: 478000, basis: "estimate", fellowship: 4,
      blurb: "Advanced liver disease and liver-transplant medicine.",
      note: "No national survey average found. Set at about 90% of gastroenterology: fewer procedures and mostly academic practice." },

    { id: "onc", name: "Medical Oncology", short: "ONC", group: "cancer", pay: 519715, basis: "survey", fellowship: 3,
      blurb: "Cancer treatment with chemotherapy, immunotherapy and targeted drugs. Usually trained jointly with hematology." },
    { id: "heme", name: "Hematology", short: "HEME", group: "cancer", pay: 446700, basis: "survey", fellowship: 3,
      blurb: "Blood disorders: anemia, clotting and bleeding conditions, leukemia, lymphoma and myeloma." },

    { id: "ccm", name: "Critical Care Medicine", short: "CCM", group: "lung", pay: 446000, basis: "estimate", fellowship: 2,
      blurb: "Intensive-care physicians who manage ventilators, shock and multi-organ failure.",
      note: "No Doximity figure. Pegged to pulmonology, since most intensivists train and are paid as pulmonary and critical care physicians." },
    { id: "pulm", name: "Pulmonary Disease", short: "PULM", group: "lung", pay: 441472, basis: "survey", fellowship: 3,
      blurb: "Lung disease: COPD, asthma, interstitial lung disease, lung nodules and bronchoscopy." },
    { id: "ncc", name: "Neurocritical Care", short: "NCC", group: "lung", pay: 430000, basis: "estimate", fellowship: 2,
      blurb: "Intensive care for stroke, brain hemorrhage, seizures and traumatic brain injury.",
      note: "No national survey average found. Set just below critical care medicine." },
    { id: "sleep", name: "Sleep Medicine", short: "SLEEP", group: "lung", pay: 337000, basis: "estimate", fellowship: 1,
      blurb: "Sleep apnea, insomnia, narcolepsy and other sleep disorders.",
      note: "No survey average found. Midpoint of two salary aggregators (Salary.com about $283K; SalaryDr about $390K from a small sample)." },

    { id: "neph", name: "Nephrology", short: "NEPH", group: "systems", pay: 385965, basis: "survey", fellowship: 2,
      blurb: "Kidney disease, dialysis, electrolyte disorders and kidney-transplant medicine." },
    { id: "id", name: "Infectious Disease", short: "ID", group: "systems", pay: 337353, basis: "survey", fellowship: 2,
      blurb: "Complex infections, HIV, antibiotic stewardship and hospital infection control." },
    { id: "ai", name: "Allergy & Immunology", short: "A&I", group: "systems", pay: 335978, basis: "survey", fellowship: 2,
      blurb: "Allergies, asthma and immune deficiencies. Boarded separately from ABIM but entered from internal medicine." },
    { id: "rheum", name: "Rheumatology", short: "RHEUM", group: "systems", pay: 321778, basis: "survey", fellowship: 2,
      blurb: "Autoimmune and inflammatory disease: rheumatoid arthritis, lupus, vasculitis and gout." },
    { id: "endo", name: "Endocrinology, Diabetes & Metabolism", short: "ENDO", group: "systems", pay: 309782, basis: "survey", fellowship: 2,
      blurb: "Diabetes, thyroid, pituitary, adrenal and bone-metabolism disorders." },

    { id: "hosp", name: "Hospital Medicine", short: "HOSP", group: "general", pay: 346000, basis: "estimate", fellowship: 0,
      blurb: "Internists who care only for hospitalized patients. No fellowship required.",
      note: "No Doximity figure. Set about 2% above general internal medicine to reflect shift and night differentials." },
    { id: "im", name: "General Internal Medicine", short: "IM", group: "general", pay: 339274, basis: "survey", fellowship: 0,
      blurb: "Primary care for adults: the parent specialty every subspecialist trains in first." },
    { id: "geri", name: "Geriatric Medicine", short: "GERI", group: "general", pay: 304411, basis: "survey", fellowship: 1,
      blurb: "Care of older adults: frailty, dementia, falls and managing many medications at once." },
    { id: "sports", name: "Sports Medicine", short: "SPORTS", group: "general", pay: 293000, basis: "estimate", fellowship: 1,
      blurb: "Non-surgical care of musculoskeletal injuries, concussion and athletes.",
      note: "No survey average found. Uses Salary.com's April 2025 national average; Payscale reports a much lower figure." },
    { id: "hpm", name: "Hospice & Palliative Medicine", short: "HPM", group: "general", pay: 285000, basis: "estimate", fellowship: 1,
      blurb: "Symptom relief and goals-of-care support for people with serious illness.",
      note: "No survey average found. Midpoint of two salary aggregators (Payscale about $219K; Salary.com about $350K)." },
    { id: "adol", name: "Adolescent Medicine", short: "ADOL", group: "general", pay: 265000, basis: "estimate", fellowship: 2,
      blurb: "Health care for teens and young adults; most practitioners come from pediatrics.",
      note: "No national survey average found. Set near Doximity's general pediatrics average ($273,665)." }
  ],

  /* All 11 practice settings in the Doximity report. kind: private | public | other */
  settings: [
    { name: "Single-specialty group", pay: 480961, kind: "private" },
    { name: "Multi-specialty group", pay: 477033, kind: "private" },
    { name: "Hospital", pay: 454440, kind: "other" },
    { name: "Health system / IDN / ACO", pay: 451233, kind: "other" },
    { name: "Solo practice", pay: 440424, kind: "private" },
    { name: "Health maintenance organization", pay: 419170, kind: "other" },
    { name: "Industry", pay: 413196, kind: "other" },
    { name: "Academic", pay: 389591, kind: "other" },
    { name: "Hospital / system, ambulatory", pay: 382916, kind: "other" },
    { name: "Urgent care center / chain", pay: 326447, kind: "other" },
    { name: "Government", pay: 311502, kind: "public" }
  ],

  /* Model assumptions (not survey results). */
  model: {
    city: 0.97,      // urban core vs. the metro-wide average
    suburb: 1.02,    // suburbs vs. the metro-wide average
    rural: 1.06,     // rural premium, applied to a half-metro, half-national blend
    ruralBlend: 0.5
  }
};

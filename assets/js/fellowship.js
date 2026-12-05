/* Stethoscope Income: internal medicine fellowship match data.

   Two NRMP Medicine and Pediatric Specialties Matches:
     "2026" = Match Day Dec 2, 2026, fellowships starting July 2027
     "2025" = Match Day Dec 3, 2025, fellowships starting July 2026

   Sources (all NRMP):
     Match Results Statistics: Medicine and Pediatric Specialties, 2026 (run Nov 23, 2026)
     Match Results Statistics: Medicine and Pediatric Specialties, 2025 (run Nov 24, 2025)
     Results and Data: Specialties Matching Service, 2026 Appointment Year (Feb 2026),
       Tables 1A (U.S. MD graduates) and 1B (U.S. DO graduates)

   y[year] = [programs, positions, filled, preferring, matchedHere, matchedElsewhere, unmatched,
              md, do, usimg, img, canadian]
     programs          certified programs
     positions         certified positions offered
     filled            positions filled
     preferring        applicants who ranked this specialty first ("preferring")
     matchedHere       of those, matched to this specialty
     matchedElsewhere  of those, matched to a different specialty
     unmatched         of those, did not match to any program
     md ... canadian   who filled the positions, by applicant type
                       (md = U.S. MD graduates, do = U.S. DO graduates,
                        usimg = U.S. citizen IMGs, img = non-U.S. citizen IMGs)

   deg = 2025 match only, from SMS Tables 1A and 1B (the 2026 match version is published Feb 2027):
         [allRanked, mdRanked, mdMatched, doRanked, doMatched]
         "Ranked" = applicants who ranked at least one program in the specialty. */
window.FELLOWSHIP = {
  years: {
    "2026": { label: "2026 match", matchDay: "Dec 2, 2026", starts: "July 2027" },
    "2025": { label: "2025 match", matchDay: "Dec 3, 2025", starts: "July 2026" }
  },

  /* Whole Medicine and Pediatric Specialties Match (internal medicine, pediatrics, multidisciplinary). */
  overall: {
    "2026": { positions: 10181, filled: 8847, certified: 11512, matched: 8847,
      types: { md: [4704, 4159], do: [1820, 1382], usimg: [1478, 931], img: [3501, 2366] } },
    "2025": { positions: 9950, filled: 8526, certified: 10840, matched: 8526,
      types: { md: [4618, 4096], do: [1728, 1351], usimg: [1593, 1038], img: [2892, 2033] } }
  },

  /* All internal medicine subspecialties combined: [programs, positions, filled, md, do, usimg, img, canadian] */
  allIM: {
    "2026": [2353, 6924, 6277, 2771, 922, 679, 1900, 5],
    "2025": [2296, 6721, 5971, 2620, 883, 766, 1695, 7]
  },

  specialties: [
    { id: "cards", name: "Cardiovascular Disease", short: "Cardiology", group: "heart", pay: "cards", years: 3,
      y: { "2026": [300, 1392, 1390, 2244, 1390, 32, 822, 695, 189, 108, 398, 0],
           "2025": [292, 1347, 1347, 2118, 1345, 18, 755, 686, 161, 145, 355, 0] },
      deg: [2141, 868, 686, 273, 161] },
    { id: "gi", name: "Gastroenterology", short: "GI", group: "gut", pay: "gi", years: 3,
      y: { "2026": [255, 780, 779, 1294, 779, 11, 504, 415, 108, 72, 184, 0],
           "2025": [254, 759, 755, 1241, 755, 11, 475, 421, 114, 58, 162, 0] },
      deg: [1247, 524, 421, 205, 114] },
    { id: "ho", name: "Hematology and Oncology", short: "Heme/Onc", group: "cancer", pay: "onc", years: 3,
      y: { "2026": [221, 844, 840, 1351, 837, 35, 479, 458, 99, 57, 226, 0],
           "2025": [212, 809, 805, 1164, 803, 20, 341, 427, 85, 61, 232, 0] },
      deg: [1187, 506, 427, 136, 85] },
    { id: "pccm", name: "Pulmonary and Critical Care", short: "Pulm/CCM", group: "lung", pay: "pulm", years: 3,
      y: { "2026": [254, 906, 902, 1178, 882, 72, 224, 391, 178, 98, 234, 1],
           "2025": [239, 844, 834, 1112, 815, 72, 225, 354, 173, 118, 188, 1] },
      deg: [1262, 440, 354, 257, 173] },
    { id: "rheum", name: "Rheumatology", short: "Rheum", group: "systems", pay: "rheum", years: 2,
      y: { "2026": [139, 311, 309, 417, 304, 6, 107, 114, 47, 38, 110, 0],
           "2025": [133, 302, 299, 371, 295, 5, 71, 104, 49, 40, 106, 0] },
      deg: [385, 114, 104, 55, 49] },
    { id: "endo", name: "Endocrinology", short: "Endo", group: "systems", pay: "endo", years: 2,
      y: { "2026": [170, 406, 401, 494, 393, 4, 97, 113, 66, 53, 169, 0],
           "2025": [165, 398, 389, 457, 380, 8, 69, 105, 65, 76, 143, 0] },
      deg: [484, 116, 105, 78, 65] },
    { id: "ai", name: "Allergy and Immunology", short: "A&I", group: "systems", pay: "ai", years: 2,
      y: { "2026": [106, 187, 183, 236, 182, 2, 52, 112, 35, 8, 28, 0],
           "2025": [101, 177, 175, 236, 175, 3, 58, 110, 38, 10, 16, 1] },
      deg: [241, 134, 110, 59, 38], note: "Internal medicine and pediatrics tracks combined." },
    { id: "ccm", name: "Critical Care Medicine", short: "CCM", group: "lung", pay: "ccm", years: 2,
      y: { "2026": [98, 263, 251, 230, 183, 10, 37, 60, 55, 50, 85, 1],
           "2025": [88, 242, 233, 223, 178, 13, 32, 58, 55, 51, 68, 1] },
      deg: [439, 83, 58, 98, 55] },
    { id: "ip", name: "Interventional Pulmonology", short: "IP", group: "lung", pay: null, years: 1,
      y: { "2026": [45, 54, 54, 82, 54, 1, 27, 25, 4, 8, 17, 0],
           "2025": [43, 51, 50, 66, 50, 0, 16, 18, 7, 9, 16, 0] },
      deg: [66, 24, 18, 8, 7], note: "Taken after pulmonary and critical care." },
    { id: "sleep", name: "Sleep Medicine", short: "Sleep", group: "lung", pay: "sleep", years: 1,
      y: { "2026": [109, 231, 223, 253, 213, 4, 36, 73, 34, 51, 64, 1],
           "2025": [104, 222, 208, 236, 197, 1, 38, 80, 42, 39, 47, 0] },
      deg: [266, 87, 80, 54, 42], note: "Open to internal medicine, neurology, pediatrics and psychiatry graduates." },
    { id: "hpm", name: "Hospice and Palliative Medicine", short: "Palliative", group: "general", pay: "hpm", years: 1,
      y: { "2026": [200, 481, 374, 396, 357, 2, 37, 218, 92, 33, 30, 1],
           "2025": [198, 478, 380, 406, 372, 2, 32, 225, 78, 48, 29, 0] },
      deg: [451, 258, 225, 88, 78] },
    { id: "id", name: "Infectious Disease", short: "ID", group: "systems", pay: "id", years: 2,
      y: { "2026": [183, 450, 300, 318, 291, 1, 26, 136, 39, 42, 83, 0],
           "2025": [184, 447, 272, 278, 260, 1, 17, 124, 36, 34, 78, 0] },
      deg: [319, 127, 124, 37, 36] },
    { id: "neph", name: "Nephrology", short: "Neph", group: "systems", pay: "neph", years: 2,
      y: { "2026": [180, 498, 358, 373, 338, 3, 32, 90, 57, 43, 168, 0],
           "2025": [186, 501, 333, 341, 316, 2, 23, 87, 52, 61, 133, 0] },
      deg: [386, 89, 87, 57, 52] },
    { id: "geri", name: "Geriatric Medicine", short: "Geri", group: "general", pay: "geri", years: 1,
      y: { "2026": [118, 323, 156, 159, 144, 4, 11, 58, 21, 26, 50, 1],
           "2025": [113, 318, 130, 138, 126, 4, 8, 52, 23, 26, 29, 0] },
      deg: [192, 66, 61, 28, 26], degNote: "MD and DO rates count family medicine and internal medicine geriatrics together.",
      note: "Internal medicine geriatrics programs." },
    { id: "addm", name: "Addiction Medicine", short: "Addiction", group: "general", pay: null, years: 1,
      y: { "2026": [102, 270, 150, 158, 147, 3, 8, 77, 39, 21, 12, 1],
           "2025": [106, 271, 173, 182, 172, 0, 10, 102, 32, 26, 13, 0] },
      deg: [201, 117, 102, 38, 32], note: "Open to graduates of several primary specialties." },
    { id: "ic", name: "Interventional Cardiology", short: "Int Card", group: "heart", pay: "ic", years: 1, after: "cards",
      y: { "2026": [153, 300, 244, 264, 243, 1, 20, 91, 30, 47, 75, 1],
           "2025": [153, 307, 236, 244, 235, 1, 8, 63, 32, 48, 92, 1] },
      deg: [247, 67, 63, 32, 32], note: "Taken after cardiology. Applicants are cardiology fellows." },
    { id: "ep", name: "Clinical Cardiac Electrophysiology", short: "EP", group: "heart", pay: "ep", years: 2, after: "cards",
      y: { "2026": [104, 168, 160, 173, 160, 2, 11, 71, 15, 15, 58, 1],
           "2025": [96, 150, 147, 177, 146, 0, 31, 59, 13, 16, 57, 2] },
      deg: [178, 61, 59, 18, 13], note: "Taken after cardiology. Applicants are cardiology fellows." },
    { id: "ahf", name: "Advanced Heart Failure and Transplant", short: "AHF", group: "heart", pay: "ahf", years: 1, after: "cards",
      y: { "2026": [69, 122, 72, 76, 68, 2, 6, 41, 1, 6, 24, 0],
           "2025": [74, 127, 76, 82, 76, 1, 5, 35, 12, 7, 20, 2] },
      deg: [88, 37, 35, 13, 12], note: "Taken after cardiology. Applicants are cardiology fellows." },
    { id: "achd", name: "Adult Congenital Heart Disease", short: "ACHD", group: "heart", pay: "achd", years: 2, after: "cards",
      y: { "2026": [23, 25, 18, 19, 18, 0, 1, 10, 1, 2, 5, 0],
           "2025": [20, 25, 21, 25, 21, 0, 4, 16, 1, 1, 3, 0] },
      deg: [26, 17, 16, 1, 1], note: "Taken after cardiology. Applicants are cardiology fellows." },
    { id: "pulm", name: "Pulmonary Disease (stand-alone)", short: "Pulm only", group: "lung", pay: "pulm", years: 2,
      y: { "2026": [9, 16, 16, 25, 8, 7, 10, 0, 2, 6, 8, 0],
           "2025": [10, 21, 20, 24, 7, 5, 12, 2, 2, 8, 8, 0] },
      deg: [112, 7, 2, 11, 2], note: "Pulmonary training without critical care. Very few programs." }
  ]
};

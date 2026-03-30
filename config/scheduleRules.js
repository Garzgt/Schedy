// Campus-specific scheduling rules for PSU Sto. Tomas
export const SCHEDULE_RULES = {
  // Daily time boundaries
  dayStart: '07:00',
  dayEnd:   '17:30',

  // Time slot interval in minutes
  slotInterval: 30,

  // Valid scheduling days
  validDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  weekdays:  ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],

  // Saturday is blocked for year 1 (NSTP rule)
  saturdayBlockedYearLevel: '1',

  // Contact hours per subject type
  contactHours: {
    lecture_3unit_single:  3,     // 3-unit lecture, one day
    lecture_3unit_split:   1.5,   // 3-unit lecture, split across 2 days
    lecture_lab_lec:       2,     // lecture part of 2(1) subject
    lecture_lab_lab:       3,     // lab part of 2(1) subject
    pe_2unit:              2,     // PE subject, once per week
    bshm_combined_lab:     5,     // BSHM combined lec+lab (HPKITCHEN etc.)
  },

  // Max teacher load defaults
  defaults: {
    fullTime: {
      maxTeachingDays: 6,
      maxLoadUnits:    24,
    },
    partTime: {
      maxTeachingDays: 3,
      maxLoadUnits:    12,
    },
  },
};

// Subjects confirmed as combined_lec_lab (5-hour single block) in BSHM
export const BSHM_COMBINED_SUBJECTS = [
  'HPKITCHEN',
  'HEBREPAS',
  'HEBARBEV',
  'HEHOUSEKEEPING',
  'HEWEST',
];

// Special subject types — off-campus / non-classroom handling
export const SPECIAL_SUBJECT_TYPES = [
  'practicum',
  'ojt',
  'internship',
  'field_study',
];
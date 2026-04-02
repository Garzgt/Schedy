export const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const SEMESTERS = [
  { value: '1st', label: 'First Semester' },
  { value: '2nd', label: 'Second Semester' },
];

export const YEAR_LEVELS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

export const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
];

export const VENUE_TYPES = [
  { value: 'Lecture',    label: 'Lecture' },
  { value: 'Lab',        label: 'Lab' },
  { value: 'Open Area',  label: 'Open Area' },
  { value: 'Off Campus', label: 'Off Campus' },
];

export const VENUE_SUBTYPES = [
  { value: 'General',        label: 'General' },
  { value: 'Computer Lab',   label: 'Computer Lab' },
  { value: 'Kitchen',        label: 'Kitchen' },
  { value: 'Function Hall',  label: 'Function Hall' },
  { value: 'PE',             label: 'PE' },
  { value: 'Shared Activity',label: 'Shared Activity' },
  { value: 'External',       label: 'External' },
];

export const SUBJECT_TYPES = [
  { value: 'lecture_only', label: 'Lecture Only' },
  { value: 'lecture_lab',  label: 'Lecture + Lab' },
  { value: 'pe',           label: 'PE' },
  { value: 'practicum',    label: 'Practicum' },
  { value: 'ojt',          label: 'OJT' },
  { value: 'internship',   label: 'Internship' },
  { value: 'field_study',  label: 'Field Study' },
  { value: 'nstp',         label: 'NSTP' }, // ← ADDED
];

export const DELIVERY_PATTERNS = [
  { value: 'split_lec_lab',    label: 'Split Lecture + Lab' },
  { value: 'combined_lec_lab', label: 'Combined Lecture + Lab' },
  { value: 'split_lecture_only', label: 'Split Lecture (1.5h x 2 days)' },
  { value: 'flexible',         label: 'Flexible' },
  { value: 'single_day',       label: 'Single Day' },
];

export const GENERATION_SCOPES = [
  { value: 'single_section',      label: 'Single Section' },
  { value: 'multiple_sections',   label: 'Multiple Selected Sections' },
  { value: 'year_level',          label: 'Year Level' },
  { value: 'program',             label: 'Program' },
  { value: 'whole_term',          label: 'Whole Active Term' },
];

export const REGENERATION_MODES = [
  { value: 'generate_unscheduled', label: 'Generate Only Unscheduled' },
  { value: 'replace_section',      label: 'Replace Existing Section Schedule' },
  { value: 'full_regeneration',    label: 'Full Term Regeneration' },
];

export const CONFLICT_TYPES = [
  { value: 'teacher_conflict',    label: 'Teacher Conflict' },
  { value: 'room_conflict',       label: 'Room Conflict' },
  { value: 'section_conflict',    label: 'Section Conflict' },
  { value: 'venue_mismatch',      label: 'Venue Mismatch' },
  { value: 'invalid_assignment',  label: 'Invalid Assignment' },
  { value: 'saturday_restriction',label: 'Saturday Restriction' },
];

export const SCHEDULE_ENTRY_STATUSES = [
  { value: 'generated',          label: 'Generated' },
  { value: 'manually_adjusted',  label: 'Manually Adjusted' },
  { value: 'conflict',           label: 'Conflict' },
  { value: 'pending',            label: 'Pending' },
];

// Schedule grid: 7:00 AM to 5:30 PM in 30-min slots
export const SCHEDULE_START = '07:00';
export const SCHEDULE_END   = '17:30';
export const SLOT_INTERVAL  = 30; // minutes

// ← ADDED: NSTP Configuration
export const NSTP_CONFIG = {
  DAY: 'Saturday',
  APPLIES_TO_YEAR_LEVEL: '1',
};
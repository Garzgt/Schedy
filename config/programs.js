// Fixed programs — seeded in DB, read-only in UI
export const PROGRAMS = [
  { code: 'BSIT', name: 'Bachelor of Science in Information Technology' },
  { code: 'BSBA', name: 'Bachelor of Science in Business Administration' },
  { code: 'BEED', name: 'Bachelor in Elementary Education' },
  { code: 'BSHM', name: 'Bachelor of Science in Hospitality Management' },
];

export const PROGRAM_CODES = PROGRAMS.map((p) => p.code);

export const getProgramName = (code) =>
  PROGRAMS.find((p) => p.code === code)?.name ?? code;
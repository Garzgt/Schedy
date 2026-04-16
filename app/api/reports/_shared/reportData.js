import { supabaseAdmin } from '@/lib/supabaseAdmin';

const REPORT_ENTRY_SELECT = `
  *,
  subjects:subject_id (
    id,
    subject_code,
    title,
    lec_units,
    lab_units,
    credit_units,
    subject_type,
    delivery_pattern,
    required_venue_type,
    required_venue_subtype,
    color,
    text_color
  ),
  sections:section_id (
    id,
    section_name,
    year_level,
    program_id,
    programs:program_id (code, name)
  ),
  teachers:teacher_id (
    id,
    name,
    avatar_url,
    departments
  ),
  venues:venue_id (
    id,
    name,
    venue_type,
    venue_subtype
  )
`;

const DAY_ORDER = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function cleanValue(value) {
  const normalized = String(value || '').trim();
  return normalized || null;
}

export function parseReportFilters(searchParams) {
  return {
    termId: cleanValue(searchParams.get('term_id')),
    programId: cleanValue(searchParams.get('program_id')),
    yearLevel: cleanValue(searchParams.get('year_level')),
    sectionId: cleanValue(searchParams.get('section_id')),
    teacherId: cleanValue(searchParams.get('teacher_id')),
    venueId: cleanValue(searchParams.get('venue_id')),
    day: cleanValue(searchParams.get('day')),
    department: cleanValue(searchParams.get('department')),
    venueType: cleanValue(searchParams.get('venue_type')),
    venueSubtype: cleanValue(searchParams.get('venue_subtype')),
  };
}

function flattenEntries(rawEntries) {
  return (rawEntries || []).map((entry) => ({
    ...entry,
    subject: entry.subjects,
    section: entry.sections,
    teacher: entry.teachers,
    venue: entry.venues,
    program_code: entry.sections?.programs?.code || null,
    program_name: entry.sections?.programs?.name || null,
    program_id: entry.sections?.program_id || null,
  }));
}

function applyPostFilters(entries, filters) {
  let result = entries;

  if (filters.programId) {
    result = result.filter((entry) => entry.program_id === filters.programId);
  }

  if (filters.yearLevel) {
    result = result.filter(
      (entry) => String(entry.section?.year_level || '') === String(filters.yearLevel)
    );
  }

  if (filters.department) {
    result = result.filter((entry) => {
      const departments = entry.teacher?.departments;
      return Array.isArray(departments) && departments.includes(filters.department);
    });
  }

  if (filters.venueType) {
    result = result.filter((entry) => entry.venue?.venue_type === filters.venueType);
  }

  if (filters.venueSubtype) {
    result = result.filter((entry) => entry.venue?.venue_subtype === filters.venueSubtype);
  }

  return result.sort((left, right) => {
    const leftDay = DAY_ORDER[String(left.day || '').toLowerCase()] || 999;
    const rightDay = DAY_ORDER[String(right.day || '').toLowerCase()] || 999;
    if (leftDay !== rightDay) return leftDay - rightDay;

    return String(left.start_time || '').localeCompare(String(right.start_time || ''));
  });
}

export async function fetchReportEntries(filters) {
  let query = supabaseAdmin
    .from('schedule_entries')
    .select(REPORT_ENTRY_SELECT)
    .eq('term_id', filters.termId)
    .order('day', { ascending: true })
    .order('start_time', { ascending: true });

  if (filters.sectionId) query = query.eq('section_id', filters.sectionId);
  if (filters.teacherId) query = query.eq('teacher_id', filters.teacherId);
  if (filters.venueId) query = query.eq('venue_id', filters.venueId);
  if (filters.day) query = query.eq('day', filters.day);

  const { data, error } = await query;
  if (error) throw error;

  const flattened = flattenEntries(data);
  return applyPostFilters(flattened, filters);
}

export function countGroups(entries, keyGetter) {
  const keys = new Set();

  entries.forEach((entry) => {
    const key = keyGetter(entry);
    if (key) keys.add(String(key));
  });

  return keys.size;
}

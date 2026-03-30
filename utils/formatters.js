// Format "07:00" -> "7:00 AM"
export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour   = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

// Format "07:00" + "09:00" -> "7:00 AM - 9:00 AM"
export function formatTimeRange(start, end) {
  return `${formatTime(start)} - ${formatTime(end)}`;
}

// Format semester enum -> label
export function formatSemester(sem) {
  return sem === '1st' ? 'First Semester' : 'Second Semester';
}

// Format year level -> ordinal
export function formatYearLevel(level) {
  const map = { '1': '1st Year', '2': '2nd Year', '3': '3rd Year', '4': '4th Year' };
  return map[level] ?? level;
}

// Format academic year + semester -> display string
export function formatTerm(academicYear, semester) {
  return `A.Y. ${academicYear} — ${formatSemester(semester)}`;
}

// Format ISO date -> readable date
export function formatDate(isoStr) {
  if (!isoStr) return '';
  return new Date(isoStr).toLocaleDateString('en-PH', {
    year: 'month', month: 'long', day: 'numeric',
  });
}

// Format employment type
export function formatEmploymentType(type) {
  return type === 'full_time' ? 'Full-time' : 'Part-time';
}
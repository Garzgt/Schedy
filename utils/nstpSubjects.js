function normalizeId(value) {
  const normalized = String(value || '').trim();
  return normalized || '';
}

function isFirstYearSection(section) {
  return String(section?.year_level || '') === '1';
}

function uniqueSubjectsById(subjects = []) {
  const map = new Map();

  subjects.forEach((subject) => {
    if (!subject?.id || map.has(subject.id)) return;
    map.set(subject.id, subject);
  });

  return Array.from(map.values());
}

async function fetchNstpSubjectsByCurriculum(curriculumVersionId, semester) {
  const params = new URLSearchParams();
  params.append('curriculum_version_id', curriculumVersionId);
  params.append('year_level', '1');
  params.append('semester', semester);

  const response = await fetch(`/api/subjects?${params.toString()}`);
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || 'Failed to fetch NSTP subjects.');
  }

  return uniqueSubjectsById(
    (payload.data || []).filter((subject) => subject.subject_type === 'nstp')
  );
}

export async function fetchNstpSubjectMapForSections({ sections = [], semester = '' } = {}) {
  const safeSemester = String(semester || '').trim();
  if (!safeSemester) return {};

  const firstYearSections = (sections || []).filter(
    (section) => isFirstYearSection(section) && normalizeId(section?.curriculum_version_id)
  );

  if (firstYearSections.length === 0) return {};

  const curriculumIds = Array.from(
    new Set(
      firstYearSections
        .map((section) => normalizeId(section.curriculum_version_id))
        .filter(Boolean)
    )
  );

  const curriculumResults = await Promise.all(
    curriculumIds.map(async (curriculumVersionId) => {
      const subjects = await fetchNstpSubjectsByCurriculum(curriculumVersionId, safeSemester);
      return [curriculumVersionId, subjects];
    })
  );

  const curriculumSubjectMap = new Map(curriculumResults);
  const sectionSubjectMap = {};

  firstYearSections.forEach((section) => {
    const sectionId = normalizeId(section?.id);
    const curriculumVersionId = normalizeId(section?.curriculum_version_id);

    if (!sectionId || !curriculumVersionId) return;
    sectionSubjectMap[sectionId] = curriculumSubjectMap.get(curriculumVersionId) || [];
  });

  return sectionSubjectMap;
}

export function collectSectionIdsFromEntries(entries = []) {
  return Array.from(
    new Set(
      (entries || [])
        .map((entry) => normalizeId(entry?.section?.id || entry?.section_id))
        .filter(Boolean)
    )
  );
}

export function getNstpSubjectsForSectionIds(sectionSubjectMap = {}, sectionIds = []) {
  const map = new Map();

  (sectionIds || []).forEach((sectionId) => {
    const key = normalizeId(sectionId);
    const subjects = sectionSubjectMap[key] || [];

    subjects.forEach((subject) => {
      if (!subject?.id || map.has(subject.id)) return;
      map.set(subject.id, subject);
    });
  });

  return Array.from(map.values());
}

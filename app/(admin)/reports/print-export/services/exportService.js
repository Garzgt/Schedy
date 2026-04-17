export const REPORT_TYPE_OPTIONS = [
	{ value: 'section', label: 'Section Schedules' },
	{ value: 'teacher', label: 'Teacher Schedules' },
	{ value: 'venue', label: 'Room / Venue Schedules' },
];

export const DAY_OPTIONS = [
	{ value: 'Monday', label: 'Monday' },
	{ value: 'Tuesday', label: 'Tuesday' },
	{ value: 'Wednesday', label: 'Wednesday' },
	{ value: 'Thursday', label: 'Thursday' },
	{ value: 'Friday', label: 'Friday' },
	{ value: 'Saturday', label: 'Saturday' },
];

export const YEAR_LEVEL_OPTIONS = [
	{ value: '1', label: '1st Year' },
	{ value: '2', label: '2nd Year' },
	{ value: '3', label: '3rd Year' },
	{ value: '4', label: '4th Year' },
];

const REPORT_CONFIGS = {
	section: {
		primaryFilterKey: 'sectionId',
		headingLabel: 'Section',
		showSection: false,
		showTeacher: true,
		showVenue: true,
		emptyTitle: 'No section schedules found',
		emptyMessage: 'Try changing your term or filters to view generated schedules.',
	},
	teacher: {
		primaryFilterKey: 'teacherId',
		headingLabel: 'Teacher',
		showSection: true,
		showTeacher: false,
		showVenue: true,
		emptyTitle: 'No teacher schedules found',
		emptyMessage: 'Try changing your term or filters to view generated schedules.',
	},
	venue: {
		primaryFilterKey: 'venueId',
		headingLabel: 'Room / Venue',
		showSection: true,
		showTeacher: true,
		showVenue: false,
		emptyTitle: 'No room or venue schedules found',
		emptyMessage: 'Try changing your term or filters to view generated schedules.',
	},
};

function appendIfPresent(params, key, value) {
	if (value !== undefined && value !== null && String(value).trim() !== '') {
		params.append(key, String(value).trim());
	}
}

function cleanValue(value) {
	const normalized = String(value || '').trim();
	return normalized || null;
}

function formatBlockCountLabel(count) {
	return `${count} block${count === 1 ? '' : 's'}`;
}

function sortByName(left, right, key) {
	return String(left?.[key] || '').localeCompare(String(right?.[key] || ''));
}

function groupBySection(entries = []) {
	const groups = new Map();

	entries.forEach((entry) => {
		const sectionId = entry.section?.id || entry.section_id || entry.id;
		const sectionName = entry.section?.section_name || 'Unknown Section';
		const key = String(sectionId);
		const programCode = entry.program_code || entry.section?.programs?.code || '-';
		const yearLevel = entry.section?.year_level || '-';

		if (!groups.has(key)) {
			groups.set(key, {
				key,
				headingLabel: 'Section',
				headingName: sectionName,
				subtitle: `Program: ${programCode} | Year: ${yearLevel}`,
				sheetName: sectionName,
				showSection: false,
				showTeacher: true,
				showVenue: true,
				programCode,
				yearLevel,
				entries: [],
				metaPills: [`Program: ${programCode}`, `Year: ${yearLevel}`],
			});
		}

		groups.get(key).entries.push(entry);
	});

	return Array.from(groups.values())
		.sort((left, right) => {
			const programCompare = String(left.programCode || '').localeCompare(String(right.programCode || ''));
			if (programCompare !== 0) return programCompare;

			const yearCompare = Number(left.yearLevel || 0) - Number(right.yearLevel || 0);
			if (yearCompare !== 0) return yearCompare;

			return sortByName(left, right, 'headingName');
		})
		.map((group) => ({
			...group,
			metaPills: [...group.metaPills, formatBlockCountLabel(group.entries.length)],
		}));
}

function groupByTeacher(entries = []) {
	const groups = new Map();

	entries.forEach((entry) => {
		const teacherId = entry.teacher?.id || entry.teacher_id || entry.id;
		const teacherName = entry.teacher?.name || 'Unassigned Teacher';
		const key = String(teacherId);
		const departments = Array.isArray(entry.teacher?.departments)
			? entry.teacher.departments
			: [];

		if (!groups.has(key)) {
			const subtitle = departments.length > 0
				? `Departments: ${departments.join(', ')}`
				: 'Departments: None';

			groups.set(key, {
				key,
				headingLabel: 'Teacher',
				headingName: teacherName,
				subtitle,
				sheetName: teacherName,
				showSection: true,
				showTeacher: false,
				showVenue: true,
				entries: [],
				metaPills: departments.length > 0 ? [...departments] : ['No department tag'],
			});
		}

		groups.get(key).entries.push(entry);
	});

	return Array.from(groups.values())
		.sort((left, right) => sortByName(left, right, 'headingName'))
		.map((group) => ({
			...group,
			metaPills: [...group.metaPills, formatBlockCountLabel(group.entries.length)],
		}));
}

function groupByVenue(entries = []) {
	const groups = new Map();

	entries.forEach((entry) => {
		const venueId = entry.venue?.id || entry.venue_id || entry.id;
		const venueName = entry.venue?.name || 'Unassigned Venue';
		const key = String(venueId);
		const venueType = entry.venue?.venue_type || '-';
		const venueSubtype = entry.venue?.venue_subtype || '-';

		if (!groups.has(key)) {
			groups.set(key, {
				key,
				headingLabel: 'Room / Venue',
				headingName: venueName,
				subtitle: `Type: ${venueType} | Subtype: ${venueSubtype}`,
				sheetName: venueName,
				showSection: true,
				showTeacher: true,
				showVenue: false,
				entries: [],
				metaPills: [`Type: ${venueType}`, `Subtype: ${venueSubtype}`],
			});
		}

		groups.get(key).entries.push(entry);
	});

	return Array.from(groups.values())
		.sort((left, right) => sortByName(left, right, 'headingName'))
		.map((group) => ({
			...group,
			metaPills: [...group.metaPills, formatBlockCountLabel(group.entries.length)],
		}));
}

export function getReportTypeConfig(reportType = 'section') {
	return REPORT_CONFIGS[reportType] || REPORT_CONFIGS.section;
}

export function getIsGroupedView(reportType, filters = {}) {
	const config = getReportTypeConfig(reportType);
	return !cleanValue(filters?.[config.primaryFilterKey]);
}

export function buildGroupedBoards(entries = [], reportType = 'section') {
	if (reportType === 'teacher') {
		return groupByTeacher(entries);
	}

	if (reportType === 'venue') {
		return groupByVenue(entries);
	}

	return groupBySection(entries);
}

export function buildHeadingName({
	reportType = 'section',
	filters = {},
	options = {},
	entries = [],
} = {}) {
	if (reportType === 'teacher') {
		if (!filters.teacherId) return null;

		const selected = (options.teachers || []).find((teacher) => teacher.id === filters.teacherId);
		if (selected?.name) return selected.name;

		return entries.find((entry) => entry.teacher?.name)?.teacher?.name || 'Selected Teacher';
	}

	if (reportType === 'venue') {
		if (!filters.venueId) return null;

		const selected = (options.venues || []).find((venue) => venue.id === filters.venueId);
		if (selected?.name) return selected.name;

		return entries.find((entry) => entry.venue?.name)?.venue?.name || 'Selected Venue';
	}

	if (!filters.sectionId) return null;

	const selected = (options.sections || []).find((section) => section.id === filters.sectionId);
	if (selected?.section_name) return selected.section_name;

	return entries.find((entry) => entry.section?.section_name)?.section?.section_name || 'Selected Section';
}

export function buildExportPayload({
	reportType = 'section',
	entries = [],
	extraSubjects = [],
	groupedBoards = [],
	isGroupedView = false,
	headingName = '',
} = {}) {
	const config = getReportTypeConfig(reportType);
	const fallbackName = headingName || `${reportType}_report`;

	return {
		entries,
		extraSubjects,
		sectionName: isGroupedView ? `${reportType}_report` : fallbackName,
		headingLabel: config.headingLabel,
		headingName,
		showSection: config.showSection,
		showTeacher: config.showTeacher,
		showVenue: config.showVenue,
		groupedView: isGroupedView,
		groupedBoards: isGroupedView ? groupedBoards : [],
	};
}

export async function getPrintExportFilterOptions(termId = null) {
	try {
		const sectionParams = new URLSearchParams();
		if (termId) sectionParams.append('term_id', termId);

		const sectionUrl = sectionParams.toString()
			? `/api/sections?${sectionParams.toString()}`
			: '/api/sections';

		const [termsRes, programsRes, sectionsRes, teachersRes, venuesRes] = await Promise.all([
			fetch('/api/academic-terms'),
			fetch('/api/programs'),
			fetch(sectionUrl),
			fetch('/api/teachers'),
			fetch('/api/venues'),
		]);

		const [termsJson, programsJson, sectionsJson, teachersJson, venuesJson] = await Promise.all([
			termsRes.json(),
			programsRes.json(),
			sectionsRes.json(),
			teachersRes.json(),
			venuesRes.json(),
		]);

		if (!termsRes.ok) throw new Error(termsJson.error || 'Failed to fetch terms.');
		if (!programsRes.ok) throw new Error(programsJson.error || 'Failed to fetch programs.');
		if (!sectionsRes.ok) throw new Error(sectionsJson.error || 'Failed to fetch sections.');
		if (!teachersRes.ok) throw new Error(teachersJson.error || 'Failed to fetch teachers.');
		if (!venuesRes.ok) throw new Error(venuesJson.error || 'Failed to fetch venues.');

		return {
			data: {
				terms: termsJson.data || [],
				programs: programsJson.data || [],
				sections: sectionsJson.data || [],
				teachers: teachersJson.data || [],
				venues: venuesJson.data || [],
			},
			error: null,
		};
	} catch (error) {
		console.error('[exportService.getPrintExportFilterOptions]', error);
		return {
			data: null,
			error: error.message,
		};
	}
}

export async function getPrintExportEntries(reportType = 'section', filters = {}) {
	try {
		const params = new URLSearchParams();

		appendIfPresent(params, 'report_type', reportType);
		appendIfPresent(params, 'term_id', filters.termId);
		appendIfPresent(params, 'program_id', filters.programId);
		appendIfPresent(params, 'year_level', filters.yearLevel);
		appendIfPresent(params, 'section_id', filters.sectionId);
		appendIfPresent(params, 'teacher_id', filters.teacherId);
		appendIfPresent(params, 'venue_id', filters.venueId);
		appendIfPresent(params, 'day', filters.day);
		appendIfPresent(params, 'department', filters.department);
		appendIfPresent(params, 'venue_type', filters.venueType);
		appendIfPresent(params, 'venue_subtype', filters.venueSubtype);

		const res = await fetch(`/api/reports/export?${params.toString()}`);
		const json = await res.json();

		if (!res.ok) throw new Error(json.error || 'Failed to fetch report data.');

		return {
			data: json.data || [],
			meta: json.meta || null,
			error: null,
		};
	} catch (error) {
		console.error('[exportService.getPrintExportEntries]', error);
		return {
			data: null,
			meta: null,
			error: error.message,
		};
	}
}

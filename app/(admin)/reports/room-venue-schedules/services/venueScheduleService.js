function appendIfPresent(params, key, value) {
	if (value !== undefined && value !== null && String(value).trim() !== '') {
		params.append(key, String(value).trim());
	}
}

export async function getVenueScheduleReport(filters) {
	try {
		const params = new URLSearchParams();

		appendIfPresent(params, 'term_id', filters.termId);
		appendIfPresent(params, 'program_id', filters.programId);
		appendIfPresent(params, 'year_level', filters.yearLevel);
		appendIfPresent(params, 'section_id', filters.sectionId);
		appendIfPresent(params, 'teacher_id', filters.teacherId);
		appendIfPresent(params, 'venue_id', filters.venueId);
		appendIfPresent(params, 'day', filters.day);
		appendIfPresent(params, 'venue_type', filters.venueType);
		appendIfPresent(params, 'venue_subtype', filters.venueSubtype);

		const res = await fetch(`/api/reports/venue?${params.toString()}`);
		const json = await res.json();

		if (!res.ok) throw new Error(json.error || 'Failed to fetch room/venue schedule report.');

		return {
			data: json.data || [],
			meta: json.meta || null,
			error: null,
		};
	} catch (error) {
		console.error('[venueScheduleService.getVenueScheduleReport]', error);
		return {
			data: null,
			meta: null,
			error: error.message,
		};
	}
}

export async function getVenueReportFilterOptions(termId = null) {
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
		console.error('[venueScheduleService.getVenueReportFilterOptions]', error);
		return {
			data: null,
			error: error.message,
		};
	}
}


import { NextResponse } from 'next/server';
import {
	countGroups,
	fetchReportEntries,
	parseReportFilters,
} from '../_shared/reportData';

const SUPPORTED_TYPES = new Set(['section', 'teacher', 'venue']);

export async function GET(request) {
	try {
		const { searchParams } = new URL(request.url);
		const reportType = String(searchParams.get('report_type') || 'section').toLowerCase();
		const filters = parseReportFilters(searchParams);

		if (!SUPPORTED_TYPES.has(reportType)) {
			return NextResponse.json(
				{ error: 'Invalid report_type. Use section, teacher, or venue.' },
				{ status: 400 }
			);
		}

		if (!filters.termId) {
			return NextResponse.json(
				{ error: 'term_id is required.' },
				{ status: 400 }
			);
		}

		const entries = await fetchReportEntries(filters);

		const totalGroups = reportType === 'teacher'
			? countGroups(entries, (entry) => entry.teacher?.id)
			: reportType === 'venue'
				? countGroups(entries, (entry) => entry.venue?.id)
				: countGroups(entries, (entry) => entry.section?.id);

		return NextResponse.json(
			{
				data: entries,
				meta: {
					report_type: reportType,
					total_entries: entries.length,
					total_groups: totalGroups,
					filters,
				},
			},
			{ status: 200 }
		);
	} catch (error) {
		console.error('[GET /api/reports/export]', error);
		return NextResponse.json(
			{ error: 'Failed to fetch report export data.' },
			{ status: 500 }
		);
	}
}


import { NextResponse } from 'next/server';
import {
	countGroups,
	fetchReportEntries,
	parseReportFilters,
} from '../_shared/reportData';

export async function GET(request) {
	try {
		const { searchParams } = new URL(request.url);
		const filters = parseReportFilters(searchParams);

		if (!filters.termId) {
			return NextResponse.json(
				{ error: 'term_id is required.' },
				{ status: 400 }
			);
		}

		const entries = await fetchReportEntries(filters);

		return NextResponse.json(
			{
				data: entries,
				meta: {
					total_entries: entries.length,
					total_teachers: countGroups(entries, (entry) => entry.teacher?.id),
					filters,
				},
			},
			{ status: 200 }
		);
	} catch (error) {
		console.error('[GET /api/reports/teacher]', error);
		return NextResponse.json(
			{ error: 'Failed to fetch teacher schedule report.' },
			{ status: 500 }
		);
	}
}


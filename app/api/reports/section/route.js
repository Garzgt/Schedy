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
					total_sections: countGroups(entries, (entry) => entry.section?.id),
					filters,
				},
			},
			{ status: 200 }
		);
	} catch (error) {
		console.error('[GET /api/reports/section]', error);
		return NextResponse.json(
			{ error: 'Failed to fetch section schedule report.' },
			{ status: 500 }
		);
	}
}


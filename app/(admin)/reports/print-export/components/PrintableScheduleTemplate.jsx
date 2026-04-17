import ScheduleTable from '@/app/(admin)/scheduling/manage/components/ScheduleTable';
import styles from './PrintableScheduleTemplate.module.css';

function scheduleTableProps({
	entries,
	extraSubjects,
	headingLabel,
	headingName,
	showSection,
	showTeacher,
	showVenue,
}) {
	return {
		entries,
		sectionName: headingName,
		bannerLabel: headingLabel,
		showSection,
		showTeacher,
		showVenue,
		showEntryActions: false,
		extraSubjects: extraSubjects || [],
		manualMode: false,
		manualTemplates: [],
		externalDragTemplate: null,
		clickPlacementMode: false,
		onCreateEntryFromTemplate: null,
	};
}

export default function PrintableScheduleTemplate({
	groupedView,
	groupedBoards,
	entries,
	extraSubjects,
	headingLabel,
	headingName,
	showSection,
	showTeacher,
	showVenue,
}) {
	if (groupedView) {
		return (
			<div className={styles.boardsWrap}>
				{groupedBoards.map((board, index) => (
					<div key={board.key || `${board.headingName}-${index}`} className={styles.boardCard}>
						<div className={styles.boardHeader}>
							<h3 className={styles.boardTitle}>
								{board.headingLabel}: {board.headingName}
							</h3>
							{board.subtitle ? (
								<p className={styles.boardSubtitle}>{board.subtitle}</p>
							) : null}
						</div>

						<div className={styles.metaRow}>
							{(board.metaPills || []).map((pill, pillIndex) => (
								<span
									key={`${board.key || board.headingName}-pill-${pillIndex}`}
									className={styles.metaPill}
								>
									{pill}
								</span>
							))}
						</div>

						<ScheduleTable
							{...scheduleTableProps({
								entries: board.entries,
								extraSubjects: board.extraSubjects,
								headingLabel: board.headingLabel,
								headingName: board.headingName,
								showSection: board.showSection,
								showTeacher: board.showTeacher,
								showVenue: board.showVenue,
							})}
						/>
					</div>
				))}
			</div>
		);
	}

	return (
		<div className={styles.singleWrap}>
			<ScheduleTable
				{...scheduleTableProps({
					entries,
					extraSubjects,
					headingLabel,
					headingName,
					showSection,
					showTeacher,
					showVenue,
				})}
			/>
		</div>
	);
}

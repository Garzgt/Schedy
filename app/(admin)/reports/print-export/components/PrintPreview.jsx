import PrintableScheduleTemplate from './PrintableScheduleTemplate';
import styles from './PrintPreview.module.css';

function formatCount(count, label) {
	return `${count} ${label}${count === 1 ? '' : 's'}`;
}

export default function PrintPreview({
	reportTypeLabel,
	entries,
	extraSubjects,
	groupedBoards,
	groupedView,
	headingLabel,
	headingName,
	showSection,
	showTeacher,
	showVenue,
}) {
	const boardCount = groupedView ? groupedBoards.length : 1;

	return (
		<section className={styles.preview}>
			<div className={styles.previewHeader}>
				<h2 className={styles.previewTitle}>Report Preview</h2>
				<span className={styles.previewType}>{reportTypeLabel}</span>
			</div>

			<p className={styles.previewSubtitle}>
				The preview below is the same data layout used for print and export files.
			</p>

			<div className={styles.summary}>
				{groupedView
					? `Showing ${formatCount(boardCount, 'grouped table')} and ${formatCount(entries.length, 'schedule block')}.`
					: `Showing ${formatCount(entries.length, 'schedule block')} in a single report table.`}
			</div>

			<PrintableScheduleTemplate
				groupedView={groupedView}
				groupedBoards={groupedBoards}
				entries={entries}
				extraSubjects={extraSubjects}
				headingLabel={headingLabel}
				headingName={headingName}
				showSection={showSection}
				showTeacher={showTeacher}
				showVenue={showVenue}
			/>
		</section>
	);
}

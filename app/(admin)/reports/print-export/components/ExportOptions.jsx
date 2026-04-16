import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import styles from './ExportOptions.module.css';

export default function ExportOptions({
	reportType,
	filters,
	optionSets,
	loading,
	hasData,
	exportingFormat,
	onReportTypeChange,
	onFilterChange,
	onRefresh,
	onClearFilters,
	onPrint,
	onExport,
}) {
	const isSectionReport = reportType === 'section';
	const isTeacherReport = reportType === 'teacher';
	const isVenueReport = reportType === 'venue';

	return (
		<div className={styles.panel}>
			<div className={styles.grid}>
				<Select
					label="Report Type"
					value={reportType}
					onChange={(event) => onReportTypeChange(event.target.value)}
					options={optionSets.reportTypes}
					placeholder="Select report type"
				/>

				<Select
					label="Academic Term"
					value={filters.termId}
					onChange={(event) => onFilterChange('termId', event.target.value)}
					options={optionSets.terms}
					placeholder="Select term"
				/>

				<Select
					label="Program"
					value={filters.programId}
					onChange={(event) => onFilterChange('programId', event.target.value)}
					options={optionSets.programs}
					placeholder="All programs"
				/>

				{isSectionReport && (
					<>
						<Select
							label="Year Level"
							value={filters.yearLevel}
							onChange={(event) => onFilterChange('yearLevel', event.target.value)}
							options={optionSets.yearLevels}
							placeholder="All year levels"
						/>

						<Select
							label="Section"
							value={filters.sectionId}
							onChange={(event) => onFilterChange('sectionId', event.target.value)}
							options={optionSets.sections}
							placeholder="All sections"
						/>
					</>
				)}

				{isTeacherReport && (
					<>
						<Select
							label="Department"
							value={filters.department}
							onChange={(event) => onFilterChange('department', event.target.value)}
							options={optionSets.departments}
							placeholder="All departments"
						/>

						<Select
							label="Teacher"
							value={filters.teacherId}
							onChange={(event) => onFilterChange('teacherId', event.target.value)}
							options={optionSets.teachers}
							placeholder="All teachers"
						/>
					</>
				)}

				{isVenueReport && (
					<>
						<Select
							label="Venue Type"
							value={filters.venueType}
							onChange={(event) => onFilterChange('venueType', event.target.value)}
							options={optionSets.venueTypes}
							placeholder="All venue types"
						/>

						<Select
							label="Venue Subtype"
							value={filters.venueSubtype}
							onChange={(event) => onFilterChange('venueSubtype', event.target.value)}
							options={optionSets.venueSubtypes}
							placeholder="All venue subtypes"
						/>

						<Select
							label="Room / Venue"
							value={filters.venueId}
							onChange={(event) => onFilterChange('venueId', event.target.value)}
							options={optionSets.venues}
							placeholder="All rooms/venues"
						/>
					</>
				)}

				<Select
					label="Day"
					value={filters.day}
					onChange={(event) => onFilterChange('day', event.target.value)}
					options={optionSets.days}
					placeholder="All days"
				/>

				<div className={styles.actions}>
					<Button
						variant="secondary"
						onClick={onRefresh}
						disabled={!filters.termId || loading}
					>
						Refresh
					</Button>

					<Button variant="ghost" onClick={onClearFilters}>
						Clear Filters
					</Button>

					<Button
						variant="secondary"
						onClick={onPrint}
						disabled={!filters.termId || !hasData || loading}
					>
						Print
					</Button>

					<Button
						variant="secondary"
						onClick={() => onExport('xlsx')}
						loading={exportingFormat === 'xlsx'}
						disabled={!filters.termId || !hasData || loading || exportingFormat === 'pdf'}
					>
						Export Excel
					</Button>

					<Button
						variant="secondary"
						onClick={() => onExport('pdf')}
						loading={exportingFormat === 'pdf'}
						disabled={!filters.termId || !hasData || loading || exportingFormat === 'xlsx'}
					>
						Export PDF
					</Button>
				</div>
			</div>
		</div>
	);
}

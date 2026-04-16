import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TIME_SLOTS = [
  '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00',
];

const TIME_LABELS = [
  '7:00 - 7:30', '7:30 - 8:00', '8:00 - 8:30', '8:30 - 9:00',
  '9:00 - 9:30', '9:30 - 10:00', '10:00 - 10:30', '10:30 - 11:00',
  '11:00 - 11:30', '11:30 - 12:00', '12:00 - 12:30', '12:30 - 1:00',
  '1:00 - 1:30', '1:30 - 2:00', '2:00 - 2:30', '2:30 - 3:00',
  '3:00 - 3:30', '3:30 - 4:00', '4:00 - 4:30', '4:30 - 5:00',
  '5:00 - 5:30',
];

function normalizeTimeShort(time) {
  return String(time || '').substring(0, 5);
}

function timeToMinutesValue(time) {
  const short = normalizeTimeShort(time);
  const [hours, minutes] = short.split(':').map(Number);
  return (Number(hours) || 0) * 60 + (Number(minutes) || 0);
}

function timeToIndex(time) {
  const idx = TIME_SLOTS.indexOf(time);
  if (idx !== -1) return idx;
  return TIME_SLOTS.indexOf(normalizeTimeShort(time));
}

function getRowSpan(startTime, endTime) {
  const diff = timeToMinutesValue(endTime) - timeToMinutesValue(startTime);
  if (diff <= 0) return 1;
  return Math.max(1, Math.round(diff / 30));
}

function formatSessionPart(part) {
  const labels = {
    lecture: 'Lec',
    lab: 'Lab',
    combined: 'Combined',
    ojt: 'OJT',
    practicum: 'Practicum',
    internship: 'Internship',
    field_study: 'Field Study',
  };

  return labels[part] || '';
}

function formatUnits(subject) {
  const lec = Number(subject?.credit_units || 0);

  if (subject?.subject_type === 'nstp') {
    const units = Number(subject?.credit_units || 3);
    return String(units);
  }

  if (subject?.subject_type === 'lecture_lab') {
    const lecUnits = Number(subject?.lec_units || 0);
    const labUnits = Number(subject?.lab_units || 0);
    return `${lecUnits} (${labUnits})`;
  }

  return String(lec);
}

function getSubjectUnits(subject) {
  if (subject?.subject_type === 'nstp') {
    return Number(subject?.credit_units || 3);
  }

  return Number(subject?.credit_units || 0);
}

function sanitizeForFile(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase();
}

function buildTimestamp() {
  const date = new Date();
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}${month}${day}_${hour}${minute}`;
}

function buildFileName(sectionName = '', extension = 'xlsx') {
  const sectionPart = sanitizeForFile(sectionName) || 'section';
  return `schedy_manage_schedule_${sectionPart}_${buildTimestamp()}.${extension}`;
}

function sanitizeSheetBaseName(name) {
  return String(name || '')
    .replace(/[\\/*?:[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function createUniqueSheetName(candidateName, usedNames = new Set()) {
  const base = sanitizeSheetBaseName(candidateName) || 'Manage Schedule';
  const maxLength = 31;
  let counter = 1;
  let name = base.slice(0, maxLength);

  while (usedNames.has(name.toLowerCase())) {
    counter += 1;
    const suffix = ` (${counter})`;
    name = `${base.slice(0, Math.max(1, maxLength - suffix.length))}${suffix}`;
  }

  usedNames.add(name.toLowerCase());
  return name;
}

function normalizeVisibility({
  showSection = false,
  showTeacher = true,
  showVenue = true,
} = {}) {
  return {
    showSection: Boolean(showSection),
    showTeacher: Boolean(showTeacher),
    showVenue: Boolean(showVenue),
  };
}

function toRgb(hex, fallback = [17, 24, 39]) {
  const safe = String(hex || '').trim().replace('#', '');
  if (!safe || (safe.length !== 3 && safe.length !== 6)) return fallback;

  const normalized = safe.length === 3
    ? safe.split('').map((char) => `${char}${char}`).join('')
    : safe;

  const value = Number.parseInt(normalized, 16);
  if (!Number.isFinite(value)) return fallback;

  return [
    (value >> 16) & 255,
    (value >> 8) & 255,
    value & 255,
  ];
}

function normalizeHexColor(hex, fallback = 'FFFFFF') {
  const safe = String(hex || '').trim().replace('#', '');
  if (!safe || (safe.length !== 3 && safe.length !== 6)) {
    return fallback.toUpperCase();
  }

  const normalized = safe.length === 3
    ? safe.split('').map((char) => `${char}${char}`).join('')
    : safe;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return fallback.toUpperCase();
  }

  return normalized.toUpperCase();
}

function toArgb(hex, fallback = 'FFFFFF') {
  return `FF${normalizeHexColor(hex, fallback)}`;
}

function createThinBorder() {
  const style = { style: 'medium', color: { argb: 'FF000000' } };

  return {
    top: style,
    left: style,
    right: style,
    bottom: style,
  };
}

function estimateWrappedLineCount(text, charsPerLine = 28) {
  const value = String(text || '');
  if (!value) return 1;

  return value
    .split('\n')
    .reduce((count, line) => count + Math.max(1, Math.ceil(line.length / charsPerLine)), 0);
}

async function loadExcelJs() {
  const excelJsModule = await import('exceljs/dist/exceljs.min.js');
  return excelJsModule.default || excelJsModule;
}

function downloadXlsxBuffer(buffer, fileName) {
  if (typeof window === 'undefined') {
    throw new Error('XLSX export is only available in browser mode.');
  }

  const blob = new Blob(
    [buffer],
    {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }
  );

  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

function buildEntryCellText(entry, visibility = {}) {
  const { showSection, showTeacher, showVenue } = normalizeVisibility(visibility);
  const code = entry?.subject?.subject_code || 'Unknown';
  const session = formatSessionPart(entry?.session_part);
  const lines = [session ? `${code} (${session})` : code];

  if (showSection) {
    lines.push(entry?.section?.section_name || 'N/A');
  }

  if (showTeacher) {
    lines.push(entry?.teacher?.name || 'N/A');
  }

  if (showVenue) {
    lines.push(entry?.venue?.name || 'N/A');
  }

  return lines.join('\n');
}

function buildEntryCellTextForPdf(entry, visibility = {}) {
  const { showSection, showTeacher, showVenue } = normalizeVisibility(visibility);
  const code = entry?.subject?.subject_code || 'Unknown';
  const session = formatSessionPart(entry?.session_part);
  const first = session ? `${code} (${session})` : code;

  const parts = [first];

  if (showSection) {
    parts.push(entry?.section?.section_name || 'N/A');
  }

  if (showTeacher) {
    parts.push(entry?.teacher?.name || 'N/A');
  }

  if (showVenue) {
    parts.push(entry?.venue?.name || 'N/A');
  }

  return parts.join(' | ');
}

function buildSubjectList(entries = [], extraSubjects = []) {
  const map = new Map();

  entries.forEach((entry) => {
    if (entry?.subject?.id && !map.has(entry.subject.id)) {
      map.set(entry.subject.id, entry.subject);
    }
  });

  extraSubjects.forEach((subject) => {
    if (subject?.id && !map.has(subject.id)) {
      map.set(subject.id, subject);
    }
  });

  return Array.from(map.values());
}

function buildGrid(entries = []) {
  const startMap = new Map();
  const occupiedMap = new Map();

  entries.forEach((entry) => {
    const dayIdx = DAYS.indexOf(entry?.day);
    const startIdx = timeToIndex(entry?.start_time);

    if (dayIdx < 0 || startIdx < 0) return;

    const span = Math.min(
      getRowSpan(entry?.start_time, entry?.end_time),
      TIME_SLOTS.length - startIdx
    );

    if (span <= 0) return;

    const startKey = `${startIdx}-${dayIdx}`;
    if (!startMap.has(startKey)) {
      startMap.set(startKey, {
        entry,
        span,
      });
    }

    for (let i = 0; i < span; i += 1) {
      occupiedMap.set(`${startIdx + i}-${dayIdx}`, entry);
    }
  });

  return {
    startMap,
    occupiedMap,
  };
}

function buildPayload({ entries = [], extraSubjects = [], visibility = {} } = {}) {
  const normalizedVisibility = normalizeVisibility(visibility);
  const subjectList = buildSubjectList(entries, extraSubjects);
  const totalUnits = subjectList.reduce((sum, subject) => sum + getSubjectUnits(subject), 0);
  const grid = buildGrid(entries);

  const scheduleRows = TIME_SLOTS.map((_, rowIdx) => {
    const row = [TIME_LABELS[rowIdx]];

    DAYS.forEach((_, dayIdx) => {
      const key = `${rowIdx}-${dayIdx}`;
      const startCell = grid.startMap.get(key);

      if (startCell) {
        row.push(buildEntryCellText(startCell.entry, normalizedVisibility));
        return;
      }

      row.push('');
    });

    return row;
  });

  return {
    grid,
    scheduleRows,
    subjectList,
    totalUnits,
    visibility: normalizedVisibility,
  };
}

function hasBoardData(payload) {
  return payload.grid.startMap.size > 0 || payload.subjectList.length > 0;
}

function buildExportBoards({
  entries = [],
  extraSubjects = [],
  headingLabel = 'Section',
  headingName = '',
  showSection = false,
  showTeacher = true,
  showVenue = true,
  groupedView = false,
  groupedBoards = [],
} = {}) {
  if (groupedView && Array.isArray(groupedBoards) && groupedBoards.length > 0) {
    return groupedBoards.map((group) => ({
      headingLabel: group?.headingLabel || 'Section',
      headingName:
        group?.headingName ||
        group?.sectionName ||
        group?.groupName ||
        'Unknown Section',
      subtitle:
        group?.subtitle ||
        `Program: ${group?.programCode || '-'} | Year: ${group?.yearLevel || '-'}`,
      entries: Array.isArray(group?.entries) ? group.entries : [],
      extraSubjects: Array.isArray(group?.extraSubjects) ? group.extraSubjects : [],
      visibility: {
        showSection:
          typeof group?.showSection === 'boolean' ? group.showSection : false,
        showTeacher:
          typeof group?.showTeacher === 'boolean' ? group.showTeacher : true,
        showVenue:
          typeof group?.showVenue === 'boolean' ? group.showVenue : true,
      },
      sheetName:
        group?.sheetName ||
        group?.headingName ||
        group?.sectionName ||
        group?.groupName ||
        'Schedule',
    }));
  }

  return [
    {
      headingLabel: headingLabel || 'Section',
      headingName: headingName || '',
      subtitle: '',
      entries,
      extraSubjects,
      visibility: {
        showSection,
        showTeacher,
        showVenue,
      },
      sheetName: headingName || 'Manage Schedule',
    },
  ];
}

function prepareExportBoards(config = {}) {
  const boards = buildExportBoards(config);

  return boards
    .map((board) => ({
      ...board,
      payload: buildPayload({
        entries: board.entries,
        extraSubjects: board.extraSubjects,
        visibility: board.visibility,
      }),
    }))
    .filter((board) => hasBoardData(board.payload));
}

function writeBoardToWorksheet(worksheet, board, payload) {
  const { grid, subjectList, totalUnits, visibility } = payload;

  worksheet.columns = [
    { width: 18 },
    { width: 24 },
    { width: 24 },
    { width: 24 },
    { width: 24 },
    { width: 24 },
    { width: 24 },
  ];

  worksheet.mergeCells(1, 1, 1, 7);
  const titleCell = worksheet.getCell(1, 1);
  titleCell.value = board?.headingName
    ? `Manage Schedules - ${board.headingLabel}: ${board.headingName}`
    : 'Manage Schedules';
  titleCell.font = {
    bold: true,
    size: 14,
    color: { argb: 'FF0F172A' },
  };
  titleCell.alignment = {
    vertical: 'middle',
    horizontal: 'left',
  };

  worksheet.mergeCells(2, 1, 2, 7);
  const generatedCell = worksheet.getCell(2, 1);
  generatedCell.value = board?.subtitle
    ? `Generated: ${new Date().toLocaleString('en-PH')} | ${board.subtitle}`
    : `Generated: ${new Date().toLocaleString('en-PH')}`;
  generatedCell.font = {
    size: 10,
    color: { argb: 'FF334155' },
  };
  generatedCell.alignment = {
    vertical: 'middle',
    horizontal: 'left',
  };

  const scheduleHeaderRow = 4;
  const scheduleStartRow = 5;
  worksheet.getRow(scheduleHeaderRow).height = 26;

  ['Time', ...DAYS].forEach((label, index) => {
    const cell = worksheet.getCell(scheduleHeaderRow, index + 1);
    cell.value = label;
    cell.font = {
      bold: true,
      size: 11,
      color: { argb: 'FFFFFFFF' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFDC2626' },
    };
    cell.border = createThinBorder();
  });

  TIME_SLOTS.forEach((_, rowIdx) => {
    const excelRow = scheduleStartRow + rowIdx;
    worksheet.getRow(excelRow).height = 30;

    const timeCell = worksheet.getCell(excelRow, 1);
    timeCell.value = TIME_LABELS[rowIdx];
    timeCell.font = {
      bold: true,
      size: 10,
      color: { argb: 'FF475569' },
    };
    timeCell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
    };
    timeCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF8FAFC' },
    };
    timeCell.border = createThinBorder();

    DAYS.forEach((_, dayIdx) => {
      const excelCol = dayIdx + 2;
      const key = `${rowIdx}-${dayIdx}`;
      const startCell = grid.startMap.get(key);
      const occupiedEntry = grid.occupiedMap.get(key);
      const cell = worksheet.getCell(excelRow, excelCol);
      cell.border = createThinBorder();

      if (startCell) {
        const bgColor = toArgb(startCell.entry?.subject?.color, '64748B');
        const fgColor = toArgb(startCell.entry?.subject?.text_color, 'FFFFFF');

        cell.value = buildEntryCellText(startCell.entry, visibility);
        cell.font = {
          bold: true,
          size: 10,
          color: { argb: fgColor },
        };
        cell.alignment = {
          vertical: 'middle',
          horizontal: 'left',
          wrapText: true,
        };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: bgColor },
        };
      } else if (occupiedEntry) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: toArgb(occupiedEntry?.subject?.color, 'F1F5F9') },
        };
      } else {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFFFFF' },
        };
      }
    });
  });

  grid.startMap.forEach((cellData, key) => {
    if (cellData.span <= 1) return;

    const [rowIdxRaw, colIdxRaw] = key.split('-');
    const rowIdx = Number(rowIdxRaw);
    const colIdx = Number(colIdxRaw);
    const startRow = scheduleStartRow + rowIdx;
    const endRow = startRow + cellData.span - 1;
    const col = colIdx + 2;

    worksheet.mergeCells(startRow, col, endRow, col);

    for (let row = startRow; row <= endRow; row += 1) {
      worksheet.getCell(row, col).border = createThinBorder();
    }
  });

  const subjectHeaderRow = scheduleStartRow + TIME_SLOTS.length + 2;
  worksheet.getRow(subjectHeaderRow).height = 24;
  ['Course Code', 'Course Title', 'Lec/(Lab) Units'].forEach((label, index) => {
    const cell = worksheet.getCell(subjectHeaderRow, index + 1);
    cell.value = label;
    cell.font = {
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: index === 2 ? 'center' : 'left',
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFDC2626' },
    };
    cell.border = createThinBorder();
  });

  let currentRow = subjectHeaderRow + 1;
  subjectList.forEach((subject) => {
    const estimatedLines = estimateWrappedLineCount(subject?.title || '', 28);
    worksheet.getRow(currentRow).height = Math.max(22, estimatedLines * 15);

    const codeCell = worksheet.getCell(currentRow, 1);
    codeCell.value = subject?.subject_code || '';
    codeCell.font = {
      bold: true,
      color: { argb: toArgb(subject?.text_color, '000000') },
    };
    codeCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: toArgb(subject?.color, 'F1F5F9') },
    };
    codeCell.border = createThinBorder();

    const titleCellBody = worksheet.getCell(currentRow, 2);
    titleCellBody.value = subject?.title || '';
    titleCellBody.alignment = {
      vertical: 'middle',
      horizontal: 'left',
      wrapText: true,
    };
    titleCellBody.border = createThinBorder();

    const unitCell = worksheet.getCell(currentRow, 3);
    unitCell.value = formatUnits(subject);
    unitCell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
    };
    unitCell.border = createThinBorder();

    currentRow += 1;
  });

  const totalRow = currentRow;
  worksheet.getRow(totalRow).height = 24;
  const totalLabelCell = worksheet.getCell(totalRow, 2);
  totalLabelCell.value = 'Total:';
  totalLabelCell.font = { bold: true };
  totalLabelCell.alignment = {
    vertical: 'middle',
    horizontal: 'right',
  };
  totalLabelCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8FAFC' },
  };
  totalLabelCell.border = createThinBorder();

  const totalValueCell = worksheet.getCell(totalRow, 3);
  totalValueCell.value = totalUnits;
  totalValueCell.font = { bold: true };
  totalValueCell.alignment = {
    vertical: 'middle',
    horizontal: 'center',
  };
  totalValueCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8FAFC' },
  };
  totalValueCell.border = createThinBorder();

  worksheet.getCell(totalRow, 1).border = createThinBorder();
}

export async function exportManageScheduleToXlsx({
  entries = [],
  extraSubjects = [],
  sectionName = '',
  headingLabel = 'Section',
  headingName = '',
  showSection = false,
  showTeacher = true,
  showVenue = true,
  groupedView = false,
  groupedBoards = [],
} = {}) {
  const preparedBoards = prepareExportBoards({
    entries,
    extraSubjects,
    headingLabel,
    headingName,
    showSection,
    showTeacher,
    showVenue,
    groupedView,
    groupedBoards,
  });

  if (preparedBoards.length === 0) {
    throw new Error('No schedule data available for export.');
  }

  const ExcelJS = await loadExcelJs();
  const workbook = new ExcelJS.Workbook();
  const usedSheetNames = new Set();

  preparedBoards.forEach((board, index) => {
    const worksheetName = createUniqueSheetName(
      board.sheetName || `${board.headingLabel || 'Schedule'} ${index + 1}`,
      usedSheetNames
    );

    const worksheet = workbook.addWorksheet(worksheetName);
    writeBoardToWorksheet(worksheet, board, board.payload);
  });

  const fileLabel = sectionName || headingName || (groupedView ? 'all_sections' : 'section');
  const buffer = await workbook.xlsx.writeBuffer();
  downloadXlsxBuffer(buffer, buildFileName(fileLabel, 'xlsx'));

  return {
    worksheetCount: preparedBoards.length,
  };
}

function renderPdfBoard(doc, board, payload, isFirstBoard = false) {
  if (!isFirstBoard) {
    doc.addPage();
  }

  const { grid, subjectList, totalUnits, visibility } = payload;

  doc.setFontSize(14);
  doc.text('Manage Schedules', 22, 24);

  doc.setFontSize(10);
  const headingText = board?.headingName
    ? `${board.headingLabel}: ${board.headingName}`
    : `${board.headingLabel || 'Section'}: All`;
  doc.text(headingText, 22, 36);

  let infoRowY = 46;
  if (board?.subtitle) {
    doc.text(board.subtitle, 22, infoRowY);
    infoRowY += 10;
  }

  doc.text(`Generated: ${new Date().toLocaleString('en-PH')}`, 22, infoRowY);

  const scheduleBody = TIME_SLOTS.map((_, rowIdx) => {
    const row = [TIME_LABELS[rowIdx]];

    DAYS.forEach((_, dayIdx) => {
      const key = `${rowIdx}-${dayIdx}`;
      const startCell = grid.startMap.get(key);

      if (startCell) {
        const bg = toRgb(startCell.entry?.subject?.color, [100, 116, 139]);
        const fg = toRgb(startCell.entry?.subject?.text_color, [255, 255, 255]);

        row.push({
          content: buildEntryCellTextForPdf(startCell.entry, visibility),
          styles: {
            fillColor: bg,
            textColor: fg,
            valign: 'middle',
          },
        });
        return;
      }

      const occupiedEntry = grid.occupiedMap.get(key);
      if (occupiedEntry) {
        const bg = toRgb(occupiedEntry?.subject?.color, [241, 245, 249]);
        row.push({
          content: '',
          styles: {
            fillColor: bg,
          },
        });
        return;
      }

      row.push('');
    });

    return row;
  });

  const subjectBody = subjectList.map((subject) => ([
    {
      content: subject?.subject_code || '',
      styles: {
        fillColor: toRgb(subject?.color, [241, 245, 249]),
        textColor: toRgb(subject?.text_color, [0, 0, 0]),
        fontStyle: 'bold',
      },
    },
    subject?.title || '',
    formatUnits(subject),
  ]));

  subjectBody.push([
    '',
    {
      content: 'Total:',
      styles: {
        fontStyle: 'bold',
        halign: 'right',
      },
    },
    {
      content: String(totalUnits),
      styles: {
        fontStyle: 'bold',
        halign: 'center',
      },
    },
  ]);

  const pageHeight = doc.internal.pageSize.getHeight();
  const topY = infoRowY + 6;
  const bottomMargin = 16;
  const gapBetweenTables = 6;

  let scheduleHeaderHeight = 14;
  let scheduleRowHeight = 11;
  let subjectHeaderHeight = 14;
  let subjectRowHeight = 10;

  const scheduleRows = TIME_SLOTS.length;
  const subjectRows = subjectBody.length;
  const availableHeight = pageHeight - bottomMargin - topY - gapBetweenTables;

  const requiredHeight =
    scheduleHeaderHeight +
    scheduleRows * scheduleRowHeight +
    subjectHeaderHeight +
    subjectRows * subjectRowHeight;

  if (requiredHeight > availableHeight) {
    const scale = availableHeight / requiredHeight;
    scheduleHeaderHeight = Math.max(10, Math.floor(scheduleHeaderHeight * scale));
    scheduleRowHeight = Math.max(8, Math.floor(scheduleRowHeight * scale));
    subjectHeaderHeight = Math.max(10, Math.floor(subjectHeaderHeight * scale));
    subjectRowHeight = Math.max(7, Math.floor(subjectRowHeight * scale));
  }

  const scheduleFontSize = Math.max(5.5, Math.min(7, scheduleRowHeight - 4 + 0.8));
  const subjectFontSize = Math.max(5.5, Math.min(8, subjectRowHeight - 2));
  const borderColor = [0, 0, 0];

  autoTable(doc, {
    startY: topY,
    head: [['Time', ...DAYS]],
    body: scheduleBody,
    theme: 'grid',
    margin: { left: 22, right: 22 },
    styles: {
      fontSize: scheduleFontSize,
      cellPadding: 1,
      overflow: 'ellipsize',
      lineColor: borderColor,
      lineWidth: 0.7,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [220, 38, 38],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      lineColor: borderColor,
      lineWidth: 0.7,
    },
    columnStyles: {
      0: {
        cellWidth: 74,
        halign: 'center',
        fillColor: [248, 250, 252],
        textColor: [71, 85, 105],
        fontStyle: 'bold',
      },
      1: { cellWidth: 118 },
      2: { cellWidth: 118 },
      3: { cellWidth: 118 },
      4: { cellWidth: 118 },
      5: { cellWidth: 118 },
      6: { cellWidth: 118 },
    },
    didParseCell: (data) => {
      if (data.section === 'head') {
        data.cell.styles.minCellHeight = scheduleHeaderHeight;
      }

      if (data.section === 'body') {
        data.cell.styles.minCellHeight = scheduleRowHeight;
      }
    },
  });

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 90) + gapBetweenTables,
    head: [['Course Code', 'Course Title', 'Lec/(Lab) Units']],
    body: subjectBody,
    theme: 'grid',
    margin: { left: 22, right: 22 },
    styles: {
      fontSize: subjectFontSize,
      cellPadding: 1,
      overflow: 'ellipsize',
      lineColor: borderColor,
      lineWidth: 0.7,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [220, 38, 38],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      lineColor: borderColor,
      lineWidth: 0.7,
    },
    columnStyles: {
      0: { cellWidth: 190 },
      1: { cellWidth: 472 },
      2: { cellWidth: 120, halign: 'center' },
    },
    didParseCell: (data) => {
      if (data.section === 'head') {
        data.cell.styles.minCellHeight = subjectHeaderHeight;
      }

      if (data.section === 'body') {
        data.cell.styles.minCellHeight = subjectRowHeight;
      }
    },
  });
}

export function exportManageScheduleToPdf({
  entries = [],
  extraSubjects = [],
  sectionName = '',
  headingLabel = 'Section',
  headingName = '',
  showSection = false,
  showTeacher = true,
  showVenue = true,
  groupedView = false,
  groupedBoards = [],
} = {}) {
  const preparedBoards = prepareExportBoards({
    entries,
    extraSubjects,
    headingLabel,
    headingName,
    showSection,
    showTeacher,
    showVenue,
    groupedView,
    groupedBoards,
  });

  if (preparedBoards.length === 0) {
    throw new Error('No schedule data available for export.');
  }

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  preparedBoards.forEach((board, index) => {
    renderPdfBoard(doc, board, board.payload, index === 0);
  });

  const fileLabel = sectionName || headingName || (groupedView ? 'all_sections' : 'section');
  doc.save(buildFileName(fileLabel, 'pdf'));
}

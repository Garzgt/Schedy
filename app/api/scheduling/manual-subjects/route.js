import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * GET /api/scheduling/manual-subjects
 * Query:
 *  - term_id (required)
 *  - section_id (required)
 *
 * Returns unscheduled subject session blocks that can be dragged into
 * the Manage Schedule table for manual placement.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const termId = searchParams.get('term_id');
    const sectionId = searchParams.get('section_id');

    if (!termId || !sectionId) {
      return NextResponse.json(
        { error: 'term_id and section_id are required.' },
        { status: 400 }
      );
    }

    const [{ data: term, error: termError }, { data: section, error: sectionError }] =
      await Promise.all([
        supabaseAdmin
          .from('academic_terms')
          .select('id, academic_year, semester')
          .eq('id', termId)
          .single(),
        supabaseAdmin
          .from('sections')
          .select(`
            id,
            term_id,
            section_name,
            year_level,
            curriculum_version_id,
            programs:program_id (code, name)
          `)
          .eq('id', sectionId)
          .single(),
      ]);

    if (termError || !term) {
      return NextResponse.json({ error: 'Term not found.' }, { status: 404 });
    }

    if (sectionError || !section) {
      return NextResponse.json({ error: 'Section not found.' }, { status: 404 });
    }

    if (section.term_id !== termId) {
      return NextResponse.json(
        { error: 'Section does not belong to the selected term.' },
        { status: 400 }
      );
    }

    const [{ data: subjects, error: subjectsError }, { data: existingEntries, error: existingError }] =
      await Promise.all([
        supabaseAdmin
          .from('subjects')
          .select(`
            id,
            subject_code,
            title,
            credit_units,
            subject_type,
            delivery_pattern,
            color,
            text_color,
            year_level,
            semester
          `)
          .eq('curriculum_version_id', section.curriculum_version_id)
          .eq('year_level', section.year_level)
          .eq('semester', term.semester)
          .order('subject_code', { ascending: true }),
        supabaseAdmin
          .from('schedule_entries')
          .select('id, subject_id, session_part, day, start_time, end_time')
          .eq('term_id', termId)
          .eq('section_id', sectionId),
      ]);

    if (subjectsError) throw subjectsError;
    if (existingError) throw existingError;

    const scheduledCount = (existingEntries || []).reduce((acc, entry) => {
      const key = `${entry.subject_id}:${entry.session_part}`;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const entriesBySubject = (existingEntries || []).reduce((acc, entry) => {
      if (!acc[entry.subject_id]) {
        acc[entry.subject_id] = [];
      }

      acc[entry.subject_id].push(entry);
      return acc;
    }, {});

    const blocks = [];

    (subjects || []).forEach((subject) => {
      if (subject.subject_type === 'nstp') return;

      const subjectEntries = entriesBySubject[subject.id] || [];

      if (subject.subject_type === 'lecture_only' && subject.delivery_pattern === 'flexible') {
        blocks.push(...buildFlexibleLectureBlocks(subject, section, subjectEntries));
        return;
      }

      const specs = getSessionSpecsForSubject(subject);

      specs.forEach((spec) => {
        const key = `${subject.id}:${spec.session_part}`;
        const alreadyScheduled = scheduledCount[key] || 0;
        const remaining = Math.max(0, spec.count - alreadyScheduled);

        for (let index = 0; index < remaining; index += 1) {
          blocks.push({
            id: `${subject.id}:${spec.session_part}:${index + 1}`,
            subject_id: subject.id,
            subject_code: subject.subject_code,
            title: subject.title,
            section_id: section.id,
            section_name: section.section_name,
            year_level: section.year_level,
            program_code: section.programs?.code || null,
            session_part: spec.session_part,
            duration_hours: spec.duration_hours,
            slot_count: Math.max(1, Math.round(spec.duration_hours * 2)),
            sequence: index + 1,
            total_for_part: spec.count,
            delivery_pattern: subject.delivery_pattern,
            option_label: null,
            color: subject.color || '#64748b',
            text_color: subject.text_color || '#ffffff',
          });
        }
      });
    });

    return NextResponse.json(
      {
        data: {
          term: {
            id: term.id,
            academic_year: term.academic_year,
            semester: term.semester,
          },
          section: {
            id: section.id,
            section_name: section.section_name,
            year_level: section.year_level,
            program_code: section.programs?.code || null,
            program_name: section.programs?.name || null,
          },
          blocks,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[GET /api/scheduling/manual-subjects] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load manual subject blocks.' },
      { status: 500 }
    );
  }
}

function getSessionSpecsForSubject(subject) {
  const creditUnits = Number(subject.credit_units || 0);

  if (subject.subject_type === 'lecture_lab') {
    if (subject.delivery_pattern === 'combined_lec_lab') {
      return [{ session_part: 'combined', count: 1, duration_hours: 5 }];
    }

    return [
      { session_part: 'lecture', count: 1, duration_hours: 2 },
      { session_part: 'lab', count: 1, duration_hours: 3 },
    ];
  }

  if (subject.subject_type === 'lecture_only') {
    if (subject.delivery_pattern === 'split_lecture_only') {
      return [{ session_part: 'lecture', count: 2, duration_hours: 1.5 }];
    }

    return [{ session_part: 'lecture', count: 1, duration_hours: 3 }];
  }

  if (subject.subject_type === 'pe') {
    return [{ session_part: 'lecture', count: 1, duration_hours: 2 }];
  }

  if (subject.subject_type === 'ojt') {
    return [{ session_part: 'ojt', count: 1, duration_hours: 6 }];
  }

  if (subject.subject_type === 'practicum') {
    if (creditUnits === 6) {
      return [{ session_part: 'practicum', count: 1, duration_hours: 6 }];
    }

    return [
      {
        session_part: 'practicum',
        count: creditUnits >= 9 ? 3 : 2,
        duration_hours: 3,
      },
    ];
  }

  if (subject.subject_type === 'internship') {
    return [{ session_part: 'internship', count: 2, duration_hours: 3 }];
  }

  if (subject.subject_type === 'field_study') {
    return [{ session_part: 'field_study', count: 2, duration_hours: 3 }];
  }

  return [{ session_part: 'lecture', count: 1, duration_hours: 3 }];
}

function getEntryDurationMinutes(entry) {
  const toMinutes = (timeValue) => {
    const [hours, minutes] = String(timeValue || '00:00')
      .slice(0, 5)
      .split(':')
      .map(Number);
    return (Number(hours) || 0) * 60 + (Number(minutes) || 0);
  };

  return toMinutes(entry.end_time) - toMinutes(entry.start_time);
}

function buildFlexibleLectureBlocks(subject, section, subjectEntries) {
  const lectureEntries = (subjectEntries || []).filter((entry) => entry.session_part === 'lecture');
  const totalScheduledMinutes = lectureEntries.reduce(
    (sum, entry) => sum + Math.max(0, getEntryDurationMinutes(entry)),
    0
  );

  const remainingMinutes = Math.max(0, 180 - totalScheduledMinutes);
  const splitCount = lectureEntries.filter((entry) => getEntryDurationMinutes(entry) === 90).length;
  const blocks = [];

  if (remainingMinutes <= 0) {
    return blocks;
  }

  if (remainingMinutes >= 180 && splitCount === 0) {
    blocks.push({
      id: `${subject.id}:lecture:flexible_single:1`,
      subject_id: subject.id,
      subject_code: subject.subject_code,
      title: subject.title,
      section_id: section.id,
      section_name: section.section_name,
      year_level: section.year_level,
      program_code: section.programs?.code || null,
      session_part: 'lecture',
      duration_hours: 3,
      slot_count: 6,
      sequence: 1,
      total_for_part: 1,
      delivery_pattern: subject.delivery_pattern,
      option_label: 'Single Day (3h)',
      color: subject.color || '#64748b',
      text_color: subject.text_color || '#ffffff',
    });

    blocks.push({
      id: `${subject.id}:lecture:flexible_split:1`,
      subject_id: subject.id,
      subject_code: subject.subject_code,
      title: subject.title,
      section_id: section.id,
      section_name: section.section_name,
      year_level: section.year_level,
      program_code: section.programs?.code || null,
      session_part: 'lecture',
      duration_hours: 1.5,
      slot_count: 3,
      sequence: 1,
      total_for_part: 2,
      delivery_pattern: subject.delivery_pattern,
      option_label: 'Split Flexible (1.5h x 2)',
      color: subject.color || '#64748b',
      text_color: subject.text_color || '#ffffff',
    });

    return blocks;
  }

  if (remainingMinutes >= 90) {
    const nextSequence = Math.min(2, splitCount + 1);

    blocks.push({
      id: `${subject.id}:lecture:flexible_split:${nextSequence}`,
      subject_id: subject.id,
      subject_code: subject.subject_code,
      title: subject.title,
      section_id: section.id,
      section_name: section.section_name,
      year_level: section.year_level,
      program_code: section.programs?.code || null,
      session_part: 'lecture',
      duration_hours: 1.5,
      slot_count: 3,
      sequence: nextSequence,
      total_for_part: 2,
      delivery_pattern: subject.delivery_pattern,
      option_label: 'Split Flexible (1.5h x 2)',
      color: subject.color || '#64748b',
      text_color: subject.text_color || '#ffffff',
    });
    return blocks;
  }

  blocks.push({
    id: `${subject.id}:lecture:flexible_remaining:1`,
    subject_id: subject.id,
    subject_code: subject.subject_code,
    title: subject.title,
    section_id: section.id,
    section_name: section.section_name,
    year_level: section.year_level,
    program_code: section.programs?.code || null,
    session_part: 'lecture',
    duration_hours: Number((remainingMinutes / 60).toFixed(2)),
    slot_count: Math.max(1, Math.round(remainingMinutes / 30)),
    sequence: 1,
    total_for_part: 1,
    delivery_pattern: subject.delivery_pattern,
    option_label: 'Flexible Remaining Session',
    color: subject.color || '#64748b',
    text_color: subject.text_color || '#ffffff',
  });

  return blocks;
}

# Manual Scheduling and Conflict Rules

This file documents behavior for manual placement, move, and delete operations after generation.

## 1) Manual Subject Pool Source

API:
- `GET /api/scheduling/manual-subjects?term_id=...&section_id=...`

Returns unscheduled manual blocks for a selected section.

Behavior highlights:
- filters subjects by section curriculum, year level, and term semester
- excludes NSTP from manual schedulable blocks
- computes expected session blocks per subject type/pattern
- supports flexible lecture-only options (`3h single` or `1.5h split`)

## 2) Manual Entry Creation

API:
- `POST /api/scheduling/entries`

Required body fields:
- `term_id`
- `section_id`
- `subject_id`
- `session_part`
- `day`
- `start_time`
- `end_time`

Validation performed:

1. term/section/subject existence and alignment
2. subject-year and section-year match
3. subject curriculum matches section curriculum
4. subject semester matches term semester
5. NSTP is blocked from manual timetable insert
6. time range validity (end > start)
7. duration matches subject session spec
8. session-part completion limits (no over-scheduling a part)
9. flexible lecture-only pattern rules (see section 5)

## 3) Auto-Assignment During Manual Create

Manual create does not require user-selected teacher/venue payload.

System auto-selects:

1. best qualified teacher for day/time
2. compatible available venue for day/time

If no teacher or venue is available, API returns 409 with user-focused suggestions.

## 4) Conflict Check Before Insert

Before insert, API runs full conflict checks against current term entries.

Possible blockers:
- teacher overlap
- venue overlap
- section overlap
- venue mismatch
- program-venue restriction
- Saturday restriction for Year 1 regular classes

If blocked:
- response status: `409`
- includes user message, summary, detailed reasons, and suggestions

## 5) Flexible Lecture-Only Manual Rules

For `lecture_only + flexible`:

- valid request duration only `90` or `180` minutes
- max weekly total for subject lecture = `180` minutes
- if first split block is `1.5h`, second split must also be `1.5h`
- split blocks must be on different days

## 6) Manual Move/Update Rules

API:
- `PUT /api/scheduling/entries/[id]`

Move or resource change triggers:
- status auto-set to `manually_adjusted`

Checks before save:

1. time range validity
2. teacher availability window for new slot
3. all conflict checks (excluding current entry id)

Blocked move returns 409 with actionable explanation payload.

## 7) Delete Operations

Entry-level delete:
- `DELETE /api/scheduling/entries/[id]`

Bulk delete by scope:
- `DELETE /api/scheduling/entries?term_id=...&scope=...`

Supported bulk scopes:
- `whole_term`
- `program`
- `section`
- `year_level`

## 8) Conflict Log APIs

Retrieve conflicts:
- `GET /api/scheduling/conflicts?term_id=...`

Mark resolved:
- `PUT /api/scheduling/conflicts/[id]` with `{ is_resolved: true }`

## 9) Operator Best Practices

1. Use generation first; use manual mode for edge cases.
2. Resolve assignment gaps (teacher/availability) before forcing manual moves.
3. Prefer correcting root constraints over repeated conflict overrides.
4. Review conflict suggestions in API/UI response before reattempting placement.

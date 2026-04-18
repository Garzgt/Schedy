# Database and API Reference (Scheduling Focus)

## 1) Core Database Enums

Important enum groups used by scheduling:

- term/section/teacher/venue status enums
- `subject_type`
  - `lecture_only`, `lecture_lab`, `pe`, `practicum`, `ojt`, `internship`, `field_study`, `nstp`
- `delivery_pattern`
  - `split_lec_lab`, `combined_lec_lab`, `flexible`, `single_day`, `split_lecture_only`
- generation enums
  - `generation_scope`, `regeneration_mode`
- conflict enum
  - `teacher_conflict`, `room_conflict`, `section_conflict`, `venue_mismatch`, `invalid_assignment`, `saturday_restriction`

## 2) Core Scheduling Tables

1. `academic_terms`
   - term selection and active term state

2. `sections`
   - section metadata
   - includes `saturday_blocked`

3. `subjects`
   - units, type, delivery pattern, venue requirements, colors

4. `teachers`
   - load/day limits and departments metadata

5. `teacher_availability`
   - day/time windows

6. `teacher_subject_assignments`
   - qualification mapping per term

7. `venues`
   - type/subtype and active status

8. `schedule_entries`
   - central timetable table

9. `schedule_conflicts`
   - conflict records and resolved state

10. `schedule_generation_logs`
    - generation summary and audit notes

11. `schedule_generation_runs` (optional but recommended)
    - cancellation/run-state persistence for cross-instance stop reliability

## 3) Main Scheduling APIs

### Generation APIs

1. `POST /api/scheduling/generate`
   - validate config
   - run engine
   - write entries/conflicts/log

2. `POST /api/scheduling/generate/cancel`
   - register cancel request for run id

### Manual Subject Pool

3. `GET /api/scheduling/manual-subjects`
   - return unscheduled draggable/manual blocks for selected section

### Schedule Entry CRUD

4. `GET /api/scheduling/entries`
   - list entries with optional filters

5. `POST /api/scheduling/entries`
   - create manual entry (auto teacher + auto venue selection)

6. `DELETE /api/scheduling/entries`
   - bulk delete by scope

7. `PUT /api/scheduling/entries/[id]`
   - update/move single entry with conflict validation

8. `DELETE /api/scheduling/entries/[id]`
   - delete single entry

### Conflict APIs

9. `GET /api/scheduling/conflicts`
   - list conflicts with filters

10. `PUT /api/scheduling/conflicts/[id]`
    - mark conflict resolved

## 4) Report Data Dependencies

Report pages read from scheduling entries and support grouped/single contexts.

NSTP reporting detail:
- NSTP subjects are included through first-year section mapping and attached as `extraSubjects`.

## 5) Configuration Payload Snapshot

Generation request shape:

```json
{
  "termId": "uuid",
  "scope": "single_section|multiple_sections|year_level|program|whole_term",
  "scopeTarget": {},
  "regenerationMode": "generate_unscheduled|replace_section|full_regeneration",
  "strategy": "auto_best|...",
  "executionProfile": "standard|fast_auto_retry",
  "variationIteration": 0,
  "sectionDayCapRules": [],
  "generationRunId": "uuid"
}
```

## 6) Minimal Operational Checklist

Before generation:

1. active term set
2. section data ready
3. teacher assignment + availability complete
4. venue data active and typed correctly
5. choose scope/mode/strategy intentionally

After generation:

1. check summary metrics
2. resolve conflicts/unassigned causes
3. manually adjust edge cases
4. export reports when stable

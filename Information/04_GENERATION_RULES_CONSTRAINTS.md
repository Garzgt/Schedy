# Generation Rules and Constraints (Current Implementation)

## 1) Time Grid Rules

- Day start: `07:00`
- Day end: `17:30`
- Slot interval: `30` minutes
- Valid days: Monday to Saturday
- No lunch break blocking in engine

## 2) Saturday and Year-Level Rules

- Year 1 sections are Saturday-blocked for regular classes.
- Restriction applies through `saturday_blocked` and year-level checks.
- Year 2 to Year 4 can use Saturday.

## 3) NSTP Rules

- Subject type `nstp` is skipped by generation engine.
- No NSTP schedule entries are written to timetable grid.
- Year 1 Saturday remains reserved policy-wise.
- NSTP is still shown in Course Code and reporting contexts via `extraSubjects` mapping for first-year sections.

## 4) Subject Pattern Rules

### 4.1 Lecture-Only

- Pattern `flexible`:
  - Option A: 3h single block
  - Option B fallback: 1.5h x 2 days

- Pattern `split_lecture_only`:
  - 1.5h x 2 sessions

### 4.2 Lecture-Lab

- `split_lec_lab`:
  - lecture: 2h
  - lab: 3h
  - separate days

- `combined_lec_lab`:
  - 5h continuous single-day block

### 4.3 PE / PATHFit

- subject type: `pe`
- duration: 2h once per week
- venue priority:
  1. PE AREA
  2. CONFERENCE HALL (fallback)

### 4.4 OJT / Practicum / Internship / Field Study

Current scheduling durations:

- `ojt`: 6h single session
- `practicum`:
  - 6 credits: 6h single session
  - 9+ credits: 3h x 3 sessions
  - otherwise: 3h x 2 sessions
- `internship`: 3h x 2 sessions
- `field_study`: 3h x 2 sessions

Venue for these special types is off-campus (`Off Campus / External`).

## 5) Teacher Assignment Rules

For a teacher to be selected for a slot, all must pass:

1. Qualified assignment exists for subject in current term.
2. Teacher is active.
3. Teacher is available on target day.
4. Slot is inside availability window.
5. No overlap with teacher existing entries.
6. Does not exceed `max_teaching_days` (unless already on same day).
7. Does not exceed `max_load_units`.

Load balancing preference:
- lighter-loaded eligible teachers rank first.

Policy note:
- teachers are not hard-locked by department for assignment.

## 6) Venue Mapping Rules

Default subject-to-venue logic:

1. `lecture_only` -> Lecture / General
2. `lecture_lab lecture part` -> Lecture / General
3. `lecture_lab lab part`:
   - BSIT -> Lab / Computer Lab
   - BSHM -> Lab venues (Kitchen or Function Hall)
4. `pe` -> Open Area / PE (with Shared Activity fallback)
5. special off-campus types -> Off Campus / External

Program restriction map:

- OLD CANTEEN: blocked for BSIT
- CL 1: BSIT only
- CL 2: BSIT only
- LIBRARY: BSIT only
- KITCHEN: BSHM only
- FUNCTION HALL: BSHM only

Special behavior:

- BSHM combined lecture-lab can fallback to lecture rooms when allowed by subtype logic.
- BSIT split lecture part can fallback to computer lab if no lecture venue is free.
- OFF CAMPUS is treated as virtual, so room-overlap check is bypassed there.

## 7) Conflict Rules

Conflict types:

1. `teacher_conflict`
2. `room_conflict`
3. `section_conflict`
4. `venue_mismatch`
5. `invalid_assignment` (program restriction)
6. `saturday_restriction`

Rule behavior:
- any detected conflict blocks blueprint commit for that subject placement
- multi-session subjects are all-or-nothing (partial placement is rejected)

## 8) Section Day-Cap and Density Rules

Engine applies these policies during placement:

- optional exact weekly class day caps per Program + Year
- daily unique subject cap (max 5)
- 1.5h session packing preference to avoid isolated short days
- long vacant gap reduction (3h+ gap penalty)
- non-consecutive day preference for split same-subject sessions when feasible

## 9) Scoped Generation Limitations

When using non-whole-term scopes:

- outside-scope sections remain fixed
- fixed outside entries can keep bottlenecks unresolved
- whole-term full regeneration often resolves cases scoped runs cannot

## 10) Practical Rule Summary

If a subject remains unassigned, common root causes are:

1. no qualified teacher assignment
2. teacher availability/load constraints
3. unavailable compatible venue
4. strict split/combined block requirements
5. scope lock pressure from outside fixed entries

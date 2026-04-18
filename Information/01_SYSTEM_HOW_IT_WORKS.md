# How Schedy Works

## 1) System Purpose

Schedy is an admin-operated scheduling system for PSU Sto. Tomas Campus.

Main objective:
- Produce term schedules across BSIT, BSBA, BEED, and BSHM.
- Enforce campus-specific scheduling constraints.
- Let admins generate, review, adjust, resolve conflicts, and export reports.

## 2) Main Architecture

Schedy follows a layered pattern:

1. UI Layer (App Router pages + components)
   - Setup, Generate, Manage, Conflicts, Reports pages.

2. Service Layer (client-side fetch wrappers)
   - UI calls service files.
   - Services call API routes with `fetch()`.

3. API Layer (Next.js route handlers)
   - Validates requests.
   - Reads/writes using `supabaseAdmin`.
   - Calls scheduling engine for generation.

4. Engine Layer (`lib/scheduling`)
   - Resolves patterns.
   - Selects teachers and venues.
   - Checks conflicts.
   - Produces blueprints and commits entries.

5. Data Layer (Supabase)
   - Central schedule table: `schedule_entries`.
   - Audit/log tables: `schedule_generation_logs`, `schedule_conflicts`.

## 3) Admin Module Flow

Typical workflow:

1. Activate term (`academic_terms`).
2. Prepare curriculum and subjects.
3. Prepare sections (with Year 1 Saturday block logic).
4. Prepare teachers:
   - Availability
   - Subject assignments
5. Prepare venues.
6. Open Scheduling Setup.
7. Configure scope, mode, strategy, day-cap rules.
8. Run Generate.
9. Review summary.
10. Resolve conflicts and/or manually adjust entries.
11. Export reports.

## 4) Generation Lifecycle (End to End)

When admin clicks Generate:

1. Setup config is loaded from session storage.
2. UI calls `POST /api/scheduling/generate`.
3. API validates:
   - scope
   - regeneration mode
   - strategy
   - optional exact day-cap rules
4. Engine loads context:
   - term
   - scoped sections
   - subjects
   - teachers
   - assignments
   - availability
   - venues
   - existing entries (campus-wide in term)
5. Engine runs strategy (or multiple strategies for Auto Best).
6. Pattern resolver creates blueprint sessions per subject.
7. Conflict checker validates each blueprint.
8. Engine commits schedule entries and conflict logs.
9. Engine creates generation log with notes and diagnostics.
10. API returns summary metrics.

## 5) Core Scheduling Data Principle

All schedule views are powered by one table: `schedule_entries`.

Views:
- Section schedule view
- Teacher schedule view
- Room/Venue schedule view

Each view changes labels, but reads from the same underlying entry records.

## 6) NSTP Handling in the Current System

Important:
- NSTP is skipped by the generation engine and does not create `schedule_entries`.
- For first-year sections, NSTP subjects are still surfaced in Course Code lists and reports as `extraSubjects`.
- This is done by mapping first-year section curriculum + semester to NSTP subjects.

Result:
- Grid timetable excludes NSTP blocks.
- Course Code table/report context still shows NSTP subject presence for first-year sections.

## 7) Reports and Export Model

Reports are generated from filtered schedule entries, then grouped as needed:

- Section grouped/single
- Teacher grouped/single
- Venue grouped/single

Print/Export supports:
- PDF
- XLSX

Exports now include `extraSubjects` so NSTP visibility remains consistent in printable/exported outputs.

## 8) Generation Diagnostics

Generation summary includes:
- Entries generated
- Conflicts detected
- Unassigned subjects
- Strategy used
- Optional scoped rebalance notes
- Optional issue diagnosis and adjustment guide

This summary is persisted in `schedule_generation_logs` for audit and review.

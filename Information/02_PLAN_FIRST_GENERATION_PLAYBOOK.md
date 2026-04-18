# Plan-First Generation Playbook

Use this before every Generate run.

## 1) Why Plan First

Generation is constraint-heavy. Bad inputs create avoidable conflicts, retries, and manual rework.

Plan-first avoids:
- unnecessary full regenerations
- repeated unassigned subjects
- teacher/venue bottlenecks caused by incomplete setup

## 2) Pre-Generation Readiness Checklist

Confirm all are true before you click Generate:

1. Active term exists and is correct.
2. Sections are created for target scope.
3. Subjects exist for each section curriculum/year/semester.
4. Teacher-subject assignments are complete for this term.
5. Teacher availability is filled for expected days/hours.
6. Required venues are active and configured with correct type/subtype.
7. Year 1 sections have Saturday blocked (NSTP policy).

If any item is missing, fix setup first.

## 3) Decide Scope First

Choose the smallest scope that matches your goal:

- Single Section: one section cleanup.
- Multiple Sections: selected sections only.
- Year Level: one program + one year.
- Program: one department/program for the term.
- Whole Term: all active sections in term.

Rule of thumb:
- If cross-department resource pressure exists, use Whole Term.

## 4) Decide Regeneration Mode Second

Choose mode based on risk and intent:

1. Generate Unscheduled Only
   - safest first run
   - keeps all existing entries

2. Replace Section Schedules
   - clears schedule entries inside selected scope
   - outside scope remains fixed

3. Full Regeneration
   - clears all term schedules and rebuilds
   - allowed only with Whole Term

## 5) Decide Strategy Third

Recommended start:
- `auto_best`

Use specialized strategies when needed:
- `session_density_first` for many split/short sessions
- `bottleneck_rescue` for long blocks and split bottlenecks
- `venue_pressure_constraints` for venue-heavy schedules
- `day_cap_tightest_first` when exact day-cap rules are configured

## 6) Configure Program-Year Exact Day Rules (Optional)

Use when policy requires exact weekly class days for cohorts.

Example:
- BSIT Year 1 = exactly 4 class days per week
- BSBA Year 3 = exactly 3 class days per week

These rules are term-scoped and saved per active term in local storage.

## 7) Run Checklist

Before pressing Generate:

1. Scope is correct.
2. Mode is correct.
3. Strategy is intentional.
4. Day-cap rules are reviewed.
5. You are aware of destructive behavior (for Full Regeneration).

## 8) Post-Run Triage Checklist

After generation:

1. Check totals:
   - entries generated
   - conflicts detected
   - unassigned subjects
2. Read generation notes.
3. If issues remain:
   - review conflict/unassigned diagnosis lines
   - use suggested adjustment guide
4. For scoped `generate_unscheduled` runs with issues:
   - use Replace Section retry
5. For whole-term optimization attempts:
   - use reroll alternative (variation iteration)

## 9) Recommended Iteration Pattern

1. Start: Program or Year Level + Generate Unscheduled + Auto Best
2. If unresolved: Replace Section + same scope
3. If still unresolved due cross-scope locking: Whole Term + Full Regeneration
4. If still unresolved but close: reroll alternative and compare outcomes
5. Finalize manually in Manage page for remaining edge cases

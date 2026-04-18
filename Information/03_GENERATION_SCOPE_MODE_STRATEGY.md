# Generation Scope, Mode, and Strategy Reference

## 1) Scope Types

Generation supports five scopes.

1. `single_section`
   - Requires: `scopeTarget.section_id`

2. `multiple_sections`
   - Requires: `scopeTarget.section_ids` (array)

3. `year_level`
   - Requires: `scopeTarget.program_id` and `scopeTarget.year_level`

4. `program`
   - Requires: `scopeTarget.program_id`

5. `whole_term`
   - Requires: no additional target fields

## 2) Regeneration Modes

1. `generate_unscheduled`
   - Keeps existing entries.
   - Only attempts currently unscheduled subjects.

2. `replace_section`
   - Clears entries for scoped sections at commit time.
   - Rebuilds selected scope.

3. `full_regeneration`
   - Clears all term entries and rebuilds from scratch.
   - Valid only with `whole_term` scope.

## 3) Strategy Options

Available strategy keys:

1. `auto_best` (recommended)
2. `day_cap_tightest_first`
3. `session_density_first`
4. `bottleneck_rescue`
5. `venue_pressure_constraints`
6. `year_desc_constraints`
7. `constraints_only`
8. `constraints_reverse_subjects`
9. `year_asc_constraints`
10. `year_asc_reverse_subjects`
11. `year_desc_reverse_subjects`

## 4) Auto Best Behavior

`auto_best` runs multiple candidate strategies and keeps the best result.

Selection behavior:
- compares generated entries, unassigned count, and conflicts
- can stop early when conflict-free and fully assigned result is found
- uses a capped candidate list (current cap is 6 strategy runs)

## 5) Scoped Rebalance Behavior

When scope is not whole-term, engine can attempt local rebalance passes if unresolved subjects remain.

Two rebalance styles can be triggered:

1. neighbor scoped rebalance
   - includes nearby sections to unlock blocked placements

2. in-scope ordering rebalance
   - retries section ordering variants inside scope

Rebalance diagnostics are written into generation notes.

## 6) UI Auto-Retry Behavior

Generate page adds a client-side smart retry:

- if run started as `generate_unscheduled`
- and scope is not `whole_term`
- and result still has conflicts/unassigned

Then UI can auto-retry with:
- `regenerationMode = replace_section`
- `executionProfile = fast_auto_retry`

## 7) Reroll Alternative Behavior

Reroll is available when:
- scope = `whole_term`
- regeneration mode = `full_regeneration`

Reroll increments `variationIteration` and reorders strategy/section tie-break behavior to generate alternative valid layouts.

## 8) Exact Day-Cap Rules

Optional payload field:

`sectionDayCapRules: Array<{ program_id, program_code?, year_level, max_days_per_week }>`

Validation rules:
- year level must be positive integer
- max days must be integer from 1 to 6
- deduplicated by `program_id + year_level`

Effect:
- constrains matched sections to exact weekly class day limits
- influences strategy behavior and summary diagnostics

## 9) Execution Profile

API supports:

1. `standard`
2. `fast_auto_retry`

`fast_auto_retry` is tuned for reduced search budgets during quick follow-up reruns.

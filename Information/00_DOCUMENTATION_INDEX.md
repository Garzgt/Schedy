# Schedy System Documentation Index

This folder contains the working documentation for how Schedy works, how generation behaves, and what rules are currently enforced by code and project policy.

## Files

1. `01_SYSTEM_HOW_IT_WORKS.md`
   - End-to-end system flow and major modules.

2. `02_PLAN_FIRST_GENERATION_PLAYBOOK.md`
   - Practical planning workflow before clicking Generate.

3. `03_GENERATION_SCOPE_MODE_STRATEGY.md`
   - Scope, regeneration mode, strategy, and day-cap rule reference.

4. `04_GENERATION_RULES_CONSTRAINTS.md`
   - Core scheduling rules and constraints (time, subject, teacher, venue, conflicts).

5. `05_MANUAL_SCHEDULING_CONFLICT_RULES.md`
   - Manual entry creation, move rules, and conflict handling.

6. `06_STOP_CANCEL_AND_RUN_STATE.md`
   - Stop button behavior, cancellation lifecycle, and persistent run-state table.

7. `07_UI_UX_AND_DEVELOPMENT_RULES.md`
   - UI, theme, responsiveness, and code architecture rules.

8. `08_DATABASE_AND_API_REFERENCE.md`
   - Key schema and API endpoint reference for scheduling features.

## Suggested Reading Order

1. Start with `01_SYSTEM_HOW_IT_WORKS.md`.
2. Read `02_PLAN_FIRST_GENERATION_PLAYBOOK.md` before operating generation.
3. Keep `04_GENERATION_RULES_CONSTRAINTS.md` open while debugging unassigned/conflict results.
4. Use `06_STOP_CANCEL_AND_RUN_STATE.md` if Stop behavior is being audited in production.

## Scope Note

These docs are based on current repository behavior (engine, API routes, setup/generate pages, and project rules files). If code changes, update these files to keep operations aligned.

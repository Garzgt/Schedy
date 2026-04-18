# UI, UX, and Development Rules

This is a consolidated operational rule list from project guidance and current repository instructions.

## 1) Theme and Color Rules

Primary direction:
- light theme
- red as primary accent

Approved red palette:
- `#ef4444`
- `#dc2626`
- `#b91c1c`
- `#7f1d1d`

Rule:
- prefer hardcoded hex values in components and CSS modules

## 2) Sidebar Rules (Current)

Canonical sidebar rule from repository instructions:

1. Sidebar must match light content shell.
2. Do not use separate dark-theme sidebar.
3. Sidebar background should be light (white/light gray), not dark charcoal.
4. Sidebar text/icons/hover/active states must reuse red + neutral palette already used by content area.

Implementation note:
- if older docs mention dark-red sidebar styling, follow latest repository sidebar instruction above.

## 3) Responsiveness Rules

Mandatory behavior:

- mobile-first layouts
- support breakpoints `sm`, `md`, `lg`, `xl`
- touch targets at least 44x44 on mobile
- stack content vertically on small screens

## 4) Loading and Feedback Rules

1. Avoid blank loading states.
2. Use skeletons for major data loads.
3. Use toasts for success/error/warning/info feedback.
4. Disable actions while submitting.

## 5) Realtime Rules

Use Supabase realtime where needed.

Typical high-value tables:
- `schedule_entries`
- `schedule_conflicts`
- `schedule_generation_logs`
- `academic_terms`
- `sections`
- `teachers`
- `venues`

Lifecycle rule:
- subscribe on mount, unsubscribe on unmount.

## 6) Styling Architecture Rules

Expected split:

1. CSS Modules
   - component-specific layout/state/effects

2. Tailwind
   - optional utility usage where already adopted

3. Global styles
   - shared animations/scale/tokens

## 7) Animation Rules

- keep animations subtle and fast (roughly 200-300ms)
- reuse shared animation definitions
- avoid ad-hoc inline animation logic

## 8) Service/API Architecture Rules

1. UI components call feature services.
2. Services call API routes using `fetch()`.
3. API routes use `supabaseAdmin`.
4. Browser client/realtime uses `supabaseClient`.

## 9) Error Handling Rules

1. Wrap async operations in try/catch.
2. Return user-friendly error messages.
3. Log technical details server-side for debugging.
4. Do not expose raw DB internals to users.

## 10) Next.js Dynamic Route Rule

For dynamic route handlers in Next.js app router:
- treat `params` as async and `await params` before use.

## 11) Accessibility Rules

1. semantic HTML
2. keyboard navigation support
3. focus management in dialogs/modals
4. proper heading hierarchy
5. sufficient color contrast

## 12) General Quality Rules

1. validate forms client-side and server-side
2. prevent duplicate submits
3. optimize expensive renders where needed
4. paginate large lists

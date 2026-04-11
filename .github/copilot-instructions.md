## Sidebar Color & Theme Rules

- The app uses a light theme: white main content with red as the primary accent.
- The sidebar must visually match the main content theme.
- Do NOT create a separate dark theme for the sidebar.

### Sidebar background
- Use a light background that matches the main content shell:
  - Prefer the same light gray/white that wraps the content section.
  - Avoid dark charcoal backgrounds like #1e1e2e.

### Sidebar colors
- Primary accent color: project red palette (#ef4444, #dc2626, #b91c1c, #7f1d1d).
- Sidebar text, icons, borders, and hover states must reuse:
  - The same red accent colors as buttons, tabs, cards, etc.
  - Neutral grays already used in main content text and borders.
- Do NOT introduce new, unrelated colors just for the sidebar.

### Implementation guidelines
- Keep the main content background white (`#ffffff`) or the existing light gray; do not change it.
- Sidebar background should be a light color (white or light gray) that blends with the content area, not a full dark block.
- Active/hover navigation items:
  - Use red border/background + white text, matching button styles.
- Prefer hardcoded hex values from the existing palette instead of random new colors.
- When editing `AdminSidebar.jsx` or `AdminSidebar.module.css`, always:
  - Match the sidebar’s look to the cards and header area (same family of colors),
  - Avoid dark-theme styles unless explicitly requested.
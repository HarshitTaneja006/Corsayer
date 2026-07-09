## Task 10 Report

### What I implemented
- Added `CompassLoader` to the home loading branch with `next/dynamic` and `{ ssr: false }`, then overlaid it centered on top of the existing `HeroSkeleton` shimmer.
- Updated the error state in `src/app/page.tsx` to include the compass loader, kept the existing copy, and applied `font-display` to the error title.
- Reworked `EmptyStatePrompt` so the compass loader appears above the existing title, description, and action while keeping the component props intact.

### What I tested
- Ran `bun run lint`
- Result: `eslint .` completed successfully with exit code `0`

### Files changed
- `src/app/page.tsx`
- `src/components/empty-state-prompt.tsx`
- `.superpowers/sdd/task-10-report.md`

### Self-review findings
- The loading state still preserves the existing skeleton row structure and now adds a centered compass overlay as requested.
- The error state keeps the same wording and now has the requested compass treatment plus the display font on the title.
- `EmptyStatePrompt` still accepts the same props, but the old icon circle is intentionally no longer rendered.

### Concerns / manual checks
- I did not run a browser-based visual pass in this session, so the loader composition has not been manually checked under network throttling or reduced-motion settings.

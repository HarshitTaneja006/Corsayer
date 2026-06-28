# Task 15-b — sidebar-home-detail-polisher

## Goal
4 focused styling + feature improvements on top of the stable Corsair console:
1. Sidebar visual hierarchy (dividers + gold-dot headings) + new hover-to-expand profile card.
2. Home "Your Activity" timeline widget (above Continue Watching rail).
3. Detail hero typography hierarchy (drop-shadow title, gradient tagline, drop-shadow rating, line-clamp overview, Quick Info pill row).
4. MetaCard hover polish (gold glow + slide-in arrow + "Click to copy" hint).

## Files touched
- `src/components/sidebar.tsx`
- `src/views/home-view.tsx`
- `src/views/detail-view.tsx`

## Verification
- `bun run lint` → 0 errors.
- `tail dev.log` → all "✓ Compiled" / "GET / 200" — no warnings, no errors.

## Implementation notes
- `ProfileCard` pulls `displayName`, `memberSince`, `setDisplayName` from `useApp` (no store schema changes).
- `ActivityTimeline` reuses `timeAgo` helper placed at top of `home-view.tsx` per spec.
- MetaCard now has an optional `hint` prop; only the Share card passes "Click to copy".
- All animations use existing `motion` (framer-motion) and Tailwind v4 utilities — no new CSS added.

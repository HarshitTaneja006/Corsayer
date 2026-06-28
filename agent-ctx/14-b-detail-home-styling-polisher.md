# Task 14-b: Detail View, Home View, AppShell, and Styling Polish

## Agent: detail-home-styling-polisher

## Summary
Comprehensive improvements to Detail view (iframe sandbox UX, cast section, enhanced metadata grid, download button), Home view (stats bar, new releases rail, enhanced CTA), page transitions with Framer Motion, and global styling polish across PosterCard, ContentRail, HeroCarousel, Footer, and Topbar components.

## Files Modified
1. `/home/z/my-project/src/views/detail-view.tsx` - Iframe sandbox fix (allow-popups, allow attr, 15s timeout fallback, loading overlay), Cast section with initials-fallback avatars, expanded 6-card metadata grid (Language, Rating, Share), Download button for native-hls
2. `/home/z/my-project/src/views/home-view.tsx` - Quick Stats Bar, New Releases rail (year>=2024), Enhanced Debrid CTA with animated gradient border + "Learn more" link
3. `/home/z/my-project/src/lib/catalog.ts` - Added cast data to 6 titles (Avengers: Endgame, Joker, Breaking Bad, The Dark Knight, Parasite, Dune: Part Two)
4. `/home/z/my-project/src/components/app-shell.tsx` - Framer Motion AnimatePresence + motion.div for page transitions
5. `/home/z/my-project/src/app/page.tsx` - Pass viewKey to AppShell, switch/case render logic
6. `/home/z/my-project/src/components/poster-card.tsx` - Golden glow shadow, play-pulse animation, rating badge scale-up
7. `/home/z/my-project/src/components/content-rail.tsx` - Always-visible scroll arrows, right-edge fade gradient
8. `/home/z/my-project/src/components/hero-carousel.tsx` - Progress bar at bottom during 7s auto-rotation
9. `/home/z/my-project/src/components/footer.tsx` - Compact layout, border-primary/20 top border
10. `/home/z/my-project/src/components/topbar.tsx` - Search bar glow on focus
11. `/home/z/my-project/src/app/globals.css` - Added animate-gradient-rotate, rail-fade-r, play-pulse utilities and keyframes

## Verification
- `bun run lint`: 0 errors
- Dev server: All ✓ Compiled, no errors
- GET / 200

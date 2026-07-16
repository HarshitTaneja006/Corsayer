# Corsayer

**Self-Hosted Media Center & Discovery Platform**

Corsayer is an open-source, self-hosted media center that helps you discover, track, and watch movies and TV shows. It uses TMDB (The Movie Database) for metadata, provides personalized recommendations, and lets you connect your own streaming sources for a unified viewing experience.

## Features

### Discovery & Tracking
- **TMDB-powered browsing**: Trending, popular, top-rated movies and TV shows
- **Personalized recommendations**: "Top Picks for You" based on your watch history
- **Watchlist & History**: Track what you want to watch and what you've seen
- **Continue Watching**: Resume playback where you left off
- **Person profiles**: Browse actors, directors, and their filmographies

### Player
- **Multi-source playback**: Switch between streaming sources instantly
- **Cloud storage integration**: Connect Real-Debrid, Premiumize, or AllDebrid for high-speed playback
- **Self-hosted scrapers**: Integrate with Jackett, Prowlarr, or custom scraper endpoints
- **TV episode support**: Season/episode picker with stills and synopses
- **Keyboard shortcuts**: Full keyboard navigation for playback control
- **Up Next**: Auto-play next episode for TV shows

### User Experience
- **Command palette** (⌘K): Search with advanced filters (type, year, genre)
- **Hero video backdrops**: Netflix-style muted trailer autoplay on hero banner
- **Gallery lightbox**: Browse backdrop images with keyboard navigation
- **Share links**: Copy a link that opens directly to a title
- **Responsive design**: Works on desktop, tablet, and mobile

### Security
- API keys encrypted with AES-256-GCM
- Rate limiting on all API endpoints
- Sandboxed iframe playback with configurable security levels
- Input validation with Zod on every route

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **Database**: Prisma ORM + SQLite
- **State**: Zustand (client) + TanStack Query (server)
- **Player**: HLS.js for direct stream playback

## Getting Started

### Prerequisites
- Node.js 18+ or Bun
- A TMDB API key (free at [themoviedb.org](https://www.themoviedb.org/settings/api))

### Installation

```bash
# Clone the repository
git clone https://github.com/HarshitTaneja006/corsayer.git
cd corsayer

# Install dependencies
bun install

# Set up environment variables
cp .env.example .env
# Edit .env and add your TMDB_API_KEY

# Initialize the database
bun run db:push

# Start the development server
bun run dev
```

### Environment Variables

```env
DATABASE_URL=file:./db/custom.db
TMDB_API_KEY=your_tmdb_api_key_here
ENCRYPTION_KEY=your_32_byte_hex_encryption_key
```

## Configuration

### Streaming Sources
Corsayer supports multiple streaming source types:
- **Embed providers**: Pre-configured public embed endpoints (VidLink, VidSrc, etc.)
- **Cloud storage (Debrid)**: Connect your Real-Debrid, Premiumize, or AllDebrid account
- **Self-hosted scrapers**: Integrate Jackett, Prowlarr, or custom scraper endpoints

All sources are user-configured. Corsayer does not include or host any content.

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| ⌘K / Ctrl+K | Open search |
| / | Focus search |
| W | Open watchlist |
| H | Open history |
| , | Open settings |
| ? | Show shortcuts |
| Space/K | Play/Pause (player) |
| F | Fullscreen (player) |
| ←/→ | Seek ±10s (player) |

## Legal

Corsayer is a frontend media center application. It does not host, stream, or distribute any content. All content is accessed through user-configured external sources. Users are responsible for ensuring they have the legal right to access any content they stream through Corsayer.

This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

MIT License - see [LICENSE](LICENSE) for details.

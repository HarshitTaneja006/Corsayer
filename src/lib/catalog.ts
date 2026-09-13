import type { Title, ContentRail } from "./types";

/**
 * TMDB image CDN is public (no API key required for serving images).
 * This built-in catalog makes Corsayer look production-ready out of the box
 * even without a TMDB API key configured. When CORSAYER_TMDB_KEY is set,
 * the /api/tmdb route can fetch live data instead.
 */

export const TMDB_IMG = "https://image.tmdb.org/t/p";
export const posterUrl = (p: string | null, size: "w200" | "w342" | "w500" = "w342") =>
  p ? `${TMDB_IMG}/${size}${p}` : "";
export const backdropUrl = (p: string | null, size: "w780" | "w1280" | "original" = "w1280") =>
  p ? `${TMDB_IMG}/${size}${p}` : "";
export const profileUrl = (p: string | null) => (p ? `${TMDB_IMG}/w185${p}` : "");

const t = (
  tmdbId: number,
  type: "movie" | "tv",
  title: string,
  overview: string,
  posterPath: string,
  backdropPath: string,
  year: string,
  vote: number,
  voteCount: number,
  genres: string[],
  opts: Partial<Title> = {}
): Title => ({
  id: `${type}-${tmdbId}`,
  tmdbId,
  type,
  title,
  overview,
  posterPath,
  backdropPath,
  year,
  voteAverage: vote,
  voteCount,
  genres,
  ...opts,
});

// ───────────────────────── TITLES ─────────────────────────

export const CATALOG: Title[] = [
  // Movies
  t(693134, "movie", "Dune: Part Two", "Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a path of revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the universe, he must prevent a terrible future only he can foresee.", "/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg", "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg", "2024", 8.2, 6500, ["Sci-Fi", "Adventure"], { tagline: "Long live the fighters.", runtime: 166, director: "Denis Villeneuve", status: "Released", cast: [{ name: "Timothée Chalamet", character: "Paul Atreides", profilePath: null }, { name: "Zendaya", character: "Chani", profilePath: null }, { name: "Austin Butler", character: "Feyd-Rautha", profilePath: null }] }),
  t(872585, "movie", "Oppenheimer", "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.", "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg", "2023", 8.1, 9000, ["Drama", "History"], { tagline: "The world forever changes.", runtime: 181, director: "Christopher Nolan", status: "Released", cast: [{ name: "Cillian Murphy", character: "J. Robert Oppenheimer", profilePath: null }, { name: "Emily Blunt", character: "Kitty Oppenheimer", profilePath: null }, { name: "Robert Downey Jr.", character: "Lewis Strauss", profilePath: null }, { name: "Matt Damon", character: "Leslie Groves", profilePath: null }] }),
  t(414906, "movie", "The Batman", "When the Riddler, a sadistic serial killer, begins murdering key political figures in Gotham, Batman is forced to investigate the city's hidden corruption and question his family's involvement.", "/74xTEgt7R36Fpooo50r9T25onhq.jpg", "/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg", "2022", 7.7, 8200, ["Action", "Crime", "Drama"], { tagline: "Unmask the truth.", runtime: 176, director: "Matt Reeves", status: "Released", cast: [{ name: "Robert Pattinson", character: "Bruce Wayne", profilePath: null }, { name: "Zoë Kravitz", character: "Selina Kyle", profilePath: null }, { name: "Paul Dano", character: "The Riddler", profilePath: null }, { name: "Colin Farrell", character: "Oz", profilePath: null }] }),
  t(157336, "movie", "Interstellar", "The adventures of a group of explorers who make use of a newly discovered rift in space-time to surpass the limits on human space travel and conquer the vast distances involved in an interstellar voyage.", "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg", "/pbrkL804c8yAv3zBZR4QPEafpAR.jpg", "2014", 8.4, 15000, ["Adventure", "Drama", "Sci-Fi"], { tagline: "Mankind was born on Earth. It was never meant to die here.", runtime: 169, director: "Christopher Nolan", status: "Released" }),
  t(27205, "movie", "Inception", "A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.", "/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg", "/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg", "2010", 8.4, 17000, ["Action", "Sci-Fi", "Thriller"], { tagline: "Your mind is the scene of the crime.", runtime: 148, director: "Christopher Nolan", status: "Released", cast: [{ name: "Leonardo DiCaprio", character: "Cobb", profilePath: null }, { name: "Joseph Gordon-Levitt", character: "Arthur", profilePath: null }, { name: "Elliot Page", character: "Ariadne", profilePath: null }, { name: "Tom Hardy", character: "Eames", profilePath: null }] }),
  t(155, "movie", "The Dark Knight", "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets.", "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", "/hkBaDkMWbLaf8B1lsWsKX7Ew3Xq.jpg", "2008", 8.5, 18000, ["Action", "Crime", "Drama"], { tagline: "Why so serious?", runtime: 152, director: "Christopher Nolan", status: "Released", cast: [{ name: "Christian Bale", character: "Bruce Wayne", profilePath: null }, { name: "Heath Ledger", character: "The Joker", profilePath: null }, { name: "Aaron Eckhart", character: "Harvey Dent", profilePath: null }, { name: "Gary Oldman", character: "Jim Gordon", profilePath: null }] }),
  t(76600, "movie", "Avatar: The Way of Water", "Set more than a decade after the events of the first film, learn the story of the Sully family, the trouble that follows them, the lengths they go to keep each other safe.", "/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg", "/s16H6tpK2utvwDtzZ8Qy4qm5Emw.jpg", "2022", 7.6, 6500, ["Sci-Fi", "Adventure", "Action"], { tagline: "Return to Pandora.", runtime: 192, director: "James Cameron", status: "Released" }),
  t(634649, "movie", "Spider-Man: No Way Home", "Peter Parker is unmasked and no longer able to separate his normal life from the high-stakes of being a Super Hero. When he asks for help from Doctor Strange the stakes become even more dangerous.", "/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg", "/14QbnygCuTO0vl7CAFmPf1fgZfV.jpg", "2021", 8.0, 11000, ["Action", "Adventure", "Sci-Fi"], { tagline: "The Multiverse unleashed.", runtime: 148, status: "Released" }),
  t(361743, "movie", "Top Gun: Maverick", "After thirty years, Maverick is still pushing the envelope as a top naval aviator, but must confront ghosts of his past when he leads TOP GUN's elite graduates on a mission that demands the ultimate sacrifice.", "/62HCnUTziyWcpDaBO2i1DX17ljH.jpg", "/odJ4hx6g6vBt4lBWKFD1tI8WS4x.jpg", "2022", 8.2, 9500, ["Action", "Drama"], { tagline: "Feel the need.", runtime: 130, director: "Joseph Kosinski", status: "Released" }),
  t(603692, "movie", "John Wick: Chapter 4", "John Wick uncovers a path to defeating The High Table. But before he can earn his freedom, Wick must face off against a new enemy with powerful alliances across the globe.", "/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg", "/h8gHn0OzBoaefsYseUByqsmEDMY.jpg", "2023", 7.7, 6500, ["Action", "Thriller"], { tagline: "No way back. One way out.", runtime: 169, status: "Released" }),
  t(447365, "movie", "Guardians of the Galaxy Vol. 3", "Peter Quill, still reeling from the loss of Gamora, must rally his team around him to defend the universe along with protecting one of their own.", "/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg", "/5YZbUmjbMa3ClvSW1Wj3D6XGolb.jpg", "2023", 8.0, 6800, ["Action", "Adventure", "Sci-Fi"], { tagline: "It's time to face the music.", runtime: 150, status: "Released" }),
  t(545611, "movie", "Everything Everywhere All at Once", "An aging Chinese immigrant is swept up in an insane adventure, where she alone can save what's important to her by connecting with the lives she could have led in other universes.", "/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg", "/ss0Os3uWJfQAENILHZUdX8Tt1OC.jpg", "2022", 7.8, 7000, ["Action", "Adventure", "Sci-Fi"], { tagline: "The universe is so much bigger than you realize.", runtime: 139, status: "Released" }),
  t(502356, "movie", "The Super Mario Bros. Movie", "While working underground to fix a water main, Brooklyn plumbers—and brothers—Mario and Luigi are transported down a mysterious pipe and wander into a magical new world.", "/qNBAXBIQlnOThrVvA6mA2B5ggV6.jpg", "/nLBRD7UPR6GjmWQp6ASAfCTaWKX.jpg", "2023", 7.7, 8200, ["Animation", "Family", "Adventure"], { tagline: "Power up.", runtime: 92, status: "Released" }),
  t(346698, "movie", "Barbie", "Barbie suffers a crisis that leads her to question her world and her existence.", "/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg", "/ctMserH8g2SeOAnCw5gFjdQF8mo.jpg", "2023", 7.1, 7600, ["Comedy", "Adventure", "Fantasy"], { tagline: "She's everything. He's just Ken.", runtime: 114, status: "Released" }),
  t(475557, "movie", "Joker", "During the 1980s, a failed stand-up comedian is driven insane and turns to a life of crime and chaos in Gotham City while becoming an infamous psychopathic crime figure.", "/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg", "/n6bUvigpRFqSwmPp1m2YADdbRBc.jpg", "2019", 8.2, 16000, ["Crime", "Drama", "Thriller"], { tagline: "Put on a happy face.", runtime: 122, director: "Todd Phillips", status: "Released", cast: [{ name: "Joaquin Phoenix", character: "Arthur Fleck", profilePath: null }, { name: "Robert De Niro", character: "Murray Franklin", profilePath: null }, { name: "Zazie Beetz", character: "Sophie Dumond", profilePath: null }, { name: "Frances Conroy", character: "Penny Fleck", profilePath: null }] }),
  t(496243, "movie", "Parasite", "All unemployed, Ki-taek's family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.", "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", "/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg", "2019", 8.5, 17000, ["Comedy", "Thriller", "Drama"], { tagline: "Act like you own the place.", runtime: 132, director: "Bong Joon-ho", status: "Released", cast: [{ name: "Song Kang-ho", character: "Kim Ki-taek", profilePath: null }, { name: "Lee Sun-kyun", character: "Park Dong-ik", profilePath: null }, { name: "Cho Yeo-jeong", character: "Choi Yeon-gyo", profilePath: null }] }),
  t(299534, "movie", "Avengers: Endgame", "After the devastating events of Avengers: Infinity War, the universe is in ruins. With the help of remaining allies, the Avengers assemble once more in order to reverse Thanos' actions and restore balance.", "/or06FN3Dka5tukK1e9sl16pB3iy.jpg", "/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg", "2019", 8.3, 19000, ["Action", "Adventure", "Sci-Fi"], { tagline: "Avenge the fallen.", runtime: 181, director: "Anthony & Joe Russo", status: "Released", cast: [{ name: "Robert Downey Jr.", character: "Tony Stark", profilePath: null }, { name: "Chris Evans", character: "Steve Rogers", profilePath: null }, { name: "Scarlett Johansson", character: "Natasha Romanoff", profilePath: null }, { name: "Mark Ruffalo", character: "Bruce Banner", profilePath: null }, { name: "Chris Hemsworth", character: "Thor", profilePath: null }] }),
  t(533535, "movie", "Deadpool & Wolverine", "A listless Wade Wilson toils away in civilian life with his days as the morally flexible mercenary, Deadpool, behind him. But when his homeworld faces an existential threat, Wade must reluctantly suit-up.", "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg", "/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg", "2024", 7.7, 4500, ["Action", "Comedy", "Sci-Fi"], { tagline: "Come together.", runtime: 128, director: "Shawn Levy", status: "Released", cast: [{ name: "Ryan Reynolds", character: "Wade Wilson", profilePath: null }, { name: "Hugh Jackman", character: "Logan", profilePath: null }] }),
  t(786892, "movie", "Furiosa: A Mad Max Saga", "The origin story of renegade warrior Furiosa before her encounter and teamup with Mad Max.", "/iFeaK40tp7oqSg1Kr5nCBn3xypM.jpg", "/raph7qjAGTMXaIjVxt6ZDSXRzUr.jpg", "2024", 7.5, 2000, ["Action", "Adventure", "Sci-Fi"], { tagline: "Every saga has a beginning.", runtime: 148, director: "George Miller", status: "Released" }),
  t(19995, "movie", "Avatar", "In the 22nd century, a paraplegic Marine is dispatched to the moon Pandora on a unique mission, but becomes torn between following his orders and protecting the world he feels is his home.", "/jRXYjXNq0Cs2TcJjLkki24MLp7u.jpg", "/Yc9q6QuWrMp9nuDm5R8ExNqbEq.jpg", "2009", 7.6, 15000, ["Action", "Adventure", "Sci-Fi"], { tagline: "Enter the World.", runtime: 162, director: "James Cameron", status: "Released" }),
  t(603, "movie", "The Matrix", "Set in the 22nd century, The Matrix tells the story of a computer hacker who joins a group of underground insurgents fighting the vast and powerful computers who now rule the earth.", "/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg", "/fNG7i7RqMErkcqhohV2a6cV1Ehy.jpg", "1999", 8.2, 16000, ["Action", "Sci-Fi"], { tagline: "Welcome to the Real World.", runtime: 136, status: "Released" }),

  // TV
  t(1396, "tv", "Breaking Bad", "When Walter White, a New Mexico chemistry teacher, is diagnosed with Stage III cancer and given a prognosis of only two years left to live, he becomes filled with a sense of fearlessness.", "/ggFHVNu6YYI5L9pCfOacjizRGt.jpg", "/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg", "2008", 8.9, 14000, ["Drama", "Crime", "Thriller"], { tagline: "Remember my name.", status: "Ended", cast: [{ name: "Bryan Cranston", character: "Walter White", profilePath: null }, { name: "Aaron Paul", character: "Jesse Pinkman", profilePath: null }, { name: "Anna Gunn", character: "Skyler White", profilePath: null }, { name: "Dean Norris", character: "Hank Schrader", profilePath: null }], seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 7, airDate: "2008-01-20" }, { seasonNumber: 2, name: "Season 2", episodeCount: 13, airDate: "2009-03-08" }, { seasonNumber: 3, name: "Season 3", episodeCount: 13, airDate: "2010-03-21" }, { seasonNumber: 4, name: "Season 4", episodeCount: 13, airDate: "2011-07-17" }, { seasonNumber: 5, name: "Season 5", episodeCount: 16, airDate: "2012-07-15" }] }),
  t(1399, "tv", "Game of Thrones", "Seven noble families fight for control of the mythical land of Westeros. Friction between the houses leads to full-scale war.", "/hqWR2XbWdgNjZ7MplmRCEQ1v18M.jpg", "/2OMB0ynKlyIenMJWI2Dy9IWT4c.jpg", "2011", 8.5, 18000, ["Drama", "Action", "Adventure"], { tagline: "Winter is coming.", status: "Ended", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 10, airDate: "2011-04-17" }, { seasonNumber: 2, name: "Season 2", episodeCount: 10, airDate: "2012-04-01" }, { seasonNumber: 3, name: "Season 3", episodeCount: 10, airDate: "2013-03-31" }, { seasonNumber: 4, name: "Season 4", episodeCount: 10, airDate: "2014-04-06" }, { seasonNumber: 5, name: "Season 5", episodeCount: 10, airDate: "2015-04-12" }, { seasonNumber: 6, name: "Season 6", episodeCount: 10, airDate: "2016-04-24" }, { seasonNumber: 7, name: "Season 7", episodeCount: 7, airDate: "2017-07-16" }, { seasonNumber: 8, name: "Season 8", episodeCount: 6, airDate: "2019-04-14" }] }),
  t(66732, "tv", "Stranger Things", "When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces, and one strange little girl.", "/49WJfeN0moxb9IPfGn8AIqMGskD.jpg", "/56v2KjBlU4XaOv9rVYEQypROD7P.jpg", "2016", 8.6, 16000, ["Drama", "Fantasy", "Horror"], { tagline: "All episodes now streaming.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 8, airDate: "2016-07-15" }, { seasonNumber: 2, name: "Season 2", episodeCount: 9, airDate: "2017-10-27" }, { seasonNumber: 3, name: "Season 3", episodeCount: 8, airDate: "2019-07-04" }, { seasonNumber: 4, name: "Season 4", episodeCount: 9, airDate: "2022-05-27" }] }),
  t(100088, "tv", "The Last of Us", "Twenty years after modern civilization has been destroyed, Joel, a hardened survivor, is hired to smuggle Ellie, a 14-year-old girl, out of an oppressive quarantine zone.", "/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg", "/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg", "2023", 8.7, 9000, ["Drama", "Action", "Adventure"], { tagline: "Endure and survive.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 9, airDate: "2023-01-15" }, { seasonNumber: 2, name: "Season 2", episodeCount: 7, airDate: "2025-04-13" }] }),
  t(76479, "tv", "The Boys", "A group of vigilantes set out to take down corrupt superheroes who abuse their superpowers.", "/2zmTngn1tYC1AvfnrFLhxeD82hz.jpg", "/mGVrXeIjyecj6TKmwPVpHlscEmw.jpg", "2019", 8.4, 9000, ["Action", "Comedy", "Crime"], { tagline: "Supes ain't heroes.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 8, airDate: "2019-07-26" }, { seasonNumber: 2, name: "Season 2", episodeCount: 8, airDate: "2020-09-04" }, { seasonNumber: 3, name: "Season 3", episodeCount: 8, airDate: "2022-06-03" }, { seasonNumber: 4, name: "Season 4", episodeCount: 8, airDate: "2024-06-13" }] }),
  t(119051, "tv", "Wednesday", "Smart, sarcastic and a little dead inside, Wednesday Addams investigates a murderous spree while making new friends — and foes — at Nevermore Academy.", "/9PFonBhy4cQy7Jz20NpMygczOkv.jpg", "/iHSwvRVsRyxpX7FE7GbviaDvgGZ.jpg", "2022", 8.5, 8500, ["Comedy", "Mystery", "Sci-Fi"], { tagline: "Outcast. Detected.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 8, airDate: "2022-11-23" }] }),
  t(94997, "tv", "House of the Dragon", "The Targaryen dynasty is at the absolute apex of its power, with more than 15 dragons under their yoke. Most empires crumble from such heights. In the case of the Targaryens, their slow fall begins when King Viserys breaks centuries of tradition.", "/7QMsOTMUswlwxJP0rTTZfmz2tX2.jpg", "/h37hqVLmCW00ImewLAHT1DadOky.jpg", "2022", 8.5, 7500, ["Drama", "Action", "Adventure"], { tagline: "Fire and blood.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 10, airDate: "2022-08-21" }, { seasonNumber: 2, name: "Season 2", episodeCount: 8, airDate: "2024-06-16" }] }),
  t(82856, "tv", "The Mandalorian", "After the fall of the Galactic Empire, lawlessness has spread throughout the galaxy. A lone gunfighter makes his way through the outer reaches.", "/eU1i6eHXlzMOlEq0ku1Rzq7Y4wA.jpg", "/9zcbqSxdsRMZWHYtyCd1nXPr2xq.jpg", "2019", 8.5, 11000, ["Sci-Fi", "Action", "Adventure"], { tagline: "Bounty hunting is a complicated profession.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 8, airDate: "2019-11-12" }, { seasonNumber: 2, name: "Season 2", episodeCount: 8, airDate: "2020-10-30" }, { seasonNumber: 3, name: "Season 3", episodeCount: 8, airDate: "2023-03-01" }] }),
  t(94605, "tv", "Arcane", "Amid the stark discord of twin cities Piltover and Zaun, two sisters fight on rival sides of a war between magic technologies and clashing convictions.", "/abf8tHznhSvl9BAElD2cQeRr7do.jpg", "/q8eejQcg1bAqImEV8jh8RtBD4uH.jpg", "2021", 8.7, 6500, ["Animation", "Action", "Adventure"], { tagline: "Two sisters. One city. An unforgivable choice.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 9, airDate: "2021-11-06" }, { seasonNumber: 2, name: "Season 2", episodeCount: 9, airDate: "2024-11-09" }] }),
  t(95180, "tv", "Severance", "Mark leads a team of office workers whose memories have been surgically divided between their work and personal lives. When a mysterious colleague appears outside of work, it begins a journey to discover the truth.", "/lFf6LLrQjYldcZItzOkGmMMigP7.jpg", "/tHGffrZo11iWNiwqAgUyr7twj6c.jpg", "2022", 8.6, 3500, ["Drama", "Mystery", "Sci-Fi"], { tagline: "Work-life balance, perfected.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 9, airDate: "2022-02-18" }, { seasonNumber: 2, name: "Season 2", episodeCount: 10, airDate: "2025-01-17" }] }),
  t(70523, "tv", "Dark", "A missing child causes four families to help each other for answers. What they could not imagine is that this mystery would be connected to innumerable other secrets of the small town.", "/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg", "/3jDXL4Xvj3AzDOF6UH1xeyHW8MH.jpg", "2017", 8.7, 6000, ["Drama", "Mystery", "Sci-Fi"], { tagline: "The question is not when, but where.", status: "Ended", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 10, airDate: "2017-12-01" }, { seasonNumber: 2, name: "Season 2", episodeCount: 8, airDate: "2019-06-21" }, { seasonNumber: 3, name: "Season 3", episodeCount: 8, airDate: "2020-06-27" }] }),
  t(60574, "tv", "Peaky Blinders", "A gangster family epic set in 1900s England, centering on a gang who sew razor blades in the peaks of their caps, and their fierce boss Tommy Shelby.", "/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg", "/wiE9doxiLwq3WCGamDIOb2PqBqc.jpg", "2013", 8.6, 8000, ["Drama", "Crime"], { tagline: "By order of the Peaky Blinders.", status: "Ended", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 6, airDate: "2013-09-12" }, { seasonNumber: 2, name: "Season 2", episodeCount: 6, airDate: "2014-10-02" }, { seasonNumber: 3, name: "Season 3", episodeCount: 6, airDate: "2016-05-05" }, { seasonNumber: 4, name: "Season 4", episodeCount: 6, airDate: "2017-11-15" }, { seasonNumber: 5, name: "Season 5", episodeCount: 6, airDate: "2019-08-25" }, { seasonNumber: 6, name: "Season 6", episodeCount: 6, airDate: "2022-02-27" }] }),
  t(87108, "tv", "Chernobyl", "In April 1986, an explosion at the Chernobyl nuclear power plant in the Union of Soviet Socialist Republics becomes one of the world's worst man-made catastrophes.", "/hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg", "/3URK0z9PzpVNJrGE7XOuyy6KFzk.jpg", "2019", 8.7, 7000, ["Drama", "History", "Thriller"], { tagline: "What is the cost of lies?", status: "Ended", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 5, airDate: "2019-05-06" }] }),
  t(93405, "tv", "Squid Game", "Hundreds of cash-strapped players accept a strange invitation to compete in children's games. Inside, a tempting prize awaits with deadly high stakes.", "/dDlEmu3EZ0Pgg93K2SVNLCjCSvE.jpg", "/2meX1nMdScFOoV4370rqHWKmXhY.jpg", "2021", 7.8, 9000, ["Action", "Drama", "Mystery"], { tagline: "456 players. 45.6 billion won. One winner.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 9, airDate: "2021-09-17" }, { seasonNumber: 2, name: "Season 2", episodeCount: 7, airDate: "2024-12-26" }] }),
  t(126308, "tv", "Shōgun", "In Japan in the year 1600, at the dawn of a century-defining civil war, Lord Yoshii Toranaga is fighting for his life as his enemies on the Council of Regents unite against him.", "/t1eSI5NU4nXcT0DHjwgDjjQP0k6.jpg", "/6Tb87q9Tog30F5AAHh1gyDT2Vve.jpg", "2024", 8.6, 3000, ["Drama", "History", "War"], { tagline: "Power. Betrayal. Blood.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 10, airDate: "2024-02-27" }] }),
  t(106379, "tv", "Fallout", "In a future where civilization has collapsed, the gentle denizens of luxury fallout shelters are forced to return to the irradiated hellscape their ancestors left behind.", "/vKioAc1sIs6VZgnA0JnltbVWURe.jpg", "/coaPCIqQBPUZsOnJcWZxhaORcDT.jpg", "2024", 8.4, 2800, ["Sci-Fi", "Drama", "Adventure"], { tagline: "War never changes.", status: "Returning", seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 8, airDate: "2024-04-10" }] }),
];

// ───────────────────────── RAILS ─────────────────────────

function pick(filter: (x: Title) => boolean, sort?: (a: Title, b: Title) => number) {
  const list = CATALOG.filter(filter);
  if (sort) list.sort(sort);
  return list;
}

export const RAILS: ContentRail[] = [
  { id: "trending", title: "Trending Now", titles: pick(() => true, (a, b) => b.voteCount - a.voteCount).slice(0, 14) },
  { id: "recently-added", title: "Recently Added", titles: pick(() => true, (a, b) => (b.year || "").localeCompare(a.year || "")).slice(0, 14) },
  { id: "popular-movies", title: "Popular Movies", titles: pick((x) => x.type === "movie", (a, b) => b.voteCount - a.voteCount).slice(0, 14) },
  { id: "popular-tv", title: "Popular Series", titles: pick((x) => x.type === "tv", (a, b) => b.voteCount - a.voteCount).slice(0, 14) },
  { id: "top-rated", title: "Top Rated", titles: pick(() => true, (a, b) => b.voteAverage - a.voteAverage).slice(0, 14) },
  { id: "scifi", title: "Sci-Fi & Mind-Benders", titles: pick((x) => x.genres.some((g) => g.toLowerCase().includes("sci"))) },
  { id: "action", title: "Action Packed", titles: pick((x) => x.genres.some((g) => g.toLowerCase().includes("action"))) },
  { id: "crime", title: "Crime & Thriller", titles: pick((x) => x.genres.some((g) => ["crime", "thriller"].some((k) => g.toLowerCase().includes(k)))) },
  { id: "drama", title: "Award-Winning Drama", titles: pick((x) => x.genres.some((g) => g.toLowerCase().includes("drama")), (a, b) => b.voteAverage - a.voteAverage) },
];

export const HERO_TITLES = pick(
  (x) => !!x.backdropPath && x.voteCount > 4000,
  (a, b) => b.voteCount - a.voteCount
).slice(0, 6);

export function getTitle(id: string): Title | undefined {
  return CATALOG.find((x) => x.id === id);
}

export function searchTitles(query: string, filters?: { type?: "movie" | "tv" | "all"; genre?: string }): Title[] {
  const q = query.trim().toLowerCase();
  return CATALOG.filter((x) => {
    if (filters?.type && filters.type !== "all" && x.type !== filters.type) return false;
    if (filters?.genre && !x.genres.some((g) => g.toLowerCase().includes(filters.genre!.toLowerCase()))) return false;
    if (!q) return true;
    return (
      x.title.toLowerCase().includes(q) ||
      x.overview.toLowerCase().includes(q) ||
      x.genres.some((g) => g.toLowerCase().includes(q))
    );
  });
}

export function similarTitles(title: Title, limit = 12): Title[] {
  return CATALOG.filter((x) => x.id !== title.id)
    .map((x) => ({
      x,
      score: x.genres.filter((g) => title.genres.includes(g)).length + (x.type === title.type ? 0.5 : 0),
    }))
    .filter((o) => o.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((o) => o.x);
}

export const ALL_GENRES = Array.from(new Set(CATALOG.flatMap((x) => x.genres))).sort();

/**
 * "Fans Also Watched" — titles that share at least 2 genres with the given title,
 * sorted by rating, excluding the title itself and any titles already in the
 * `similar` list. Returns at most `limit` titles.
 */
export function fansAlsoWatched(title: Title, similar: Title[], limit = 12): Title[] {
  const similarIds = new Set(similar.map((x) => x.id));
  return CATALOG.filter(
    (x) => x.id !== title.id && !similarIds.has(x.id) && x.genres.filter((g) => title.genres.includes(g)).length >= 2
  )
    .sort((a, b) => b.voteAverage - a.voteAverage)
    .slice(0, limit);
}

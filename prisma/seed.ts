import "dotenv/config";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import ws from "ws";
import { PrismaClient } from "../src/generated/prisma/client";
import { slugify } from "../src/lib/utils";
import { hashPassword } from "../src/lib/passwords";
import {
  posterUrlFor,
  backdropUrlFor,
  personPhotoUrlFor,
  sampleVideoFor,
  trailerVideoFor,
} from "../src/lib/media";

// See src/lib/prisma.ts for why this only uses the WebSocket-based Neon
// adapter on Vercel and a plain TCP connection everywhere else.
const adapter = process.env.VERCEL
  ? (() => {
      neonConfig.webSocketConstructor = ws;
      return new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
    })()
  : new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const GENRES = [
  "Action",
  "Drama",
  "Comedy",
  "Sci-Fi",
  "Documentary",
  "Kids",
  "Thriller",
  "Romance",
];

const RATINGS = ["U", "PG", "PG-13", "R", "TV-MA"];

type SeedTitle = {
  name: string;
  type: "MOVIE" | "SERIES";
  description: string;
  genres: string[];
  releaseYear: number;
  featured?: boolean;
};

const MOVIES: SeedTitle[] = [
  { name: "Crimson Horizon", type: "MOVIE", genres: ["Action", "Thriller"], releaseYear: 2023, description: "A disavowed agent races across three continents to stop a rogue satellite strike before dawn.", featured: true },
  { name: "Neon Static", type: "MOVIE", genres: ["Sci-Fi", "Thriller"], releaseYear: 2022, description: "In a city run by competing AIs, a hacker uncovers a conspiracy that could rewrite reality itself." },
  { name: "The Last Orchard", type: "MOVIE", genres: ["Drama"], releaseYear: 2021, description: "Three estranged siblings return to their family farm to decide its fate, and confront their past." },
  { name: "Midnight Bakery", type: "MOVIE", genres: ["Comedy", "Romance"], releaseYear: 2023, description: "A burnt-out chef opens a bakery that only operates at midnight, and finds an unlikely love story." },
  { name: "Silent Reef", type: "MOVIE", genres: ["Documentary"], releaseYear: 2020, description: "An intimate look at the scientists racing to document coral reefs before they vanish." },
  { name: "Junior Explorers: Volcano Quest", type: "MOVIE", genres: ["Kids"], releaseYear: 2022, description: "A crew of young explorers ventures into a jungle volcano to rescue a lost baby dragon." },
  { name: "Iron Tide", type: "MOVIE", genres: ["Action"], releaseYear: 2019, description: "A salvage crew battles pirates and a sinking fortune on the high seas." },
  { name: "Glass Ceilings", type: "MOVIE", genres: ["Drama"], releaseYear: 2024, description: "A first-generation lawyer takes on the firm that once rejected her, and the case that could break her." },
  { name: "Laugh Track", type: "MOVIE", genres: ["Comedy"], releaseYear: 2021, description: "A washed-up sitcom star gets one last shot when a streaming platform revives his show." },
  { name: "Wormhole Diner", type: "MOVIE", genres: ["Sci-Fi", "Comedy"], releaseYear: 2023, description: "A roadside diner becomes a portal hub for travelers from a thousand galaxies, chaos included." },
  { name: "Paper Lanterns", type: "MOVIE", genres: ["Romance", "Drama"], releaseYear: 2020, description: "Two pen pals separated by war finally meet, twenty years and one ocean later." },
  { name: "The Quiet Alarm", type: "MOVIE", genres: ["Thriller"], releaseYear: 2022, description: "A night-shift security guard discovers the building she protects is hiding something far worse." },
  { name: "Summit Zero", type: "MOVIE", genres: ["Documentary", "Action"], releaseYear: 2021, description: "Follow four climbers attempting the deadliest unclimbed peak on Earth, without supplemental oxygen." },
  { name: "Pocket Full of Stars", type: "MOVIE", genres: ["Kids", "Comedy"], releaseYear: 2023, description: "A curious raccoon accidentally shrinks the moon and must return it before sunrise." },
  { name: "Red Ledger", type: "MOVIE", genres: ["Thriller", "Drama"], releaseYear: 2024, description: "An auditor uncovers a decades-old fraud that reaches the very top of her company, and her family." },
  { name: "Speedway Kings", type: "MOVIE", genres: ["Action"], releaseYear: 2018, description: "Rival street racers form an uneasy alliance to take down the syndicate controlling their city." },
  { name: "The Cartographer's Daughter", type: "MOVIE", genres: ["Drama", "Romance"], releaseYear: 2019, description: "A mapmaker's daughter sets out to chart the one place her father refused to draw." },
  { name: "Static Bloom", type: "MOVIE", genres: ["Sci-Fi", "Drama"], releaseYear: 2022, description: "In a world where memories can be transplanted, a woman discovers hers were never her own." },
  { name: "Comedy Night Forever", type: "MOVIE", genres: ["Comedy"], releaseYear: 2020, description: "A struggling comedy club owner bets everything on one legendary open-mic night." },
  { name: "Frostline", type: "MOVIE", genres: ["Thriller", "Action"], releaseYear: 2023, description: "A downed pilot must cross 200 miles of arctic wilderness while being hunted." },
  { name: "The Beekeeper's Notebook", type: "MOVIE", genres: ["Documentary", "Drama"], releaseYear: 2021, description: "A retired beekeeper's journals reveal a hidden history of a vanishing countryside." },
  { name: "Kaleidoscope City", type: "MOVIE", genres: ["Sci-Fi", "Action"], releaseYear: 2024, description: "A detective who sees alternate timelines must solve a murder before all of them collapse." },
  { name: "Sunday Market", type: "MOVIE", genres: ["Romance", "Comedy"], releaseYear: 2022, description: "Two rival food-stall owners are forced to share a stand, and slowly fall for each other." },
  { name: "Junior Explorers: Reef Rescue", type: "MOVIE", genres: ["Kids", "Documentary"], releaseYear: 2023, description: "The young explorers dive beneath the waves to save a coral reef from a mysterious bleaching." },
];

const SERIES: (SeedTitle & {
  episodes: { season: number; episode: number; name: string }[];
})[] = [
  {
    name: "Fault Lines",
    type: "SERIES",
    genres: ["Drama", "Thriller"],
    releaseYear: 2023,
    description: "A seismologist predicts an impossible earthquake, and no one in power wants to listen.",
    featured: false,
    episodes: [
      { season: 1, episode: 1, name: "The Reading" },
      { season: 1, episode: 2, name: "Aftershock" },
      { season: 1, episode: 3, name: "Fracture" },
      { season: 1, episode: 4, name: "Ground Truth" },
    ],
  },
  {
    name: "Orbit Academy",
    type: "SERIES",
    genres: ["Sci-Fi", "Comedy", "Kids"],
    releaseYear: 2024,
    description: "A ragtag class of cadets trains to pilot starships at the galaxy's most chaotic academy.",
    episodes: [
      { season: 1, episode: 1, name: "Welcome Aboard" },
      { season: 1, episode: 2, name: "Zero-G Day" },
      { season: 1, episode: 3, name: "The Wrong Wormhole" },
      { season: 1, episode: 4, name: "Cadet Exchange" },
      { season: 1, episode: 5, name: "Final Approach" },
    ],
  },
];

async function main() {
  console.log("Seeding Cineverse...");

  const genreRecords = await Promise.all(
    GENRES.map((name) =>
      prisma.genre.upsert({ where: { name }, update: {}, create: { name } })
    )
  );
  const genreIdByName = new Map(genreRecords.map((g) => [g.name, g.id]));

  let counter = 0;
  for (const movie of MOVIES) {
    const slug = slugify(movie.name);
    const rating = RATINGS[counter % RATINGS.length];
    await prisma.title.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name: movie.name,
        type: "MOVIE",
        description: movie.description,
        releaseYear: movie.releaseYear,
        maturityRating: rating,
        durationMinutes: 80 + ((counter * 13) % 60),
        featured: !!movie.featured,
        theatreRelease: counter >= MOVIES.length - 6,
        posterUrl: posterUrlFor(slug),
        backdropUrl: backdropUrlFor(slug),
        videoUrl: sampleVideoFor(slug),
        hlsManifestUrl: sampleVideoFor(slug),
        trailerUrl: trailerVideoFor(slug),
        genres: {
          create: movie.genres.map((g) => ({ genreId: genreIdByName.get(g)! })),
        },
      },
    });
    counter++;
  }

  for (const series of SERIES) {
    const slug = slugify(series.name);
    const rating = RATINGS[counter % RATINGS.length];
    const title = await prisma.title.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name: series.name,
        type: "SERIES",
        description: series.description,
        releaseYear: series.releaseYear,
        maturityRating: rating,
        durationMinutes: 30,
        featured: !!series.featured,
        posterUrl: posterUrlFor(slug),
        backdropUrl: backdropUrlFor(slug),
        videoUrl: sampleVideoFor(slug),
        hlsManifestUrl: sampleVideoFor(slug),
        trailerUrl: trailerVideoFor(slug),
        genres: {
          create: series.genres.map((g) => ({ genreId: genreIdByName.get(g)! })),
        },
      },
    });
    counter++;

    for (const ep of series.episodes) {
      const epSeed = `${slug}-s${ep.season}e${ep.episode}`;
      await prisma.episode.upsert({
        where: {
          titleId_seasonNumber_episodeNumber: {
            titleId: title.id,
            seasonNumber: ep.season,
            episodeNumber: ep.episode,
          },
        },
        update: {},
        create: {
          titleId: title.id,
          seasonNumber: ep.season,
          episodeNumber: ep.episode,
          name: ep.name,
          durationMinutes: 22 + (ep.episode % 3) * 4,
          videoUrl: sampleVideoFor(epSeed),
          hlsManifestUrl: sampleVideoFor(epSeed),
        },
      });
    }
  }

  // Demonstrate moderation & scheduling: one staged draft, one queued future release.
  const draftSlug = slugify("Whisper Canyon");
  await prisma.title.upsert({
    where: { slug: draftSlug },
    update: {},
    create: {
      slug: draftSlug,
      name: "Whisper Canyon",
      type: "MOVIE",
      status: "DRAFT",
      description:
        "A geologist uncovers a decades-old secret buried beneath a canyon town. Still being staged by the content team.",
      releaseYear: 2026,
      maturityRating: "PG-13",
      durationMinutes: 104,
      posterUrl: posterUrlFor(draftSlug),
      backdropUrl: backdropUrlFor(draftSlug),
      videoUrl: sampleVideoFor(draftSlug),
      hlsManifestUrl: sampleVideoFor(draftSlug),
      trailerUrl: trailerVideoFor(draftSlug),
      genres: { create: [{ genreId: genreIdByName.get("Drama")! }] },
    },
  });

  const scheduledSlug = slugify("Northbound");
  const scheduledReleaseAt = new Date();
  scheduledReleaseAt.setDate(scheduledReleaseAt.getDate() + 7);
  await prisma.title.upsert({
    where: { slug: scheduledSlug },
    update: {},
    create: {
      slug: scheduledSlug,
      name: "Northbound",
      type: "MOVIE",
      status: "PUBLISHED",
      releaseAt: scheduledReleaseAt,
      theatreRelease: true,
      description:
        "A convoy of refugees crosses a collapsing ice road, racing a storm that's closing it behind them.",
      releaseYear: 2026,
      maturityRating: "PG-13",
      durationMinutes: 118,
      posterUrl: posterUrlFor(scheduledSlug),
      backdropUrl: backdropUrlFor(scheduledSlug),
      videoUrl: sampleVideoFor(scheduledSlug),
      hlsManifestUrl: sampleVideoFor(scheduledSlug),
      trailerUrl: trailerVideoFor(scheduledSlug),
      genres: { create: [{ genreId: genreIdByName.get("Thriller")! }] },
    },
  });

  // Seed a few showtimes on theatre titles so the booking flow has real
  // slots to pick from out of the box.
  const showtimeSeeds: { slug: string; hoursFromNow: number; screenName: string }[] = [
    { slug: "kaleidoscope-city", hoursFromNow: 4, screenName: "Screen 1" },
    { slug: "kaleidoscope-city", hoursFromNow: 27, screenName: "Screen 3" },
    { slug: "frostline", hoursFromNow: 6, screenName: "Screen 2" },
    { slug: "frostline", hoursFromNow: 30, screenName: "IMAX Screen" },
  ];

  for (const s of showtimeSeeds) {
    const title = await prisma.title.findUnique({ where: { slug: s.slug } });
    if (!title) continue;

    const startsAt = new Date(Date.now() + s.hoursFromNow * 60 * 60 * 1000);
    const existing = await prisma.showtime.findFirst({
      where: { titleId: title.id, screenName: s.screenName },
    });
    if (existing) continue;

    await prisma.showtime.create({
      data: { titleId: title.id, startsAt, screenName: s.screenName, totalSeats: 30 },
    });
  }

  const promoCodes = [
    { code: "WELCOME20", discountPercent: 20 },
    { code: "THEATRE10", discountPercent: 10 },
    { code: "LAUNCH50", discountPercent: 50, maxRedemptions: 50 },
  ];
  for (const promo of promoCodes) {
    await prisma.promoCode.upsert({
      where: { code: promo.code },
      update: {},
      create: promo,
    });
  }

  const adminPasswordHash = await hashPassword("admin1234");
  const admin = await prisma.user.upsert({
    where: { email: "admin@cineverse.com" },
    update: {},
    create: {
      email: "admin@cineverse.com",
      name: "Cineverse Admin",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      subscriptionStatus: "ACTIVE",
      subscriptionPlan: "Premium",
    },
  });
  await prisma.profile.upsert({
    where: { id: `${admin.id}-default` },
    update: {},
    create: {
      id: `${admin.id}-default`,
      userId: admin.id,
      name: "Admin",
      avatarColor: "#e8b923",
    },
  });

  const demoPasswordHash = await hashPassword("demo1234");
  const demo = await prisma.user.upsert({
    where: { email: "demo@cineverse.com" },
    update: {},
    create: {
      email: "demo@cineverse.com",
      name: "Demo Viewer",
      passwordHash: demoPasswordHash,
      role: "USER",
      subscriptionStatus: "ACTIVE",
      subscriptionPlan: "Premium",
    },
  });
  await prisma.profile.upsert({
    where: { id: `${demo.id}-default` },
    update: {},
    create: {
      id: `${demo.id}-default`,
      userId: demo.id,
      name: "Alex",
      avatarColor: "#7b2ff7",
    },
  });
  await prisma.profile.upsert({
    where: { id: `${demo.id}-kids` },
    update: {},
    create: {
      id: `${demo.id}-kids`,
      userId: demo.id,
      name: "Junior",
      avatarColor: "#00a86b",
      isKids: true,
    },
  });

  // Cast & crew — a small recurring "company" of people across titles so
  // clicking through to a person's page shows a real filmography.
  const castSeeds: {
    slug: string;
    people: { name: string; role: "Actor" | "Director" | "Writer" | "Producer"; characterName?: string }[];
  }[] = [
    { slug: "crimson-horizon", people: [
      { name: "Mara Voss", role: "Actor", characterName: "Agent Reyes" },
      { name: "Daniel Kade", role: "Actor", characterName: "Whitlock" },
      { name: "Priya Anand", role: "Director" },
    ]},
    { slug: "neon-static", people: [
      { name: "Theo Marsh", role: "Actor", characterName: "Jax" },
      { name: "Priya Anand", role: "Director" },
    ]},
    { slug: "kaleidoscope-city", people: [
      { name: "Mara Voss", role: "Actor", characterName: "Det. Nadia Lin" },
      { name: "Renee Fischer", role: "Actor", characterName: "The Broker" },
      { name: "Omar Delacroix", role: "Director" },
    ]},
    { slug: "frostline", people: [
      { name: "Daniel Kade", role: "Actor", characterName: "Capt. Reyes" },
      { name: "Omar Delacroix", role: "Director" },
    ]},
    { slug: "midnight-bakery", people: [
      { name: "Renee Fischer", role: "Actor", characterName: "Elise" },
      { name: "Theo Marsh", role: "Actor", characterName: "Sam" },
    ]},
    { slug: "orbit-academy", people: [
      { name: "Priya Anand", role: "Director" },
      { name: "Renee Fischer", role: "Actor", characterName: "Cadet Vex" },
    ]},
  ];

  const personIdByName = new Map<string, string>();
  for (const seed of castSeeds) {
    const title = await prisma.title.findUnique({ where: { slug: seed.slug } });
    if (!title) continue;

    for (let i = 0; i < seed.people.length; i++) {
      const p = seed.people[i];
      let personId = personIdByName.get(p.name);
      if (!personId) {
        const person = await prisma.person.upsert({
          where: { id: `person-${slugify(p.name)}` },
          update: {},
          create: {
            id: `person-${slugify(p.name)}`,
            name: p.name,
            photoUrl: personPhotoUrlFor(p.name),
          },
        });
        personId = person.id;
        personIdByName.set(p.name, personId);
      }

      await prisma.titleCast.upsert({
        where: { titleId_personId_role: { titleId: title.id, personId, role: p.role } },
        update: {},
        create: {
          titleId: title.id,
          personId,
          role: p.role,
          characterName: p.characterName,
          order: i,
        },
      });
    }
  }

  // Curated mood/theme collections beyond genre.
  const collectionSeeds: { name: string; description: string; slugs: string[] }[] = [
    { name: "Weekend Binge", description: "Perfect for a lazy weekend marathon.", slugs: ["crimson-horizon", "kaleidoscope-city", "frostline", "fault-lines"] },
    { name: "Mind-Benders", description: "Stories that twist reality and memory.", slugs: ["neon-static", "kaleidoscope-city", "static-bloom"] },
    { name: "Feel-Good Picks", description: "Warm, funny, and easy to love.", slugs: ["midnight-bakery", "sunday-market", "laugh-track"] },
  ];

  for (let i = 0; i < collectionSeeds.length; i++) {
    const seed = collectionSeeds[i];
    const slug = slugify(seed.name);
    const collection = await prisma.collection.upsert({
      where: { slug },
      update: {},
      create: { slug, name: seed.name, description: seed.description, order: i },
    });

    for (let j = 0; j < seed.slugs.length; j++) {
      const title = await prisma.title.findUnique({ where: { slug: seed.slugs[j] } });
      if (!title) continue;
      await prisma.collectionTitle.upsert({
        where: { collectionId_titleId: { collectionId: collection.id, titleId: title.id } },
        update: {},
        create: { collectionId: collection.id, titleId: title.id, order: j },
      });
    }
  }

  const reviewSeeds: { slug: string; profileId: string; rating: number; comment?: string }[] = [
    { slug: "crimson-horizon", profileId: `${demo.id}-default`, rating: 5, comment: "Nonstop and gorgeously shot. Best opener on Cineverse right now." },
    { slug: "crimson-horizon", profileId: admin.id + "-default", rating: 4 },
    { slug: "kaleidoscope-city", profileId: `${demo.id}-default`, rating: 5, comment: "The timeline twist got me. Watched it twice." },
    { slug: "neon-static", profileId: `${demo.id}-default`, rating: 4, comment: "Great atmosphere, a little slow in the middle." },
    { slug: "midnight-bakery", profileId: `${demo.id}-default`, rating: 4 },
    { slug: "frostline", profileId: admin.id + "-default", rating: 5, comment: "Tense from minute one." },
    { slug: "orbit-academy", profileId: `${demo.id}-kids`, rating: 5, comment: "Junior's new favorite. We watch an episode every night." },
    { slug: "pocket-full-of-stars", profileId: `${demo.id}-kids`, rating: 5 },
  ];

  for (const seed of reviewSeeds) {
    const title = await prisma.title.findUnique({ where: { slug: seed.slug } });
    if (!title) continue;

    await prisma.review.upsert({
      where: { profileId_titleId: { profileId: seed.profileId, titleId: title.id } },
      update: {},
      create: {
        titleId: title.id,
        profileId: seed.profileId,
        rating: seed.rating,
        comment: seed.comment,
      },
    });

    const agg = await prisma.review.aggregate({
      where: { titleId: title.id },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await prisma.title.update({
      where: { id: title.id },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count.rating },
    });
  }

  // Give the demo profile one already-active instant ticket so "My Tickets"
  // isn't empty, while leaving the seeded showtimes (Kaleidoscope City,
  // Frostline) unbooked for a live walkthrough of the booking flow.
  const sundayMarket = await prisma.title.findUnique({ where: { slug: "sunday-market" } });
  if (sundayMarket) {
    const alexProfileId = `${demo.id}-default`;
    const existingTicket = await prisma.ticket.findFirst({
      where: { profileId: alexProfileId, titleId: sundayMarket.id, showtimeId: null },
    });
    if (!existingTicket) {
      const validFrom = new Date();
      const validUntil = new Date(validFrom.getTime() + 48 * 60 * 60 * 1000);
      await prisma.ticket.create({
        data: {
          profileId: alexProfileId,
          titleId: sundayMarket.id,
          price: 9.99,
          validFrom,
          validUntil,
        },
      });
    }
  }

  // Synthetic view history so "Top 10 in Cineverse Today" and the analytics
  // dashboard have a realistic spread from the start, not just whatever a
  // couple of manual test clicks produced. Guarded so re-running seed
  // doesn't keep inflating counts.
  const existingViewCount = await prisma.view.count();
  if (existingViewCount < 20) {
    const now = Date.now();
    const viewableTitles = await prisma.title.findMany({
      where: { status: "PUBLISHED", releaseAt: { lte: new Date() } },
      select: { id: true },
    });

    const syntheticViews: { titleId: string; createdAt: Date }[] = [];
    for (const t of viewableTitles) {
      const viewCount = Math.floor(Math.random() * 35);
      for (let i = 0; i < viewCount; i++) {
        const daysAgo = Math.random() * 21;
        syntheticViews.push({
          titleId: t.id,
          createdAt: new Date(now - daysAgo * 24 * 60 * 60 * 1000),
        });
      }
    }

    if (syntheticViews.length > 0) {
      await prisma.view.createMany({ data: syntheticViews });
    }
  }

  console.log("Seed complete.");
  console.log("Admin login: admin@cineverse.com / admin1234");
  console.log("Demo login:  demo@cineverse.com / demo1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

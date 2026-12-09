import { serializeItinerary, type ItineraryDayBlock } from "@/lib/itinerary";

/** One tour of a demo catalog. Dates are stored as offsets from today so the
 * demo always shows upcoming departures. */
export interface TourSeed {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  location: string;
  /** The filter chip the tour appears under on the tours page. */
  category: string;
  price: number;
  days: number;
  nights: number;
  capacity: number;
  cover: string;
  gallery: string[];
  included: string[];
  excluded: string[];
  itinerary: ItineraryDayBlock[];
  importantInfo: string;
  /** Days from today for each scheduled departure, with an optional state. */
  departures: { offset: number; seatsLeft?: number; cancelled?: boolean; priceDelta?: number }[];
  childDiscount: number;
}

export interface PostSeed {
  slug: string;
  title: string;
  excerpt: string;
  cover: string;
  /** Name of one of the catalog's blog categories. */
  category: string;
  tags: string[];
  minutes: number;
  daysAgo: number;
  body: string;
}

export interface ReviewSample {
  author: string;
  rating: number;
  title?: string;
  comment: string;
  verified: boolean;
  daysAgo: number;
  reply?: string;
}

/** Everything a demo of one kind of agency shows: its tours, blog, photographs
 * and the copy of its home page. `{name}` in any text is replaced by the
 * agency's name. */
export interface DemoCatalog {
  id: string;
  /** The agency's "about" blurb when the admin did not write one. */
  blurb: string;
  hero: { heading: string; subheading: string };
  about: { body: string; image: string };
  promo: { heading: string; description: string; image: string };
  custom: { heading: string; body: string; image: string };
  gallery: { url: string; alt: string }[];
  destinationsHeading?: string;
  stats?: { label: string; value: string }[];
  whyUs?: { title: string; description: string }[];
  /** Category-specific questions, shown before the generic ones. */
  faq?: { question: string; answer: string }[];
  blogCategories: { name: string; description: string }[];
  tours: TourSeed[];
  posts: PostSeed[];
  /** Location-neutral comments that fit every tour of the catalog; each tour shows a rotation of them. */
  reviewPool: ReviewSample[];
}

export function fill(text: string, name: string): string {
  return text.replace(/\{name\}/g, name);
}

/** The compact shape new catalogs are written in. */
export interface TourInput {
  slug: string;
  name: string;
  short: string;
  desc: string;
  loc: string;
  cat: string;
  price: number;
  days: number;
  /** Defaults to days - 1. */
  nights?: number;
  cap: number;
  cover: string;
  gallery: string[];
  inc: string[];
  exc: string[];
  /** [days, title, text] — days is "1" or "2-3". */
  plan: [string, string, string][];
  info: string;
  /** Departure offsets in days from today; a number, or [offset, seatsLeft]. */
  dep: (number | [number, number])[];
  child?: number;
}

export function tour(input: TourInput): TourSeed {
  return {
    id: `demo-tour-${input.slug}`,
    slug: input.slug,
    name: input.name,
    shortDescription: input.short,
    description: input.desc,
    location: input.loc,
    category: input.cat,
    price: input.price,
    days: input.days,
    nights: input.nights ?? Math.max(input.days - 1, 0),
    capacity: input.cap,
    cover: input.cover,
    gallery: input.gallery,
    included: input.inc,
    excluded: input.exc,
    itinerary: input.plan.map(([range, title, content], index) => {
      const [start, end] = range.split("-").map(Number);
      return { id: `${input.slug}-d${index + 1}`, dayStart: start, dayEnd: end ?? start, title, content };
    }),
    importantInfo: input.info,
    departures: input.dep.map((entry) => (typeof entry === "number" ? { offset: entry } : { offset: entry[0], seatsLeft: entry[1] })),
    childDiscount: input.child ?? 0.2,
  };
}

export { serializeItinerary };
export type { ItineraryDayBlock };

export const CONTENT_CATEGORIES = [
  { value: "MOVIE", slug: "movies", plural: "Movies", singular: "movie" },
  { value: "SHORT_FILM", slug: "short-films", plural: "Short Films", singular: "short film" },
  { value: "CARTOON", slug: "cartoons", plural: "Cartoons", singular: "cartoon" },
  { value: "AI_CLIP", slug: "ai-clips", plural: "AI Clips", singular: "AI clip" },
] as const;

export type ContentCategoryValue = (typeof CONTENT_CATEGORIES)[number]["value"];

export function categoryBySlug(slug: string) {
  return CONTENT_CATEGORIES.find((c) => c.slug === slug);
}

export function categoryByValue(value: string) {
  return CONTENT_CATEGORIES.find((c) => c.value === value);
}

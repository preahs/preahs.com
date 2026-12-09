// ============================================================
//  Cookbook helpers — my own recipes, as a "book": chapters by
//  course, recipes numbered in book order.
// ============================================================

import { getCollection, type CollectionEntry } from 'astro:content';

export type Course = CollectionEntry<'cookbook'>['data']['course'];

/** Chapter order and titles. */
export const CHAPTERS: { course: Course; title: string }[] = [
  { course: 'breakfast', title: 'Breakfasts' },
  { course: 'lunch', title: 'Lunches' },
  { course: 'dinner', title: 'Dinners' },
  { course: 'side', title: 'Sides' },
  { course: 'bread', title: 'Breads' },
  { course: 'dessert', title: 'Desserts' },
  { course: 'drink', title: 'Drinks' },
];

export interface BookRecipe {
  entry: CollectionEntry<'cookbook'>;
  slug: string;
  href: string;
  /** Position in the book, 1-based. */
  no: number;
  chapter: string;
}

export const cookbookHref = (slug: string) => `/cookbook/${slug}`;

/** "No. 03" */
export const formatNo = (n: number) => `No. ${String(n).padStart(2, '0')}`;

/** Every published recipe in book order: by chapter, then title. */
export async function getBook(): Promise<BookRecipe[]> {
  const entries = await getCollection('cookbook', ({ data }) => !data.draft);
  const order = (c: Course) => CHAPTERS.findIndex((ch) => ch.course === c);
  return entries
    .sort(
      (a, b) =>
        order(a.data.course) - order(b.data.course) ||
        a.data.title.localeCompare(b.data.title),
    )
    .map((entry, i) => ({
      entry,
      slug: entry.id,
      href: cookbookHref(entry.id),
      no: i + 1,
      chapter: CHAPTERS[order(entry.data.course)].title,
    }));
}

/** The book grouped into its non-empty chapters. */
export async function getChapters() {
  const book = await getBook();
  return CHAPTERS.map((ch) => ({
    ...ch,
    recipes: book.filter((r) => r.entry.data.course === ch.course),
  })).filter((ch) => ch.recipes.length > 0);
}

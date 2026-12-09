import { defineCollection, reference, z } from 'astro:content';
import { file, glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().optional().default(false),
    rawSource: z.boolean().optional().default(false),
    toc: z.boolean().optional().default(false),
  }),
});

const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().optional().default(false),
    rawSource: z.boolean().optional().default(false),
    toc: z.boolean().optional().default(false),
    severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    lastVerified: z.date().optional(),
  }),
});

const KINDS = ['main', 'soup', 'salad', 'drink', 'dessert', 'bread'] as const;

const recipes = defineCollection({
  loader: file('./src/content/recipes.yaml'),
  schema: z
    .object({
      title: z.string(),
      // An outside recipe: link to the original...
      url: z.string().url().optional(),
      // ...or one of my own: the id of a cookbook entry (its filename).
      book: reference('cookbook').optional(),
      made: z.date(),
      kind: z.enum(KINDS).default('main'),
      note: z.string().optional(),
    })
    .refine((r) => Boolean(r.url) !== Boolean(r.book), {
      message: 'Give a recipe exactly one of `url` (outside recipe) or `book` (cookbook entry).',
    }),
});

// My own recipes, one Markdown file each. See src/content/cookbook/_template.md
// for the standard layout; files starting with "_" are skipped.
const cookbook = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/cookbook' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()).default([]),
    /** Which chapter of the book it goes in. */
    course: z.enum(['breakfast', 'lunch', 'dinner', 'side', 'dessert', 'drink', 'bread']),
    /** Picks the icon, same set as the recipes log. */
    kind: z.enum(KINDS).default('main'),
    servings: z.string(),
    prepTime: z.string().optional(),
    cookTime: z.string().optional(),
    totalTime: z.string(),
    /** Which fasting rules it fits, e.g. "Fish, wine, and oil". */
    fasting: z.string().optional(),
    equipment: z.array(z.string()).default([]),
    pairsWith: z.array(reference('cookbook')).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog, docs, recipes, cookbook };

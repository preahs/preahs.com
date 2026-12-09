import rss from '@astrojs/rss';
import { getRecipes } from '../../lib/recipes';
import { feedFor } from '../../lib/feed';

// One item per dish cooked, newest first. Outside recipes link to the
// original; my own link into the cookbook. The id is the entry's key in
// recipes.yaml, so a dish cooked twice shows up as two distinct items.
export async function GET(context) {
  const recipes = await getRecipes();
  const feed = feedFor('/recipes/rss.xml');

  return rss({
    title: feed.title,
    description: feed.description,
    site: context.site,
    items: recipes.map((r) => ({
      title: r.title,
      pubDate: r.made,
      link: r.url,
      description: r.note
        ? `${r.note} (from ${r.source})`
        : `Cooked ${r.title}, from ${r.source}.`,
      categories: [r.kind],
      customData: `<guid isPermaLink="false">${new URL(`/recipes#${r.id}`, context.site).href}</guid>`,
    })),
  });
}

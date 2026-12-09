import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { articleItems, feedFor } from '../lib/feed';

export async function GET(context) {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  const feed = feedFor('/rss.xml');

  return rss({
    title: feed.title,
    description: feed.description,
    site: context.site,
    items: await articleItems(posts, '/blog', context.site),
  });
}

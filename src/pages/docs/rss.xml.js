import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { articleItems, feedFor } from '../../lib/feed';

export async function GET(context) {
  const docs = await getCollection('docs', ({ data }) => !data.draft);
  const feed = feedFor('/docs/rss.xml');

  return rss({
    title: feed.title,
    description: feed.description,
    site: context.site,
    items: await articleItems(docs, '/docs', context.site),
  });
}

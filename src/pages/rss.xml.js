import rss from '@astrojs/rss';
import { getCollection, render } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';

// Feed readers resolve relative URLs inconsistently (many ignore xml:base),
// so rewrite root-relative and protocol-relative src/href/srcset values to
// absolute URLs on the site origin.
function absolutizeUrls(html, site) {
  const origin = new URL(site).origin;
  const toAbs = (url) => {
    const u = url.trim();
    if (u.startsWith('//')) return `https:${u}`;
    if (u.startsWith('/')) return origin + u;
    return u;
  };
  return html
    .replace(/\s(src|href)="([^"]*)"/g, (_, attr, url) => ` ${attr}="${toAbs(url)}"`)
    .replace(/\ssrcset="([^"]*)"/g, (_, set) =>
      ` srcset="${set
        .split(',')
        .map((part) => {
          const [url, ...desc] = part.trim().split(/\s+/);
          return [toAbs(url), ...desc].join(' ');
        })
        .join(', ')}"`,
    );
}

// Strip site-only chrome that doesn't belong in a feed reader:
// the inline external-link icon appended by rehype-external-links.
function cleanForFeed(html) {
  return html.replace(/<svg[^>]*class="ext-link-icon"[\s\S]*?<\/svg>/g, '');
}

export async function GET(context) {
  const posts = (await getCollection('blog', ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

  const container = await AstroContainer.create();

  const items = await Promise.all(
    posts.map(async (post) => {
      const { Content } = await render(post);
      const html = await container.renderToString(Content);
      return {
        title: post.data.title,
        pubDate: post.data.date,
        description: post.data.description,
        link: `/blog/${post.id.replace(/\.mdx?$/, '')}`,
        categories: post.data.tags,
        content: absolutizeUrls(cleanForFeed(html), context.site),
      };
    }),
  );

  return rss({
    title: "Preah's Blog",
    description:
      'Field notes, writeups, and the occasional batch of kombucha gone right.',
    site: context.site,
    items,
  });
}

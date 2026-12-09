// ============================================================
//  Feed helpers — shared by every RSS endpoint (/rss.xml,
//  /docs/rss.xml, /recipes/rss.xml) and the /feeds page.
// ============================================================

import { render, type CollectionEntry } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';

/** Every feed the site publishes, in the order /feeds lists them. */
export const FEEDS = [
  {
    href: '/rss.xml',
    title: "Preah's Blog",
    label: 'Blog posts',
    description: 'Field notes, writeups, and the occasional batch of kombucha gone right.',
    blurb: 'Everything from the blog: personal posts, travel, tea, gaming, and tech notes.',
  },
  {
    href: '/docs/rss.xml',
    title: "Preah's Docs",
    label: 'Docs',
    description: 'Labs, runbooks, and reference material.',
    blurb: 'Technical writing: homelab runbooks, labs, and reference material.',
  },
  {
    href: '/recipes/rss.xml',
    title: "Preah's Recipes",
    label: 'Recipes',
    description: "A running log of the recipes I've been cooking.",
    blurb: 'Each dish I cook, as I log it, linked to the original recipe or my cookbook.',
  },
] as const;

export type FeedHref = (typeof FEEDS)[number]['href'];
export const feedFor = (href: FeedHref) => FEEDS.find((f) => f.href === href)!;

// Feed readers resolve relative URLs inconsistently (many ignore xml:base),
// so rewrite root-relative and protocol-relative src/href/srcset values to
// absolute URLs on the site origin.
export function absolutizeUrls(html: string, site: URL | string): string {
  const origin = new URL(site).origin;
  const toAbs = (url: string) => {
    const u = url.trim();
    if (u.startsWith('//')) return `https:${u}`;
    if (u.startsWith('/')) return origin + u;
    return u;
  };
  return html
    .replace(/\s(src|href)="([^"]*)"/g, (_, attr, url) => ` ${attr}="${toAbs(url)}"`)
    .replace(/\ssrcset="([^"]*)"/g, (_, set: string) =>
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
function cleanForFeed(html: string): string {
  return html.replace(/<svg[^>]*class="ext-link-icon"[\s\S]*?<\/svg>/g, '');
}

/** Full-content feed items for blog posts or docs, newest first. */
export async function articleItems(
  entries: CollectionEntry<'blog' | 'docs'>[],
  base: '/blog' | '/docs',
  site: URL | string,
) {
  const container = await AstroContainer.create();
  const sorted = [...entries].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  return Promise.all(
    sorted.map(async (entry) => {
      const { Content } = await render(entry);
      const html = await container.renderToString(Content);
      return {
        title: entry.data.title,
        pubDate: entry.data.date,
        description: entry.data.description,
        link: `${base}/${entry.id.replace(/\.mdx?$/, '')}`,
        categories: entry.data.tags,
        content: absolutizeUrls(cleanForFeed(html), site),
      };
    }),
  );
}

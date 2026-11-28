// ============================================================
//  /search.json — the static index the /search page fetches.
//
//  Built once at build time from the blog and docs collections.
//  Bodies are reduced to plain text (Markdown syntax, HTML and
//  URLs stripped) so the client can match and excerpt them
//  without shipping a Markdown parser. Code is kept as text:
//  runbook commands are exactly what you search for later.
// ============================================================

import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { formatDate } from '../lib/blog';

export interface SearchDoc {
  /** title */
  t: string;
  /** description */
  d: string;
  /** tags */
  g: string[];
  /** href */
  u: string;
  /** section: blog or docs */
  k: 'blog' | 'docs';
  /** display date, e.g. "Wed May. 13, 2026" */
  dt: string;
  /** plain-text body */
  b: string;
}

function toPlainText(md: string): string {
  return md
    .replace(/^---[\s\S]*?\n---\n/, '') // stray frontmatter
    .replace(/<!--[\s\S]*?-->/g, ' ') // HTML comments
    .replace(/^(```|~~~).*$/gm, ' ') // code fence markers (keep the code)
    .replace(/<[^>]+>/g, ' ') // inline HTML / components
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1') // images -> alt text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links -> link text
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1') // reference links
    .replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, ' ') // link definitions
    .replace(/https?:\/\/\S+/g, ' ') // bare URLs
    .replace(/^\s{0,3}>\s?\[![A-Z]+\]/gm, ' ') // GitHub alert markers
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '') // block markers
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, ' ') // table separator rows
    .replace(/[|*_`~=^]+/g, ' ') // inline emphasis / table pipes
    .replace(/:[a-z0-9_+-]+:/g, ' ') // :emoji: shortcodes
    .replace(/\s+/g, ' ')
    .trim();
}

const slugOf = (id: string) => id.replace(/\.mdx?$/, '');

export const GET: APIRoute = async () => {
  const notDraft = ({ data }: { data: { draft: boolean } }) => !data.draft;
  const [posts, docs] = await Promise.all([
    getCollection('blog', notDraft),
    getCollection('docs', notDraft),
  ]);

  const index: SearchDoc[] = [
    ...posts.map((p) => ({ entry: p, k: 'blog' as const })),
    ...docs.map((d) => ({ entry: d, k: 'docs' as const })),
  ]
    .sort((a, b) => b.entry.data.date.valueOf() - a.entry.data.date.valueOf())
    .map(({ entry, k }) => ({
      t: entry.data.title,
      d: entry.data.description,
      g: entry.data.tags,
      u: `/${k}/${slugOf(entry.id)}`,
      k,
      dt: formatDate(entry.data.date),
      b: toPlainText(entry.body ?? ''),
    }));

  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};

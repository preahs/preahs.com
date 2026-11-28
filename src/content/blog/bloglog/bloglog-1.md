---
title: "Bloglog #1"
description: "The first Bloglog since moving from Bear Blog: a running changelog of what's new on preahs.com. This one covers September through November 2026: search, full-post RSS, a recipes page, social cards, and more."
date: 2026-11-27T22:00:00
tags: [bloglog, meta, "2026"]
---

Welcome to the first **Bloglog**: a blog post about the blog. I tinker with this site constantly, and most of those changes happen behind the scenes in a commit message nobody reads. From now on, every so often, I'll round them up here so you know what's new and where to find it.

Each Bloglog picks up where the last one left off. This first one covers roughly the past three months, **September through November 2026**.

## New things to poke at

### Search

There's now a [Search](/search) page that covers every blog post and doc. It runs entirely in your browser off a small index generated at build time, so there's no third-party search service and nothing about what you type leaves the page. Press <kbd>/</kbd> anywhere on the site to jump straight to it.

### Recipes

I love to cook, so the site now has a dedicated [Recipes](/recipes) page that logs what I've made recently, with links to the original recipes. The home page also shows a short "Recently cooked" preview. I mentioned this in [Two Weeks Out](/blog/personal/two-weeks-out/), and I've been adding to it since.

### A proper 404 page

If you follow a broken link, you'll now land on a real 404 page instead of a generic error. It points you to my most recent posts and the main sections of the site, so a dead end at least leads somewhere.

### Recent docs on the home page

The home page now lists recent [docs](/docs) (my homelab runbooks) right next to recent writing, so the technical side of the site isn't buried.

## For RSS readers

**The [RSS feed](/rss.xml) now includes full posts**, not just summaries. You can read everything in your feed reader without clicking through, though I'd still love the visit. 😊

## Behind the scenes

These changes are less visible, but they make the site faster, more private, and nicer to share.

- **Fonts are self-hosted.** Newsreader, Source Serif 4, Crimson Pro, and Spline Sans Mono used to load from Google Fonts. They now come from this domain as variable fonts, which means fewer files and no requests to Google when you load a page.
- **Images are much lighter.** All images now go through Astro's image pipeline, which generates resized versions and loads them lazily. On my [Johnson Space Center post](/blog/travel/visiting-the-johnson-space-center/), with 13 photos, a phone now downloads about **1 MB instead of 11 MB**.
- **Link previews.** Every page now generates its own social card at build time, so links to the site show a title card instead of a bare URL when shared in chats or on social media. Pages also declare canonical URLs.
- **A lighter background.** The page color moved off the yellowed parchment tone to a cleaner creamy off-white, and I removed the faint dot grid.
- **Tidier code.** Every page now shares one base layout, and I removed some unused assets. You shouldn't notice any difference, which is the point.
- **Dependency updates.** Astro and its plugins are on current versions.

## Page updates

- **[Portfolio](/portfolio):** restructured around case studies. Four featured projects (a Proxmox NIC outage, CI security scanning, monitoring and alerting, and a Nextcloud 403 incident) each follow the same format: problem, what I did, outcome, and a link to the runbook. There's also a "Currently building" section for my AWS Solutions Architect studies and Active Directory lab. A public resume with personal details redacted is available as a PDF.
- **[Homelab](/homelab):** a big expansion with hardware specs, backup details, and an overview of my monitoring setup.
- **[Docs](/docs):** a new runbook, [Homelab Monitoring and Alerting with Prometheus, Grafana, Alertmanager, and ntfy](/docs/runbooks/homelab-monitoring-and-alerting/).
- **Resume:** updated for my last name change after the [wedding](/blog/personal/just-married/), plus a few small portfolio corrections.
- **Home page:** a tidied-up intro.

## What's next

I have more ideas in the queue, and they'll show up in the next Bloglog. If something on the site is broken or you'd like to see something added, let me know.

Until next time!

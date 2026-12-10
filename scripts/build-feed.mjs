#!/usr/bin/env node
/**
 * Build RSS/Atom feeds for topics and overall.
 * Run at build time: `node scripts/build-feed.mjs`
 * Outputs: public/feed.xml, public/feed-<topic>.xml
 */
import fs from 'fs'
import path from 'path'

const DATA_DIR = path.resolve('public/data')
const OUT_DIR = path.resolve('public')
const BASE_URL = 'https://ajeetkbhardwaj.github.io/papers'

function escapeXml(str) {
  return String(str).replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"').replace(/'/g, '&apos;')
}

function loadJson(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'))
}

function rowToPaper(row) {
  const [title, authors, date, venue, links, code, seen, also, first] = row
  const authorStr = Array.isArray(authors) ? authors.join(', ') : (authors || '')
  return {
    title: title || '',
    authors: authorStr,
    date: date || '',
    venue: venue || '',
    links: Object.entries(links || {}),
    code: code || '',
    seen: seen || '',
    also: also || [],
    first: first || ''
  }
}

function formatRfc822(dateStr) {
  const d = new Date(dateStr)
  return d.toUTCString()
}

function formatAtom(dateStr) {
  return new Date(dateStr).toISOString()
}

function buildRss(items, title, link, description) {
  const now = new Date().toUTCString()
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${link}</link>
    <description>${escapeXml(description)}</description>
    <language>en-GB</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${link}.xml" rel="self" type="application/rss+xml" />
    ${items.map(item => `
    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${item.link}</link>
      <guid isPermaLink="true">${item.link}</guid>
      <pubDate>${formatRfc822(item.date)}</pubDate>
      <description>${escapeXml(item.description)}</description>
    </item>`).join('')}
  </channel>
</rss>`
}

function buildAtom(items, title, link, description) {
  const now = new Date().toISOString()
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(title)}</title>
  <link href="${link}" rel="alternate" />
  <link href="${link}.xml" rel="self" />
  <id>${link}</id>
  <updated>${now}</updated>
  <subtitle>${escapeXml(description)}</subtitle>
  ${items.map(item => `
  <entry>
    <title>${escapeXml(item.title)}</title>
    <link href="${item.link}" />
    <id>${item.link}</id>
    <updated>${formatAtom(item.date)}</updated>
    <summary>${escapeXml(item.description)}</summary>
  </entry>`).join('')}
</feed>`
}

function paperToFeedItem(p, topicKey, baseUrl) {
  const url = `${baseUrl}?topic=${topicKey}&q=${encodeURIComponent(p.title)}`
  const desc = `${p.authors || 'Anonymous'}\n${p.venue} (${p.date})\n${p.title}`
  return { title: p.title, link: url, date: p.date, description: desc }
}

function main() {
  const topics = loadJson('topics.json')
  const allItems = []

  for (const topic of topics) {
    const data = loadJson(`${topic.key}.json`)
    const papers = data.papers.map(rowToPaper)
    const items = papers
      .map(p => paperToFeedItem(p, topic.key, BASE_URL))
      .filter(item => item.date && !isNaN(new Date(item.date).getTime()))
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 50)

    const rss = buildRss(items, `Research Papers: ${topic.title}`, `${BASE_URL}?topic=${topic.key}`, topic.about)
    const atom = buildAtom(items, `Research Papers: ${topic.title}`, `${BASE_URL}?topic=${topic.key}`, topic.about)

    fs.writeFileSync(path.join(OUT_DIR, `feed-${topic.key}.xml`), rss)
    fs.writeFileSync(path.join(OUT_DIR, `feed-${topic.key}.atom.xml`), atom)
    console.log(`Generated feed-${topic.key}.xml (${items.length} items)`)

    allItems.push(...items)
  }

  const overallItems = allItems
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 100)

  const overallRss = buildRss(overallItems, 'Research Papers (All Topics)', BASE_URL, 'Auto-updated, searchable lists of research papers')
  const overallAtom = buildAtom(overallItems, 'Research Papers (All Topics)', BASE_URL, 'Auto-updated, searchable lists of research papers')

  fs.writeFileSync(path.join(OUT_DIR, 'feed.xml'), overallRss)
  fs.writeFileSync(path.join(OUT_DIR, 'feed.atom.xml'), overallAtom)
  console.log(`Generated feed.xml (${overallItems.length} items)`)
}

main()
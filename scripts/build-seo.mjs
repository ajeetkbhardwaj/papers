#!/usr/bin/env node
/**
 * Build sitemap.xml and robots.txt.
 * Run at build time: `node scripts/build-seo.mjs`
 * Outputs: public/sitemap.xml, public/robots.txt
 */
import fs from 'fs'
import path from 'path'

const OUT_DIR = path.resolve('public')
const BASE_URL = 'https://ajeetkbhardwaj.github.io/papers'
const TOPICS = ['llm_serving', 'rag', 'agent_cdn', 'backdoor_attack', 'unlearning', 'federated']

function escapeXml(str) {
  return String(str).replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"').replace(/'/g, '&apos;')
}

function buildSitemap() {
  const now = new Date().toISOString().split('T')[0]
  const urls = [
    { url: BASE_URL, changefreq: 'daily', priority: 1.0 },
    ...TOPICS.map(t => ({ url: `${BASE_URL}/?topic=${t}`, changefreq: 'daily', priority: 0.8 })),
    { url: `${BASE_URL}/feed.xml`, changefreq: 'daily', priority: 0.5 },
    ...TOPICS.map(t => ({ url: `${BASE_URL}/feed-${t}.xml`, changefreq: 'daily', priority: 0.5 })),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${escapeXml(u.url)}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`
}

function buildRobots() {
  return `User-agent: *
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml

# Research Papers - auto-updated paper lists
# Crawler: https://github.com/mtuann/papers-crawler
`
}

function main() {
  fs.writeFileSync(path.join(OUT_DIR, 'sitemap.xml'), buildSitemap())
  console.log('Generated sitemap.xml')

  fs.writeFileSync(path.join(OUT_DIR, 'robots.txt'), buildRobots())
  console.log('Generated robots.txt')
}

main()
#!/usr/bin/env node
/**
 * Build slim index + year shards for large topics (federated, rag).
 * Reduces initial payload by loading only title/authors/venue/year/links first.
 * Run at build time: `node scripts/build-index.mjs`
 * Outputs: public/data/index.json, public/data/<topic>-index.json, public/data/<topic>-<year>.json
 */
import fs from 'fs'
import path from 'path'

const DATA_DIR = path.resolve('public/data')
const LARGE_TOPICS = ['federated', 'rag']
const INDEX_FIELDS = ['title', 'authors', 'date', 'venue', 'year', 'links', 'code', 'seen', 'id']

function loadJson(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'))
}

function saveJson(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data))
  const size = fs.statSync(path.join(DATA_DIR, file)).size
  console.log(`Generated ${file} (${(size/1024).toFixed(1)} KB)`)
}

function rowToPaper(row) {
  const [title, authors, date, venue, links, code, seen, also, first] = row
  const year = date?.slice(0, 4) || ''
  const authorStr = Array.isArray(authors) ? authors.join(', ') : (authors || '')
  const linkEntries = Object.entries(links || {})
  return {
    title: title || '',
    authors: authorStr,
    date: date || '',
    venue: venue || '',
    links: linkEntries,
    code: code || '',
    seen: seen || '',
    year,
    also: also || [],
    first: first || '',
    id: `${title}|${date}|${venue}`.slice(0, 100)
  }
}

function createSlimPaper(p, fields = INDEX_FIELDS) {
  const slim = {}
  for (const f of fields) slim[f] = p[f]
  return slim
}

function main() {
  const topics = loadJson('topics.json')

  const index = {}
  for (const t of topics) {
    index[t.key] = { count: t.count, updated: t.updated, with_code: t.with_code }
  }
  saveJson('index.json', index)

  for (const topic of topics) {
    const data = loadJson(`${topic.key}.json`)
    const papers = data.papers.map(rowToPaper)

    const slim = papers.map(p => createSlimPaper(p))
    saveJson(`${topic.key}-index.json`, slim)

    if (LARGE_TOPICS.includes(topic.key)) {
      const byYear = {}
      for (const p of papers) {
        const y = p.year
        if (!byYear[y]) byYear[y] = []
        byYear[y].push(createSlimPaper(p))
      }
      for (const [year, yearPapers] of Object.entries(byYear)) {
        saveJson(`${topic.key}-${year}.json`, yearPapers)
      }
      console.log(`  ${topic.key}: ${Object.keys(byYear).length} year shards`)
    }
  }
}

main()
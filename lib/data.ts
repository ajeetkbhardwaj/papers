export interface Topic {
  key: string; title: string; about: string; repo: string
  count: number; with_code: number; new_30d: number; updated: string
}
export interface Paper {
  id: string
  title: string; authors: string; date: string; venue: string
  links: [string, string][]; code: string; seen: string; year: string
  also: [string, string][]
  first: string
  kind: Kind
  doi?: string
  arxiv_id?: string
  openalex_id?: string
  s2_id?: string
  dblp_key?: string
  abstract?: string
  citations?: number
  citation_source?: string
  citation_updated?: string
  related?: string[]
  code_repo?: string
  code_stars?: number
  code_updated?: string
  discussion?: string[]
  venue_id?: string
  review_url?: string
  bibtex?: string
  tldr?: string
  version?: string
}

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
export const dataUrl = (file: string) => `${base}/data/${file}`
const FRESH: RequestInit = { cache: 'no-cache' }
const DATA_DIR = typeof window === 'undefined' ? 'public/data' : ''

async function loadJsonFromFs(file: string) {
  if (typeof window !== 'undefined') return null
  const fs = await import('fs')
  const path = await import('path')
  const filePath = path.join(process.cwd(), DATA_DIR, file)
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

export async function loadTopics(): Promise<Topic[]> {
  const fsData = await loadJsonFromFs('topics.json')
  if (fsData) return fsData
  const r = await fetch(dataUrl('topics.json'), FRESH)
  if (!r.ok) throw new Error(`topics.json ${r.status}`)
  return r.json()
}

export type Kind = 'published' | 'preprint' | 'other'
const REPOSITORY = /^(zenodo|figshare|research square|ssrn|ssrn electronic journal|osf preprints|hal|doaj|biorxiv|medrxiv|techrxiv|preprints\.org|authorea|engrxiv|psyarxiv|qeios|deleted journal)$|universit|repository|thesis|dissertation/
export function kindOf(venue: string): Kind {
  const v = venue.toLowerCase()
  if (!v || REPOSITORY.test(v)) return 'other'
  if (v === 'arxiv' || /\((submission|withdrawn|desk rejected)\)$/.test(v)) return 'preprint'
  return 'published'
}

export function venueFamily(venue: string): string {
  return venue.replace(/\s*\((submission|withdrawn|desk rejected)\)$/i, '').replace(/\s+(19|20)\d{2}(-(Spring|Fall))?$/, '').trim()
}
export const FAMILY = '@'
export const venueLabel = (v: string) => v.startsWith(FAMILY) ? `${v.slice(1)} (all years)` : v

type Row = [string, string[] | string, string, string, Record<string, string>, string, string, [string, string][]?, string?]

export async function loadPapers(key: string): Promise<Paper[]> {
  const fsData = await loadJsonFromFs(`${key}.json`)
  let papers: Row[]
  if (fsData) {
    papers = fsData.papers
  } else {
    const r = await fetch(dataUrl(`${key}.json`), FRESH)
    if (!r.ok) throw new Error(`${key}.json ${r.status}`)
    const data = (await r.json()) as { papers: Row[] }
    papers = data.papers
  }
  return papers.map(([title, authors, date, venue, links, code, seen, also, first]) => {
    const linkEntries = Object.entries(links)
    const extracted = extractIds(linkEntries)
    return {
      id: generatePaperId({ title, date, venue, ...extracted }),
      title, date, venue, code, seen, also: also || [], first: first || '', kind: kindOf(venue),
      authors: (Array.isArray(authors) ? authors.join(', ') : authors) || (/submission\)$/i.test(venue) ? 'Anonymous (under review)' : ''),
      links: linkEntries,
      year: date.slice(0, 4),
      ...extracted,
    }
  })
}

export function repoName(url: string) {
  const m = url.match(/github\.com\/([A-Za-z0-9-]+\/[A-Za-z0-9_.-]+)/)
  return m ? m[1].replace(/[.,;:]+$/, '').replace(/(\.git)+$/, '') : ''
}

export const TOPIC_COLOR: Record<string, string> = {
  llm_serving: '#7C3AED', rag: '#2563EB', agent_cdn: '#0891B2', federated: '#0F9F8F', backdoor_attack: '#E11D48', unlearning: '#D97706',
}
export const topicColor = (k: string) => TOPIC_COLOR[k] || '#4F46E5'

// --- ID extraction from existing links (no crawler changes needed) ---
export function extractIds(links: [string, string][]): { doi?: string; arxiv_id?: string; openalex_id?: string; s2_id?: string; dblp_key?: string } {
  const ids = {} as { doi?: string; arxiv_id?: string; openalex_id?: string; s2_id?: string; dblp_key?: string }
  for (const [source, url] of links) {
    const lower = source.toLowerCase()
    if (lower === 'doi' || lower === 'crossref') {
      const m = url.match(/doi\.org\/([^/?#]+)/i) || url.match(/10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i)
      if (m) ids.doi = m[0].replace(/^https?:\/\/doi\.org\//i, '').replace(/^https?:\/\/dx\.doi\.org\//i, '')
    }
    if (lower === 'arxiv') {
      const m = url.match(/arxiv\.org\/abs\/([^/?#]+)/i) || url.match(/arxiv\.org\/pdf\/([^/?#]+)/i) || url.match(/arxiv[.:](\d{4}\.\d{4,5})/i)
      if (m) ids.arxiv_id = m[1].replace(/v\d+$/, '')
    }
    if (lower === 'openalex') {
      const m = url.match(/openalex\.org\/W(\d+)/i) || url.match(/W(\d{8,})/)
      if (m) ids.openalex_id = `W${m[1]}`
    }
    if (lower === 'semantic scholar' || lower === 'semanticscholar') {
      const m = url.match(/semanticscholar\.org\/paper\/[^/]+\/([a-f0-9]{40,})/i)
      if (m) ids.s2_id = m[1]
    }
    if (lower === 'dblp') {
      const m = url.match(/dblp\.org\/(?:rec|pid)\/([^/?#]+)/i)
      if (m) ids.dblp_key = m[1]
    }
  }
  return ids
}

// --- build-time utilities (used by scripts/) ---
export function generatePaperId(paper: Pick<Paper, 'title' | 'date' | 'venue' | 'doi' | 'arxiv_id' | 'openalex_id'>): string {
  if (paper.doi) return `doi:${paper.doi}`
  if (paper.arxiv_id) return `arxiv:${paper.arxiv_id}`
  if (paper.openalex_id) return `openalex:${paper.openalex_id}`
  return `${paper.title}|${paper.date}|${paper.venue}`.slice(0, 100)
}

export function slugify(str: string): string {
  return str.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80)
}
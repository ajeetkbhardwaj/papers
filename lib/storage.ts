import type { Paper, Kind } from '@/lib/data'
import type { Filters } from '@/app/page'
import type { SortState } from '@/components/PaperTable'

const SAVED_KEY = 'papers-saved-v1'
const SAVED_SEARCHES_KEY = 'papers-saved-searches-v1'

interface RawSavedPaper {
  id: string
  title: string
  authors: string
  date: string
  venue: string
  links: [string, string][]
  code: string
  savedAt: string
}

function toPaper(raw: RawSavedPaper): Paper {
  return {
    ...raw,
    seen: raw.date,
    year: raw.date.slice(0, 4),
    also: [],
    first: '',
    kind: 'other' as Kind,
  }
}

function getRawSavedPapers(): RawSavedPaper[] {
  if (typeof window === 'undefined') return []
  try {
    const data = localStorage.getItem(SAVED_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

export interface SavedSearch {
  id: string
  name: string
  topic: string
  filters: Filters
  sort: SortState
  view: 'table' | 'cards'
  createdAt: string
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function getSavedPapers(): Paper[] {
  return getRawSavedPapers().map(toPaper)
}

export function savePaper(paper: Paper): void {
  const saved = getRawSavedPapers()
  const id = `${paper.title}|${paper.date}|${paper.venue}`.slice(0, 100)
  if (saved.some(p => p.id === id)) return
  const entry: RawSavedPaper = {
    id,
    title: paper.title,
    authors: paper.authors,
    date: paper.date,
    venue: paper.venue,
    links: paper.links,
    code: paper.code,
    savedAt: new Date().toISOString(),
  }
  localStorage.setItem(SAVED_KEY, JSON.stringify([entry, ...saved]))
}

export function unsavePaper(paper: Paper): void {
  const saved = getRawSavedPapers()
  const id = `${paper.title}|${paper.date}|${paper.venue}`.slice(0, 100)
  const filtered = saved.filter(p => p.id !== id)
  localStorage.setItem(SAVED_KEY, JSON.stringify(filtered))
}

export function isPaperSaved(paper: Paper): boolean {
  const saved = getRawSavedPapers()
  const id = `${paper.title}|${paper.date}|${paper.venue}`.slice(0, 100)
  return saved.some(p => p.id === id)
}

export function getSavedSearches(): SavedSearch[] {
  if (typeof window === 'undefined') return []
  try {
    const data = localStorage.getItem(SAVED_SEARCHES_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

export function saveSearch(name: string, topic: string, filters: Filters, sort: SortState, view: 'table' | 'cards'): void {
  const searches = getSavedSearches()
  const entry: SavedSearch = {
    id: generateId(),
    name,
    topic,
    filters,
    sort,
    view,
    createdAt: new Date().toISOString(),
  }
  localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify([entry, ...searches]))
}

export function deleteSavedSearch(id: string): void {
  const searches = getSavedSearches()
  localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(searches.filter(s => s.id !== id)))
}
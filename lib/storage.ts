import type { Paper, Filters, SortState } from '@/app/page'

const SAVED_KEY = 'papers-saved-v1'
const SAVED_SEARCHES_KEY = 'papers-saved-searches-v1'

export interface SavedPaper {
  id: string
  title: string
  authors: string
  date: string
  venue: string
  links: [string, string][]
  code: string
  savedAt: string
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

export function getSavedPapers(): SavedPaper[] {
  if (typeof window === 'undefined') return []
  try {
    const data = localStorage.getItem(SAVED_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

export function savePaper(paper: Paper): void {
  const saved = getSavedPapers()
  const id = `${paper.title}|${paper.date}|${paper.venue}`.slice(0, 100)
  if (saved.some(p => p.id === id)) return
  const entry: SavedPaper = {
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
  const saved = getSavedPapers()
  const id = `${paper.title}|${paper.date}|${paper.venue}`.slice(0, 100)
  const filtered = saved.filter(p => p.id !== id)
  localStorage.setItem(SAVED_KEY, JSON.stringify(filtered))
}

export function isPaperSaved(paper: Paper): boolean {
  const saved = getSavedPapers()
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
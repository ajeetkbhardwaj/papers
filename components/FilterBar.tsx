'use client'
import { useState, useMemo } from 'react'
import { FAMILY, venueLabel } from '@/lib/data'
import VenueFilter from './VenueFilter'
import { Download } from './icons'
import type { Filters } from '@/app/page'
import type { Paper } from '@/lib/data'
import type { SortKey, SortState } from '@/components/PaperTable'

interface FilterBarProps {
  raw: Filters
  f: Filters
  set: (patch: Partial<Filters>) => void
  papers: Paper[]
  venueCounts: [string, number][]
  venueFamilies: [string, number, number][]
  years: string[]
  sources: string[]
  sort: SortState
  setSort: (s: SortState) => void
  view: 'table' | 'cards'
  filteredCount: number
  onDownload: () => void
  onClearAll: () => void
  activeChips: [string, () => void][]
}

export default function FilterBar({
  raw,
  f,
  set,
  papers,
  venueCounts,
  venueFamilies,
  years,
  sources,
  sort,
  setSort,
  view,
  filteredCount,
  onDownload,
  onClearAll,
  activeChips,
}: FilterBarProps) {
  const [open, setOpen] = useState(false)
  const small = 'input !h-8 w-full !px-2 text-xs'
  const filterCount = useMemo(() => {
    let c = 0
    if (raw.title) c++
    if (raw.author) c++
    if (raw.y1 || raw.y2) c++
    if (raw.source) c++
    if (raw.code) c++
    if (raw.kind) c++
    if (raw.venues.length) c += raw.venues.length
    return c
  }, [raw])

  const yearSel = (val: string, k: 'y1' | 'y2', ph: string) => (
    <select value={val} onChange={e => set({ [k]: e.target.value })} className={small} aria-label={ph}>
      <option value="">{ph}</option>{years.map(y => <option key={y} value={y}>{y}</option>)}
    </select>
  )

  const filterRows = (
    <>
      <div className="flex gap-1 [&>select]:min-w-0 [&>select]:flex-1" role="group" aria-label="Year range">
        {yearSel(raw.y1, 'y1', 'From year')}{yearSel(raw.y2, 'y2', 'To year')}
      </div>
      <input value={raw.title} onChange={e => set({ title: e.target.value })} placeholder="Filter title…" aria-label="Filter by title" className={small} />
      <input value={raw.author} onChange={e => set({ author: e.target.value })} placeholder="Filter author…" aria-label="Filter by author" className={small} />
      <div className="flex flex-col gap-1">
        <VenueFilter counts={venueCounts} families={venueFamilies} selected={raw.venues} onChange={v => set({ venues: v })} />
        <select value={raw.kind} onChange={e => set({ kind: e.target.value as Filters['kind'] })} className={small} aria-label="Paper type">
          <option value="">All types</option>
          <option value="published">Published</option>
          <option value="preprint">Preprints & submissions</option>
          <option value="other">Repositories & other</option>
        </select>
      </div>
      <select value={raw.source} onChange={e => set({ source: e.target.value })} className={small} aria-label="Source">
        <option value="">All sources</option>{sources.map(s => <option key={s}>{s}</option>)}
      </select>
      <label className="flex h-8 cursor-pointer items-center gap-2 text-xs font-medium">
        <input type="checkbox" checked={raw.code} onChange={e => set({ code: e.target.checked })} className="h-4 w-4 accent-[#4F46E5]" /> Has code
      </label>
    </>
  )

  return (
    <div className="mb-3">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="filter-panel"
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
          open
            ? 'border-accent bg-accent-soft text-accent dark:bg-accent-softdark dark:text-accent-dark'
            : 'border-line bg-surface hover:border-accent/50 dark:border-line-dark dark:bg-surface-dark'
          } ${filterCount > 0 ? 'ring-2 ring-accent/50' : ''}`}
      >
        <svg className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
        <span>Filters</span>
        {filterCount > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent/20 px-1.5 text-[11px] font-semibold text-accent dark:bg-accent/30 dark:text-accent-dark">
            {filterCount}
          </span>
        )}
      </button>

      <div id="filter-panel" role="region" aria-label="Advanced filters" className={`overflow-hidden transition-all duration-200 ${open ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="card mt-2 p-3 sm:grid grid-cols-2 gap-2 lg:grid-cols-6">
          {filterRows}
        </div>
        <div className="card mt-2 p-3 flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs muted">Sort:</label>
            <select value={`${sort.key}.${sort.dir}`} onChange={e => { const [k, d] = e.target.value.split('.'); setSort({ key: k as SortKey, dir: d as 'asc' | 'desc' }) }} className={small} aria-label="Sort">
              <option value="date.desc">Newest first</option>
              <option value="date.asc">Oldest first</option>
              <option value="title.asc">Title A–Z</option>
              <option value="title.desc">Title Z–A</option>
              <option value="venue.asc">Venue A–Z</option>
              <option value="venue.desc">Venue Z–A</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button onClick={onDownload} disabled={!filteredCount} className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline disabled:opacity-40 dark:text-accent-dark">
              <Download className="h-4 w-4" /> CSV
            </button>
            {activeChips.length > 0 && <button onClick={onClearAll} className="text-xs muted hover:underline">Clear all</button>}
          </div>
        </div>
      </div>
    </div>
  )
}
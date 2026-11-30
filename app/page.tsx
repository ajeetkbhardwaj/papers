'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import FilterBar from '@/components/FilterBar'
import CommandPalette from '@/components/CommandPalette'
import PaperDetailSheet from '@/components/PaperDetailSheet'
import NewSinceLastVisit from '@/components/NewSinceLastVisit'
import PaperCard from '@/components/PaperCard'
import PaperTable, { SortKey, SortState } from '@/components/PaperTable'
import { Download, Search } from '@/components/icons'
import { FAMILY, Kind, loadPapers, loadTopics, Paper, Topic, topicColor, venueFamily, venueLabel } from '@/lib/data'
import { savePaper, unsavePaper, isPaperSaved, getSavedPapers, getSavedSearches, saveSearch } from '@/lib/storage'
import { toBibtex, toRIS, toMarkdown, downloadBibtex, downloadRIS, downloadMarkdown, downloadCSV } from '@/lib/export'

type View = 'table' | 'cards'
interface Filters {
  q: string; title: string; author: string; venues: string[]
  y1: string; y2: string; source: string; code: boolean; kind: '' | Kind
}
const EMPTY: Filters = { q: '', title: '', author: '', venues: [], y1: '', y2: '', source: '', code: false, kind: '' }
const KINDS: [Kind, string][] = [['published', 'Published'], ['preprint', 'Preprints & submissions'], ['other', 'Repositories & other']]
const SORTS: [string, string][] = [
  ['date.desc', 'Newest first'], ['date.asc', 'Oldest first'],
  ['title.asc', 'Title A–Z'], ['title.desc', 'Title Z–A'],
  ['venue.asc', 'Venue A–Z'], ['venue.desc', 'Venue Z–A'],
]
const dec = (s: string) => { try { return decodeURIComponent(s) } catch { return s } }

function useDebounced<T>(v: T, ms = 200) {
  const [d, setD] = useState(v)
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t) }, [v, ms])
  return d
}

function match(p: Paper, f: Filters, skipVenue = false) {
  const has = (s: string, q: string) => s.toLowerCase().includes(q.toLowerCase())
  return (!f.q || has(p.title, f.q) || has(p.authors, f.q) || has(p.venue, f.q)) &&
    (!f.title || has(p.title, f.title)) &&
    (!f.author || has(p.authors, f.author)) &&
    (skipVenue || !f.venues.length || f.venues.includes(p.venue) || f.venues.includes(FAMILY + venueFamily(p.venue))) &&
    (!f.y1 || p.year >= f.y1) && (!f.y2 || p.year <= f.y2) &&
    (!f.source || p.links.some(l => l[0] === f.source)) &&
    (!f.code || p.code.includes('github.com')) &&
    (!f.kind || p.kind === f.kind)
}

function toCsv(rows: Paper[]) {
  const esc = (s: string) => `"${(s || '').replace(/"/g, '""')}"`
  const lines = ['title,authors,date,venue,url,code']
  for (const p of rows) lines.push([p.title, p.authors, p.date, p.venue, p.links[0]?.[1] || '', p.code].map(esc).join(','))
  return lines.join('\n')
}

function pageList(page: number, pages: number): (number | '…')[] {
  const s = new Set([1, pages, page - 1, page, page + 1].filter(n => n >= 1 && n <= pages))
  const out: (number | '…')[] = []
  let prev = 0
  for (const n of Array.from(s).sort((a, b) => a - b)) { if (n - prev > 1) out.push('…'); out.push(n); prev = n }
  return out
}

export default function Home() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [topic, setTopic] = useState('')
  const [papers, setPapers] = useState<Paper[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null)
  const [savedPapers, setSavedPapers] = useState<Paper[]>([])
  const urlTopic = useRef<string | null>(null)
  const [raw, setRaw] = useState<Filters>(EMPTY)
  const f = useDebounced(raw)
  const [sort, setSort] = useState<SortState>({ key: 'date', dir: 'desc' })
  const [view, setView] = useState<View>('table')
  const [size, setSize] = useState(100)
  const [page, setPage] = useState(1)
  const set = (patch: Partial<Filters>) => setRaw(r => ({ ...r, ...patch }))

  // global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setPaletteOpen(true) }
      if (e.key === '/' && e.target instanceof HTMLInputElement === false && e.target instanceof HTMLTextAreaElement === false) {
        e.preventDefault()
        document.getElementById('hero-search')?.focus()
      }
      if (e.key === '?') { /* TODO: shortcuts dialog */ }
      if (e.key === 't' && !(e.target instanceof HTMLInputElement)) { chooseView('table') }
      if (e.key === 'c' && !(e.target instanceof HTMLInputElement)) { chooseView('cards') }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [view])

  // handle opening related papers from detail sheet
  useEffect(() => {
    const handler = (e: CustomEvent<Paper>) => openPaper(e.detail)
    window.addEventListener('open-related-paper', handler as EventListener)
    return () => window.removeEventListener('open-related-paper', handler as EventListener)
  }, [])

  // load saved papers on mount
  useEffect(() => {
    try {
      const saved = getSavedPapers()
      const paperMap = new Map(saved.map(p => [`${p.title}|${p.date}|${p.venue}`.slice(0, 100), p]))
      setSavedPapers(Array.from(paperMap.values()))
    } catch {}
  }, [])

  // parse shareable state once from the URL / screen size
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    urlTopic.current = p.get('topic')
    setRaw({ q: p.get('q') || '', title: p.get('ti') || '', author: p.get('au') || '',
      venues: p.get('v') ? p.get('v')!.split('|').map(dec) : [], y1: p.get('y1') || '', y2: p.get('y2') || '',
      source: p.get('src') || '', code: p.get('code') === '1',
      kind: (['published', 'preprint', 'other'].includes(p.get('kind') || '') ? p.get('kind') : '') as Filters['kind'] })
    const [k, d] = (p.get('sort') || 'date.desc').split('.')
    setSort({ key: (k as SortKey) || 'date', dir: d === 'asc' ? 'asc' : 'desc' })
    let v = p.get('view') as View | null
    if (!v) { try { v = localStorage.getItem('view') as View | null } catch {} }
    setView(v || (window.matchMedia('(min-width: 1024px)').matches ? 'table' : 'cards'))
  }, [])

  // load the topic list (retryable)
  useEffect(() => {
    let alive = true
    setError(null)
    loadTopics()
      .then(ts => { if (!alive) return; setTopics(ts); setTopic(ts.find(t => t.key === urlTopic.current)?.key || ts[0]?.key || '') })
      .catch(() => { if (alive) { setError('Could not load topics. Check your connection and retry.'); setLoading(false) } })
    return () => { alive = false }
  }, [retryKey])

  // load papers for the active topic (retryable)
  useEffect(() => {
    if (!topic) return
    let alive = true
    setLoading(true); setError(null)
    loadPapers(topic)
      .then(ps => { if (alive) { setPapers(ps); setLoading(false) } })
      .catch(() => { if (alive) { setPapers([]); setError('Could not load papers for this topic. Check your connection and retry.'); setLoading(false) } })
    return () => { alive = false }
  }, [topic, retryKey])

  useEffect(() => setPage(1), [topic, f, sort, size])

  // shareable URL
  useEffect(() => {
    if (!topic) return
    const p = new URLSearchParams({ topic })
    const put = (k: string, v: string) => v && p.set(k, v)
    put('q', f.q); put('ti', f.title); put('au', f.author); put('v', f.venues.map(encodeURIComponent).join('|'))
    put('y1', f.y1); put('y2', f.y2); put('src', f.source); put('code', f.code ? '1' : ''); put('kind', f.kind)
    if (sort.key !== 'date' || sort.dir !== 'desc') p.set('sort', `${sort.key}.${sort.dir}`)
    p.set('view', view)
    window.history.replaceState(null, '', `?${p.toString()}`)
  }, [topic, f, sort, view])

  const years = useMemo(() => Array.from(new Set(papers.map(p => p.year).filter(Boolean))).sort(), [papers])
  const sources = useMemo(() => Array.from(new Set(papers.flatMap(p => p.links.map(l => l[0])))).sort(), [papers])
  const venueCounts = useMemo(() => {
    const c = new Map<string, number>()
    for (const p of papers) if (p.venue && match(p, f, true)) c.set(p.venue, (c.get(p.venue) || 0) + 1)
    return Array.from(c.entries()).sort((a, b) => b[1] - a[1])
  }, [papers, f])
  // families with papers from 2+ years / statuses: [family, total, number of venues]
  const venueFamilies = useMemo(() => {
    const c = new Map<string, [number, number]>()
    for (const [v, n] of venueCounts) {
      const fam = venueFamily(v)
      if (fam === v) continue
      const [t, k] = c.get(fam) || [0, 0]
      c.set(fam, [t + n, k + 1])
    }
    return Array.from(c.entries()).filter(([, [, k]]) => k > 1).map(([fam, [t, k]]) => [fam, t, k] as [string, number, number])
      .sort((a, b) => b[1] - a[1])
  }, [venueCounts])
  const filtered = useMemo(() => {
    const out = papers.filter(p => match(p, f))
    const cmp: Record<SortKey, (a: Paper, b: Paper) => number> = {
      date: (a, b) => a.date.localeCompare(b.date), title: (a, b) => a.title.localeCompare(b.title),
      venue: (a, b) => a.venue.localeCompare(b.venue) || b.date.localeCompare(a.date),
    }
    out.sort(cmp[sort.key])
    if (sort.dir === 'desc') out.reverse()
    return out
  }, [papers, f, sort])

  const current = topics.find(t => t.key === topic)
  const pages = Math.max(1, Math.ceil(filtered.length / size))
  const shown = filtered.slice((page - 1) * size, page * size)
  const newSince = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10) }, [])
  const go = (n: number) => { setPage(n); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const onSort = (k: SortKey) => setSort(s => ({ key: k, dir: s.key === k && s.dir === 'desc' ? 'asc' : k === 'date' ? 'desc' : s.key === k ? 'desc' : 'asc' }))
  const chooseView = (v: View) => { setView(v); try { localStorage.setItem('view', v) } catch {} }
  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(filtered)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = `papers_${topic}_filtered.csv`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const downloadBibtexAll = () => downloadBibtex(filtered, `papers_${topic}_filtered.bib`)
  const downloadRISAll = () => downloadRIS(filtered, `papers_${topic}_filtered.ris`)
  const downloadMarkdownAll = () => downloadMarkdown(filtered, `papers_${topic}_filtered.md`)

  const openPaper = (p: Paper) => setSelectedPaper(p)
  const closePaper = () => setSelectedPaper(null)
  const toggleSave = (p: Paper) => {
    const saved = isPaperSaved(p)
    if (saved) { unsavePaper(p); setSavedPapers(s => s.filter(sp => sp.id !== `${p.title}|${p.date}|${p.venue}`.slice(0, 100))) }
    else { savePaper(p); setSavedPapers(s => [...s, { id: `${p.title}|${p.date}|${p.venue}`.slice(0, 100), title: p.title, authors: p.authors, date: p.date, venue: p.venue, links: p.links, code: p.code, savedAt: new Date().toISOString() }]) }
  }
  const copyLink = (p: Paper) => {
    const url = p.links[0]?.[1] || window.location.href
    navigator.clipboard.writeText(url).catch(() => {})
  }
  const copyCite = (p: Paper) => {
    navigator.clipboard.writeText(toBibtex([p])).catch(() => {})
  }

  // active-filter chips
  const chips: [string, () => void][] = []
  if (raw.q) chips.push([`“${raw.q}”`, () => set({ q: '' })])
  if (raw.title) chips.push([`title: ${raw.title}`, () => set({ title: '' })])
  if (raw.author) chips.push([`author: ${raw.author}`, () => set({ author: '' })])
  raw.venues.forEach(v => chips.push([venueLabel(v), () => set({ venues: raw.venues.filter(x => x !== v) })]))
  if (raw.y1 || raw.y2) chips.push([`${raw.y1 || '…'}–${raw.y2 || '…'}`, () => set({ y1: '', y2: '' })])
  if (raw.source) chips.push([`source: ${raw.source}`, () => set({ source: '' })])
  if (raw.code) chips.push(['with code', () => set({ code: false })])
  if (raw.kind) chips.push([KINDS.find(k => k[0] === raw.kind)![1].toLowerCase(), () => set({ kind: '' })])

  return (
    <>
      <a href="#main"
         className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-pop dark:focus:bg-surface-dark">
        Skip to content
      </a>
      <Header />
      <main id="main" aria-busy={loading} className="mx-auto max-w-7xl px-4 pb-16">
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 py-5" aria-label="Topics">
          {topics.map(t => {
            const active = t.key === topic
            return (
              <button key={t.key} onClick={() => { setTopic(t.key); setRaw(EMPTY) }} aria-current={active ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${active
                  ? 'border-transparent bg-ink text-white shadow-card dark:bg-ink-dark dark:text-canvas-dark'
                  : 'border-line bg-surface hover:border-accent/50 dark:border-line-dark dark:bg-surface-dark'}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: topicColor(t.key) }} />
                {t.title}<span className={`tabular-nums text-xs ${active ? 'opacity-70' : 'muted'}`}>{t.count.toLocaleString()}</span>
              </button>
            )
          })}
        </nav>

        {current && <Hero topic={topic} raw={raw} set={set} f={f} topics={topics} />}
        <NewSinceLastVisit papers={papers} topic={topic} />

        {/* view switch */}
        <div className="mb-3 flex justify-end">
          <div className="inline-flex rounded-lg border border-line p-0.5 dark:border-line-dark" role="group" aria-label="View">
            {(['table', 'cards'] as View[]).map(v => (
              <button key={v} onClick={() => chooseView(v)} aria-pressed={view === v} aria-label={v === 'table' ? 'Table view' : 'Card view'}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${view === v ? 'bg-surface shadow-card dark:bg-surface-dark' : 'muted'}`}>
                {v === 'table' ? '☰ Table' : '▤ Cards'}
              </button>
            ))}
          </div>
        </div>

        {/* active filters + counts + CSV */}
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium" role="status" aria-live="polite">{loading ? 'Loading…' : `${filtered.length.toLocaleString()} papers`}</span>
          {chips.map(([label, clear]) => (
            <button key={label} onClick={clear} aria-label={`Remove filter: ${label}`}
              className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent dark:bg-accent-softdark dark:text-accent-dark">
              {label}<span aria-hidden="true">✕</span>
            </button>
          ))}
          {chips.length > 1 && <button onClick={() => setRaw(EMPTY)} className="text-xs muted hover:underline">Clear all</button>}
          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={downloadBibtexAll} disabled={!filtered.length} aria-label="Download filtered results as BibTeX"
              className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline disabled:opacity-40 dark:text-accent-dark">
              <Download className="h-4 w-4" /> .bib
            </button>
            <button onClick={downloadRISAll} disabled={!filtered.length} aria-label="Download filtered results as RIS"
              className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline disabled:opacity-40 dark:text-accent-dark">
              <Download className="h-4 w-4" /> .ris
            </button>
            <button onClick={downloadMarkdownAll} disabled={!filtered.length} aria-label="Download filtered results as Markdown"
              className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline disabled:opacity-40 dark:text-accent-dark">
              <Download className="h-4 w-4" /> .md
            </button>
            <button onClick={download} disabled={!filtered.length} aria-label="Download filtered results as CSV"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline disabled:opacity-40 dark:text-accent-dark">
              <Download /> CSV{chips.length ? ' (filtered)' : ''}
            </button>
          </div>
        </div>

        {/* collapsible advanced filters */}
        <FilterBar
          raw={raw} f={f} set={set}
          papers={papers}
          venueCounts={venueCounts} venueFamilies={venueFamilies}
          years={years} sources={sources}
          sort={sort} setSort={setSort}
          view={view}
          filteredCount={filtered.length}
          onDownload={download}
          onClearAll={() => setRaw(EMPTY)}
          activeChips={chips}
        />

        {error && !loading && (
          <div className="card mt-3 p-8 text-center" role="alert">
            <p className="font-medium">{error}</p>
            <button onClick={() => setRetryKey(k => k + 1)}
              className="mt-3 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 dark:bg-accent-dark dark:text-canvas-dark">
              Retry
            </button>
          </div>
        )}

        {!error && (loading ? (
          <div className="card h-96 animate-pulse" />
        ) : view === 'table' ? (
          <PaperTable rows={shown} sort={sort} onSort={onSort} newSince={newSince} onOpen={openPaper} />
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3">{shown.map((p, i) => <PaperCard key={p.title + i} p={p} q={f.q} isNew={p.seen >= newSince} onOpen={openPaper} />)}</div>
          </>
        ))}

        {!loading && !error && !filtered.length && (
          <div className="card mt-3 p-10 text-center" role="status">
            <p className="font-medium">No papers match these filters.</p>
            <p className="mt-1 text-sm muted">Try a broader search or remove some filters.</p>
            <button className="mt-3 text-sm text-accent hover:underline dark:text-accent-dark" onClick={() => setRaw(EMPTY)}>Clear filters</button>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <nav className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pagination">
            <span className="muted tabular-nums">{((page - 1) * size + 1).toLocaleString()}–{Math.min(page * size, filtered.length).toLocaleString()} of {filtered.length.toLocaleString()}</span>
            <div className="flex items-center gap-1">
              <button disabled={page === 1} onClick={() => go(page - 1)} aria-label="Previous page" className="input !h-8 !px-2.5 disabled:opacity-40">‹</button>
              {pageList(page, pages).map((n, i) => n === '…' ? <span key={`e${i}`} className="px-1 muted">…</span> : (
                <button key={n} onClick={() => go(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} className={`input !h-8 min-w-[2rem] !px-2 tabular-nums ${n === page ? '!border-accent bg-accent-soft font-semibold text-accent dark:bg-accent-softdark dark:text-accent-dark' : ''}`}>{n}</button>
              ))}
              <button disabled={page === pages} onClick={() => go(page + 1)} aria-label="Next page" className="input !h-8 !px-2.5 disabled:opacity-40">›</button>
            </div>
            <select value={size} onChange={e => setSize(Number(e.target.value))} className="input !h-8 text-xs" aria-label="Rows per page">
              {[25, 50, 100, 200].map(n => <option key={n} value={n}>{n} / page</option>)}
            </select>
          </nav>
        )}
      </main>

      <footer className="border-t border-line py-8 text-sm dark:border-line-dark">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:justify-between">
          <div className="max-w-xl muted">
            <p>Collected automatically from arXiv, OpenAlex, DBLP, OpenReview, Semantic Scholar, Crossref, Hugging Face Papers and conference proceedings, merged by title. Maintained by{' '}
              <a className="font-medium text-ink hover:underline dark:text-ink-dark" href="https://github.com/mtuann" target="_blank" rel="noreferrer">Tuan Nguyen</a>.</p>
            <p className="mt-1">If this helps your research, you can support it on{' '}
              <a className="font-medium text-ink hover:underline dark:text-ink-dark" href="https://ko-fi.com/miutheladycat" target="_blank" rel="noreferrer">Ko-fi</a>.</p>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {topics.filter(t => t.repo).map(t => (
              <a key={t.key} href={`https://github.com/${t.repo}`} target="_blank" rel="noreferrer" className="muted hover:text-accent dark:hover:text-accent-dark">{t.title} on GitHub</a>
            ))}
          </div>
        </div>
      </footer>
    <PaperDetailSheet
      paper={selectedPaper}
      onClose={closePaper}
      onSave={toggleSave}
      onCopyLink={copyLink}
      onCite={copyCite}
      isSaved={selectedPaper ? isPaperSaved(selectedPaper) : false}
      relatedPapers={filtered}
    />
    <CommandPalette
      isOpen={paletteOpen}
      onClose={() => setPaletteOpen(false)}
      topics={topics}
      currentTopic={topic}
      setTopic={setTopic}
      raw={raw}
      setRaw={setRaw}
      filteredCount={filtered.length}
      onDownload={download}
      view={view}
      setView={setView}
      sort={sort}
      setSort={setSort}
    />
    </>
  )
}

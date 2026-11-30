'use client'
import { useEffect, useRef, useMemo } from 'react'
import { GitHub, Download } from './icons'
import type { Paper } from '@/app/page'
import { repoName } from '@/lib/data'

interface PaperDetailSheetProps {
  paper: Paper | null
  onClose: () => void
  onSave: (paper: Paper) => void
  onCopyLink: (paper: Paper) => void
  onCite: (paper: Paper) => void
  isSaved: boolean
  relatedPapers: Paper[]
}

function authorOverlap(a: string, b: string): number {
  if (!a || !b) return 0
  const setA = new Set(a.toLowerCase().split(', '))
  const setB = new Set(b.toLowerCase().split(', '))
  let count = 0
  for (const x of setA) if (setB.has(x)) count++
  return count
}

function titleOverlap(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/).filter(w => w.length > 3))
  const wordsB = new Set(b.toLowerCase().split(/\s+/).filter(w => w.length > 3))
  let count = 0
  for (const w of wordsA) if (wordsB.has(w)) count++
  return count
}

export default function PaperDetailSheet({
  paper,
  onClose,
  onSave,
  onCopyLink,
  onCite,
  isSaved,
  relatedPapers,
}: PaperDetailSheetProps) {
  const focusRef = useRef<HTMLButtonElement>(null)
  const previousActive = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (paper) {
      previousActive.current = document.activeElement as HTMLElement
      focusRef.current?.focus()
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.body.style.overflow = ''
      previousActive.current?.focus()
    }
  }, [paper])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!paper) return null

  const url = paper.links[0]?.[1]
  const repo = repoName(paper.code)

  const formatDate = (d: string) => d

  const bibtex = `@article{${paper.id.replace(/[^a-zA-Z0-9]/g, '')},
  title = {${paper.title.replace(/[{}]/g, '')}},
  author = {${paper.authors.replace(/ and /g, ' and ')}},
  journal = {${paper.venue}},
  year = {${paper.date.slice(0, 4)}},
  ${paper.doi ? `doi = {${paper.doi}},` : ''}
  ${paper.arxiv_id ? `arxiv = {${paper.arxiv_id}},` : ''}
  ${paper.openalex_id ? `openalex = {${paper.openalex_id}},` : ''}
  ${paper.links[0]?.[1] ? `url = {${paper.links[0][1]}},` : ''}
  ${paper.code ? `note = {Code: ${paper.code}},` : ''}
}`

  const newSince = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10) }, [])

  const related = useMemo(() => {
    return relatedPapers
      .filter(p => p.title !== paper.title || p.date !== paper.date || p.venue !== paper.venue)
      .map(p => {
        let score = 0
        // Exact ID matches (highest confidence)
        if (paper.doi && p.doi && paper.doi === p.doi) score += 10
        if (paper.arxiv_id && p.arxiv_id && paper.arxiv_id === p.arxiv_id) score += 10
        if (paper.openalex_id && p.openalex_id && paper.openalex_id === p.openalex_id) score += 10
        // Venue match
        if (p.venue === paper.venue) score += 3
        // Author overlap
        if (p.authors && paper.authors) {
          const setA = new Set(p.authors.toLowerCase().split(', '))
          const setB = new Set(paper.authors.toLowerCase().split(', '))
          for (const x of setA) if (setB.has(x)) score += 2
        }
        // Title word overlap
        const wordsA = new Set(p.title.toLowerCase().split(/\s+/).filter(w => w.length > 3))
        const wordsB = new Set(paper.title.toLowerCase().split(/\s+/).filter(w => w.length > 3))
        for (const w of wordsA) if (wordsB.has(w)) score += 1
        // Kind match
        if (p.kind === paper.kind) score += 1
        return { paper: p, score }
      })
      .filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(r => r.paper)
  }, [paper, relatedPapers])

  const newSinceDate = newSince

  return (
    <div className="fixed inset-0 z-[50] flex" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div className="fixed inset-0 bg-scrim/50 lg:hidden" onClick={onClose} aria-hidden="true" />
      <aside className={`w-full max-w-2xl lg:max-w-3xl flex flex-col h-full bg-surface dark:bg-surface-dark ${'animate-in slide-in-from-right duration-200'}`}>
        <div className="flex items-center justify-between p-4 border-b border-line dark:border-line-dark sticky top-0 bg-surface/95 dark:bg-surface-dark/95 backdrop-blur z-10">
          <h2 id="sheet-title" className="text-lg font-semibold">Paper details</h2>
          <button ref={focusRef} onClick={onClose} aria-label="Close" className="p-1 rounded-lg hover:bg-line/50 dark:hover:bg-line-dark/50">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-5">
          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline dark:text-accent-dark">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
              View on publisher site
            </a>
          )}

          <h3 className="text-xl font-bold leading-snug">{paper.title}</h3>

          <div className="flex flex-wrap items-center gap-3 text-sm muted">
            <time dateTime={paper.date}>{paper.date}</time>
            {paper.first && <span title="First appeared (preprint)">· arXiv: {paper.first}</span>}
            {paper.kind === 'preprint' && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">Preprint</span>}
            {paper.kind === 'other' && <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300">Repository</span>}
            {paper.kind === 'published' && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">Published</span>}
            {paper.seen >= newSinceDate && <span className="rounded bg-ok-soft px-1.5 py-0.5 text-ok dark:bg-ok-softdark dark:text-ok-dark">New</span>}
          </div>

          <div className="text-sm">
            <span className="font-medium">Authors:</span> <span className="muted">{paper.authors || 'Anonymous (under review)'}</span>
          </div>

          <div className="text-sm">
            <span className="font-medium">Venue:</span> <span className="ml-1 font-medium text-accent dark:text-accent-dark">{paper.venue}</span>
            {paper.also.length > 0 && (
              <div className="mt-1 text-xs muted">
                Also:{' '}{paper.also.map(([v, u], k) => <span key={u}>{k > 0 && ' · '}<a href={u} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline dark:hover:text-accent-dark">{v}</a></span>)}
              </div>
            )}
          </div>

          {(paper.doi || paper.arxiv_id || paper.openalex_id || paper.s2_id || paper.dblp_key) && (
            <div className="flex flex-wrap gap-2 text-xs muted">
              {paper.doi && <span className="chip !px-2 !py-0.5 !text-[10px]">DOI: {paper.doi}</span>}
              {paper.arxiv_id && <span className="chip !px-2 !py-0.5 !text-[10px]">arXiv: {paper.arxiv_id}</span>}
              {paper.openalex_id && <span className="chip !px-2 !py-0.5 !text-[10px]">OpenAlex: {paper.openalex_id}</span>}
              {paper.s2_id && <span className="chip !px-2 !py-0.5 !text-[10px]">S2: {paper.s2_id.slice(0, 12)}…</span>}
              {paper.dblp_key && <span className="chip !px-2 !py-0.5 !text-[10px]">DBLP: {paper.dblp_key}</span>}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {paper.links.map(([src, u]) => (
              <a key={src} href={u} target="_blank" rel="noreferrer" className="chip">{src}</a>
            ))}
          </div>

          {repo && (
            <div className="flex items-center gap-3">
              <a href={paper.code} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-ink px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 dark:bg-ink-dark dark:text-canvas-dark">
                <GitHub className="h-4 w-4" />
                <span>{repo}</span>
              </a>
              <img alt="" loading="lazy" className="h-5" src={`https://img.shields.io/github/stars/${repo}?style=social&label=`} />
            </div>
          )}

          {related.length > 0 && (
            <div className="pt-4 border-t border-line dark:border-line-dark space-y-3">
              <h4 className="font-medium">Related papers</h4>
              <div className="space-y-2">
                {related.map((p, i) => (
                  <button
                    key={p.title + i}
                    onClick={() => { /* handled by parent via onOpen */ }}
                    className="w-full text-left p-3 rounded-lg border border-line bg-surface hover:border-accent/50 hover:bg-accent-soft/50 dark:border-line-dark dark:hover:bg-accent-softdark/50 text-left transition"
                    onClick={() => window.dispatchEvent(new CustomEvent('open-related-paper', { detail: p }))}
                  >
                    <p className="font-medium text-sm hover:text-accent dark:hover:text-accent-dark">{p.title}</p>
                    <p className="text-xs muted mt-1">{p.venue} · {p.date}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-line dark:border-line-dark space-y-3">
            <h4 className="font-medium">Cite this paper</h4>
            <div className="rounded bg-surface-muted dark:bg-surface-muteddark p-3 font-mono text-xs overflow-x-auto">
              <pre>{`@article{${paper.title.slice(0, 30).replace(/[^a-zA-Z0-9]/g, '')}${paper.date.slice(0, 4)},
  title = {${paper.title.replace(/[{}]/g, '')}},
  author = {${paper.authors.replace(/ and /g, ' and ')}},
  journal = {${paper.venue}},
  year = {${paper.date.slice(0, 4)}},
  ${paper.links[0]?.[1] ? `url = {${paper.links[0][1]}},` : ''}
  ${paper.code ? `note = {Code: ${paper.code}},` : ''}
}`}</pre>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={onCite} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-line/50 dark:border-line-dark dark:hover:bg-line-dark/50">
                <Download className="h-4 w-4" /> Copy BibTeX
              </button>
              <button onClick={onCopyLink} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-line/50 dark:border-line-dark dark:hover:bg-line-dark/50">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                Copy link
              </button>
              <button onClick={onSave} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${isSaved ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' : 'border border-line hover:bg-line/50 dark:border-line-dark dark:hover:bg-line-dark/50'}`}>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={isSaved ? '0' : '2'} strokeLinecap="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
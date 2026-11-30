import { Paper, repoName } from '@/lib/data'
import Clamp from './Clamp'
import { GitHub } from './icons'

export type SortKey = 'date' | 'title' | 'venue'
export type SortState = { key: SortKey; dir: 'asc' | 'desc' }

export default function PaperTable({ rows, sort, onSort, newSince, onOpen }: {
  rows: Paper[]; sort: SortState; onSort: (k: SortKey) => void; newSince: string; onOpen?: (p: Paper) => void
}) {
  const head = (k: SortKey | null, label: string, cls = '') => {
    const isSorted = k && sort.key === k
    const sortDir = isSorted ? sort.dir : undefined
    return (
      <th scope="col" className={`px-3 pt-3 pb-1.5 text-left text-xs font-semibold uppercase tracking-wide muted ${cls}`}>
        {k ? (
          <button onClick={() => onSort(k)} aria-sort={sortDir === 'asc' ? 'ascending' : sortDir === 'desc' ? 'descending' : 'none'}
            className="inline-flex items-center gap-1 hover:text-accent dark:hover:text-accent-dark">
            {label}
            <span aria-hidden="true" className={isSorted ? 'text-accent dark:text-accent-dark' : 'opacity-30'}>
              {sortDir === 'asc' ? '▲' : '▼'}
            </span>
          </button>
        ) : label}
      </th>
    )
  }
  return (
    <div className="card max-h-[75vh] overflow-auto" role="region" aria-label="Papers table" tabIndex={0}>
      <table className="w-full min-w-[860px] table-fixed border-collapse text-sm">
        <caption className="sr-only">Papers in current topic, sorted by {sort.key} {sort.dir === 'asc' ? 'ascending' : 'descending'}</caption>
        <colgroup><col className="w-[150px]" /><col /><col className="w-[180px]" /><col className="w-[190px]" /><col className="w-[120px]" /><col className="w-[150px]" /></colgroup>
        <thead className="sticky top-0 z-10 bg-surface dark:bg-surface-dark">
          <tr>{head('date', 'Date')}{head('title', 'Title')}{head(null, 'Authors')}{head('venue', 'Venue')}{head(null, 'Source')}{head(null, 'Code')}</tr>
        </thead>
        <tbody>
          {rows.map((p, i) => {
            const repo = repoName(p.code)
            const url = p.links[0]?.[1]
            return (
              <tr key={p.title + i} className="border-b border-line/70 align-top last:border-0 hover:bg-accent-soft/40 dark:border-line-dark/70 dark:hover:bg-accent-softdark/40">
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums muted">
                  <time dateTime={p.date}>{p.date}</time>{p.first && <span className="block text-[11px]" title="First appeared (preprint)">arXiv: {p.first}</span>}{p.seen >= newSince && <span className="mt-1 block w-fit rounded bg-ok-soft px-1 text-[10px] font-semibold text-ok dark:bg-ok-softdark dark:text-ok-dark">NEW</span>}
                </td>
                <th scope="row" className="px-3 py-2.5 text-left">
                  <Clamp text={p.title} lines={3} className="font-medium leading-snug">
                    {onOpen ? (
                      <>
                        <button
                          onClick={() => onOpen(p)}
                          className="hover:text-accent hover:underline dark:hover:text-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                          aria-label={`Open details for ${p.title}`}
                        >
                          {p.title}
                        </button>
                        {url && (
                          <a href={url} target="_blank" rel="noreferrer" className="ml-1 text-muted hover:text-accent dark:hover:text-accent-dark" aria-label="Open in new tab" title="Open in new tab">
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
                          </a>
                        )}
                      </>
                    ) : (
                      url ? <a href={url} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline dark:hover:text-accent-dark">{p.title}</a> : p.title
                    )}
                  </Clamp>
                </th>
                <td className="px-3 py-2.5 muted"><Clamp text={p.authors} lines={2} className="text-[13px] leading-snug" /></td>
                <td className="px-3 py-2.5">
                  <Clamp text={p.venue} lines={4} className="text-xs font-medium leading-snug text-accent dark:text-accent-dark" />
                  {p.also.length > 0 && (
                    <div className="mt-1 text-[11px] leading-snug muted" title="Other versions of this paper">
                      also{' '}{p.also.map(([v, u], k) => <span key={u}>{k > 0 && ' · '}<a href={u} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline dark:hover:text-accent-dark">{v}</a></span>)}
                    </div>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {p.links.map(([s, u]) => <a key={s} href={u} target="_blank" rel="noreferrer" className="chip !px-1.5 !text-[11px]">{s}</a>)}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  {repo && (
                    <a href={p.code} target="_blank" rel="noreferrer" title={repo} className="inline-flex max-w-full flex-col gap-1">
                      <span className="inline-flex items-center gap-1 text-xs font-medium hover:text-accent dark:hover:text-accent-dark">
                        <GitHub className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{repo.split('/')[1]}</span>
                      </span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img alt="" loading="lazy" className="h-4 self-start" src={`https://img.shields.io/github/stars/${repo}?style=flat&label=%E2%98%85&color=4F46E5`} />
                    </a>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
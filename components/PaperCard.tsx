import { Paper, repoName } from '@/lib/data'
import Clamp from './Clamp'
import { GitHub } from './icons'

function highlight(text: string, q: string) {
  if (!q) return text
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0) return text
  return <>{text.slice(0, i)}<mark className="rounded bg-mark px-0.5 text-inherit dark:bg-mark">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>
}

export default function PaperCard({ p, q, isNew, onOpen }: { p: Paper; q: string; isNew: boolean; onOpen?: (p: Paper) => void }) {
  const url = p.links[0]?.[1]
  const repo = repoName(p.code)
  return (
    <article className="card min-w-0 overflow-hidden p-4 transition hover:border-accent/40 sm:p-5">
      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
        <time dateTime={p.date} className="font-medium tabular-nums muted">{p.date}</time>
        {p.first && <span className="tabular-nums muted" title="First appeared (preprint)">· arXiv: {p.first}</span>}
        {p.venue && <Clamp as="span" text={p.venue} lines={3} className="max-w-full rounded-md bg-accent-soft px-2 py-0.5 font-medium text-accent dark:bg-accent-softdark dark:text-accent-dark" />}
        {isNew && <span className="rounded-md bg-ok-soft px-2 py-0.5 font-semibold text-ok dark:bg-ok-softdark dark:text-ok-dark">New</span>}
      </div>
      <h3 className="text-[15px] font-semibold leading-snug sm:text-base">
        {onOpen ? (
          <>
            <button
              onClick={() => onOpen(p)}
              className="hover:text-accent hover:underline dark:hover:text-accent-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              aria-label={`Open details for ${p.title}`}
            >
              {highlight(p.title, q)}
            </button>
            {url && (
              <a href={url} target="_blank" rel="noreferrer" className="ml-1 text-muted hover:text-accent dark:hover:text-accent-dark" aria-label="Open in new tab" title="Open in new tab">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
              </a>
            )}
          </>
        ) : (
          url ? <a href={url} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline dark:hover:text-accent-dark">{highlight(p.title, q)}</a> : highlight(p.title, q)
        )}
      </h3>
      {p.authors && <Clamp text={p.authors} lines={2} className="mt-1 text-sm muted">{highlight(p.authors, q)}</Clamp>}
      {p.also.length > 0 && (
        <p className="mt-1 text-xs muted">
          Also{' '}{p.also.map(([v, u], k) => <span key={u}>{k > 0 && ' · '}<a href={u} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline dark:hover:text-accent-dark">{v}</a></span>)}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {p.links.map(([src, u]) => (
          <a key={src} href={u} target="_blank" rel="noreferrer" className="chip">{src}</a>
        ))}
        {repo && (
          <span className="ml-auto inline-flex min-w-0 max-w-full items-center gap-2">
            <a href={p.code} target="_blank" rel="noreferrer"
               className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 dark:bg-ink-dark dark:text-canvas-dark">
              <GitHub className="h-3.5 w-3.5" />
              <span className="max-w-[9rem] truncate sm:max-w-[14rem]">{repo}</span>
            </a>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" loading="lazy" className="h-5" src={`https://img.shields.io/github/stars/${repo}?style=social&label=`} />
          </span>
        )}
      </div>
    </article>
  )
}
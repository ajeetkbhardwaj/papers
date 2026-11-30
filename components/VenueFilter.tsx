'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FAMILY, venueLabel } from '@/lib/data'

/** Multi-select with search and per-venue counts (counts respect the other active filters).
 *  Conferences seen in several years are offered first as "<name> · all years" (value "@<name>"). */
export default function VenueFilter({ counts, families, selected, onChange }: {
  counts: [string, number][]; families: [string, number, number][]; selected: string[]; onChange: (v: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const popoverId = `venue-popover-${Math.random().toString(36).slice(2)}`
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); (ref.current?.querySelector('button') as HTMLButtonElement)?.focus() } }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [])
  const list = useMemo(() => {
    const ql = q.toLowerCase()
    return counts.filter(([v]) => !ql || v.toLowerCase().includes(ql)).slice(0, 200)
  }, [counts, q])
  const fams = useMemo(() => {
    const ql = q.toLowerCase()
    return families.filter(([v]) => !ql || v.toLowerCase().includes(ql)).slice(0, ql ? 50 : 12)
  }, [families, q])
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v])
  const label = selected.length === 0 ? 'All venues' : selected.length === 1 ? venueLabel(selected[0]) : `${selected.length} venues`

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={popoverId} aria-haspopup="listbox"
        className={`input flex w-full items-center justify-between gap-1 !h-8 !px-2 text-xs font-normal ${selected.length ? '!border-accent text-accent dark:text-accent-dark' : 'muted'}`}>
        <span className="truncate">{label}</span><span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div id={popoverId} role="listbox" aria-label="Venue filters" className="card absolute left-0 z-30 mt-1 w-72 p-2 text-left">
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Find a venue…" aria-label="Filter venues" className="input mb-2 h-8 w-full text-xs" />
          <div className="max-h-72 overflow-y-auto">
            {fams.length > 0 && <p className="px-2 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-wide muted">All years</p>}
            {fams.map(([v, n, k]) => (
              <label key={FAMILY + v} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-canvas dark:hover:bg-canvas-dark">
                <input type="checkbox" checked={selected.includes(FAMILY + v)} onChange={() => toggle(FAMILY + v)} className="accent-[#4F46E5]" />
                <span className="flex-1 truncate font-medium" title={`${v}: every year and submission (${k} venues)`}>{v} <span className="font-normal muted">· all years</span></span>
                <span className="tabular-nums muted">{n.toLocaleString()}</span>
              </label>
            ))}
            {fams.length > 0 && <p className="border-t border-line px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide muted dark:border-line-dark">Single venues</p>}
            {list.map(([v, n]) => (
              <label key={v} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-canvas dark:hover:bg-canvas-dark">
                <input type="checkbox" checked={selected.includes(v)} onChange={() => toggle(v)} className="accent-[#4F46E5]" />
                <span className="flex-1 truncate" title={v}>{v}</span>
                <span className="tabular-nums muted">{n.toLocaleString()}</span>
              </label>
            ))}
            {!list.length && <p className="px-2 py-3 text-xs muted">No venue matches.</p>}
          </div>
          {selected.length > 0 && <button onClick={() => onChange([])} className="mt-2 w-full text-xs text-accent hover:underline dark:text-accent-dark">Clear venues</button>}
        </div>
      )}
    </div>
  )
}

'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Search } from './icons'
import type { Topic } from '@/lib/data'
import type { Filters } from '@/app/page'

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  topics: Topic[]
  currentTopic: string
  setTopic: (key: string) => void
  raw: Filters
  setRaw: (patch: Partial<Filters>) => void
  filteredCount: number
  onDownload: () => void
  view: 'table' | 'cards'
  setView: (v: 'table' | 'cards') => void
  sort: { key: 'date' | 'title' | 'venue'; dir: 'asc' | 'desc' }
  setSort: (s: { key: 'date' | 'title' | 'venue'; dir: 'asc' | 'desc' }) => void
}

const SECTIONS = [
  { title: 'Search', key: 'search' },
  { title: 'Topics', key: 'topics' },
  { title: 'Actions', key: 'actions' },
] as const

type SectionKey = 'search' | 'topics' | 'actions'

interface CommandItem {
  label: string
  shortcut?: string
  action?: () => void
  onSelect?: () => void
  section?: string
  disabled?: boolean
}

export default function CommandPalette({
  isOpen,
  onClose,
  topics,
  currentTopic,
  setTopic,
  raw,
  setRaw,
  filteredCount,
  onDownload,
  view,
  setView,
  sort,
  setSort,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [section, setSection] = useState<SectionKey>('search')
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const items = useMemo(() => {
    const q = query.toLowerCase().trim()
    if (section === 'search') {
      return [
        { label: `Search "${q}"`, shortcut: '↵', action: () => { setRaw({ q }); onClose() }, section: 'search', disabled: !q },
        { label: `Search "${q}" in new tab`, shortcut: '⌘↵', action: () => { setRaw({ q }); window.open(`?q=${encodeURIComponent(q)}`, '_blank'); onClose() }, section: 'search', disabled: !q },
        { label: 'Clear search', shortcut: '', action: () => { setRaw({ q: '' }); onClose() }, section: 'search', disabled: !raw.q },
      ].filter(i => !q || i.label.includes(q))
    }
    if (section === 'topics') {
      return topics
        .filter(t => t.title.toLowerCase().includes(q))
        .map(t => ({
          label: t.title,
          shortcut: currentTopic === t.key ? '✓' : '',
          action: () => { setTopic(t.key); setRaw({ q: '', title: '', author: '', venues: [], y1: '', y2: '', source: '', code: false, kind: '' }); onClose() },
          section: 'topics',
          disabled: false,
        }))
    }
    const actions: CommandItem[] = [
      { label: 'Toggle table / cards', shortcut: 't / c', onSelect: () => { setView(view === 'table' ? 'cards' : 'table'); onClose() } },
      { label: `Sort by ${sort.key} ${sort.dir === 'asc' ? '↑' : '↓'}`, shortcut: '', onSelect: () => { /* cycle sort */ }, disabled: true },
      { label: 'Export CSV', shortcut: '⌘E', onSelect: () => { onDownload(); onClose() }, disabled: filteredCount === 0 },
      { label: 'Clear all filters', shortcut: '⌘⌫', onSelect: () => { setRaw({ q: '', title: '', author: '', venues: [], y1: '', y2: '', source: '', code: false, kind: '' }); onClose() } },
      { label: 'Open shortcuts help', shortcut: '?', onSelect: () => { /* TODO */ onClose() } },
    ]
    return actions.filter(a => a.label.toLowerCase().includes(q))
  }, [section, query, topics, currentTopic, raw.q, filteredCount, view, sort])

  const filteredItems = items.filter((_, i) => !items[i].disabled)
  const activeItem = filteredItems[activeIndex] as CommandItem | undefined

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
      setQuery('')
      setActiveIndex(0)
      setSection('search')
    }
  }, [isOpen])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!isOpen) return
      if (e.key === 'Escape') { onClose(); return }
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, filteredItems.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, 0)) }
      if (e.key === 'Enter' && activeItem && !activeItem.disabled) { activeItem.action?.(); activeItem.onSelect?.() }
      if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); setSection(s => s === 'search' ? 'actions' : s === 'topics' ? 'search' : 'topics'); setActiveIndex(0) }
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); setSection(s => s === 'actions' ? 'search' : s === 'search' ? 'topics' : 'actions'); setActiveIndex(0) }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen, filteredItems, activeItem, onClose])

  if (!isOpen) return null

  const onItemKey = (e: React.KeyboardEvent, item: CommandItem) => {
    if (e.key === 'Enter' && !item.disabled) { item.action?.(); item.onSelect?.() }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-16" role="dialog" aria-modal="true" aria-labelledby="palette-title">
      <div className="fixed inset-0 bg-scrim/50" onClick={onClose} aria-hidden="true" />
      <div className="card w-full max-w-xl mx-4 shadow-pop animate-in fade-in-0 zoom-in-95 duration-180">
        <div className="p-3 border-b border-line dark:border-line-dark">
          <label htmlFor="palette-input" className="sr-only">Command palette</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 muted" aria-hidden="true"><Search className="h-5 w-5" /></span>
            <input
              ref={inputRef}
              id="palette-input"
              value={query}
              onChange={e => { setQuery(e.target.value); setActiveIndex(0) }}
              placeholder="Type a command or search…"
              className="input w-full pl-10 text-base"
              autoComplete="off"
              spellCheck={false}
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] px-1.5 rounded bg-line dark:bg-line-dark muted">⌘K</kbd>
          </div>
        </div>
        <div className="max-h-96 overflow-auto">
          {SECTIONS.map(sec => {
            const secItems = items.filter(i => i.section === sec.key)
            if (!secItems.length) return null
            return (
              <div key={sec.title} className="border-t border-line dark:border-line-dark">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide muted">{sec.title}</p>
                <ul ref={listRef} role="listbox" aria-label={sec.title}>
                  {secItems.map((item, idx) => {
                    const isActive = filteredItems[idx] === activeItem
                    return (
                      <li key={item.label}>
                        <button
                          role="option"
                          aria-selected={isActive}
                          aria-disabled={item.disabled}
                          onClick={() => { if (!item.disabled) { (item as CommandItem).action?.(); (item as CommandItem).onSelect?.() } }}
                          onKeyDown={e => onItemKey(e, item as CommandItem)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm ${isActive ? 'bg-accent-soft text-accent dark:bg-accent-softdark dark:text-accent-dark' : 'hover:bg-line/50 dark:hover:bg-line-dark/50'} ${item.disabled ? 'opacity-40' : ''}`}
                        >
                          <span>{item.label}</span>
                          {item.shortcut && <kbd className="text-[10px] px-1.5 rounded bg-line dark:bg-line-dark muted">{item.shortcut}</kbd>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
          {filteredItems.length === 0 && (
            <div className="p-6 text-center muted">No matches</div>
          )}
        </div>
        <div className="p-3 border-t border-line dark:border-line-dark text-[11px] muted flex flex-wrap gap-4">
          <kbd className="px-1.5 rounded bg-line dark:bg-line-dark">⌘K</kbd><span>Open palette</span>
          <kbd className="px-1.5 rounded bg-line dark:bg-line-dark">/</kbd><span>Focus search</span>
          <kbd className="px-1.5 rounded bg-line dark:bg-line-dark">?</kbd><span>Shortcuts</span>
        </div>
      </div>
    </div>
  )
}
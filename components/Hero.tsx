'use client'
import { useMemo } from 'react'
import { Search } from './icons'
import type { Filters } from '@/app/page'

const LENSES: [string, string, string][] = [
  ['all', 'All', 'All sources'],
  ['arxiv', 'arXiv', 'Preprints from arXiv'],
  ['openreview', 'OpenReview', 'Peer-reviewed venues on OpenReview'],
  ['top-venues', 'Top venues', 'Major conferences & journals'],
  ['has-code', 'Has code', 'Papers with GitHub repositories'],
  ['new', 'New', 'Added in the last 30 days'],
]

const EXAMPLE_QUERIES: Record<string, string[]> = {
  llm_serving: ['KV cache offloading', 'speculative decoding', 'disaggregated prefill', 'continuous batching', 'PagedAttention'],
  rag: ['GraphRAG', 'agentic RAG', 'multimodal retrieval', 'RAG evaluation', 'long context RAG'],
  agent_cdn: ['KV cache delivery', 'edge inference', 'semantic caching', 'agent web', 'CDN for LLMs'],
  backdoor_attack: ['federated backdoor', 'LLM backdoor', 'trigger optimization', 'defense distillation', 'clean-label attack'],
  unlearning: ['exact unlearning', 'approximate unlearning', 'LLM unlearning', 'influence functions', 'membership inference'],
  federated: ['heterogeneous FL', 'privacy-preserving FL', 'personalized FL', 'FL security', 'cross-silo FL'],
}

export default function Hero({
  topic,
  raw,
  set,
  f,
  topics,
}: {
  topic: string
  raw: Filters
  set: (patch: Partial<Filters>) => void
  f: Filters
  topics: { key: string; title: string }[]
}) {
  const currentTopic = useMemo(() => topics.find(t => t.key === topic), [topic, topics])
  const examples = currentTopic ? EXAMPLE_QUERIES[currentTopic.key] || [] : []
  const activeLens = useMemo(() => {
    if (f.source === 'arXiv') return 'arxiv'
    if (f.source === 'OpenReview') return 'openreview'
    if (f.venues.some(v => v.startsWith('@'))) return 'top-venues'
    if (f.code) return 'has-code'
    if (f.y1 && new Date(f.y1).getFullYear() >= new Date().getFullYear() - 1) return 'new'
    return 'all'
  }, [f])

  const applyLens = (lens: string) => {
    const base = { source: '', venues: [], code: false, kind: '', y1: '', y2: '' } as Partial<Filters>
    switch (lens) {
      case 'arxiv': set({ ...base, source: 'arXiv' }); break
      case 'openreview': set({ ...base, source: 'OpenReview' }); break
      case 'top-venues': set({ ...base, venues: ['@NeurIPS', '@ICML', '@ICLR', '@CVPR', '@ICCV', '@ECCV', '@ACL', '@EMNLP', '@NAACL'] }); break
      case 'has-code': set({ ...base, code: true }); break
      case 'new': {
        const d = new Date(); d.setDate(d.getDate() - 30)
        set({ ...base, y1: d.toISOString().slice(0, 10) })
        break
      }
      default: set(base)
    }
  }

  return (
    <section className="mb-8" aria-labelledby="hero-heading">
      <div className="max-w-3xl mx-auto text-center">
        <h1 id="hero-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
          Find the paper that matters
        </h1>
        <p className="mt-3 text-lg muted max-w-2xl mx-auto">
          Search {currentTopic ? currentTopic.title.toLowerCase() : 'across all topics'} — filter by venue, code, recency, and more.
        </p>

        <label className="mt-6 block" htmlFor="hero-search">
          <span className="sr-only">Search papers</span>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 muted" aria-hidden="true"><Search className="h-5 w-5" /></span>
            <input
              id="hero-search"
              value={raw.q}
              onChange={e => set({ q: e.target.value })}
              placeholder={currentTopic ? `Search ${currentTopic.title}…` : 'Search everything: title, author, venue…'}
              className="input w-full pl-12 text-base h-12"
              autoComplete="off"
              spellCheck={false}
            />
            {raw.q && (
              <button
                onClick={() => set({ q: '' })}
                className="absolute right-3 top-1/2 -translate-y-1/2 muted hover:text-ink dark:hover:text-ink-dark"
                aria-label="Clear search"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            )}
          </div>
        </label>

        <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Search suggestions">
          {examples.slice(0, 4).map(q => (
            <button
              key={q}
              onClick={() => set({ q })}
              className="chip text-sm"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2" role="group" aria-label="Focus lenses">
          {LENSES.map(([key, label, title]) => (
            <button
              key={key}
              onClick={() => applyLens(key)}
              aria-pressed={activeLens === key}
              title={title}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                activeLens === key
                  ? 'bg-accent-soft text-accent dark:bg-accent-softdark dark:text-accent-dark'
                  : 'muted hover:bg-line/50 dark:hover:bg-line-dark/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
'use client'
import { useEffect, useState } from 'react'
import type { Paper } from '@/app/page'

const LAST_VISIT_KEY = 'papers-last-visit-v1'

export default function NewSinceLastVisit({ papers, topic }: { papers: Paper[]; topic: string }) {
  const [newCount, setNewCount] = useState(0)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try {
      const lastVisit = localStorage.getItem(LAST_VISIT_KEY)
      const now = new Date().toISOString()
      localStorage.setItem(LAST_VISIT_KEY, now)

      if (lastVisit && !dismissed) {
        const count = papers.filter(p => p.seen >= lastVisit).length
        if (count > 0) setNewCount(count)
      }
    } catch {}
  }, [papers, topic, dismissed])

  if (newCount === 0 || dismissed) return null

  return (
    <div className="mb-4 rounded-lg bg-accent-soft px-4 py-3 dark:bg-accent-softdark" role="status" aria-live="polite">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 text-accent dark:text-accent-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
          <span className="font-medium text-sm">
            {newCount} new paper{newCount === 1 ? '' : 's'} in this topic since your last visit
          </span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 rounded hover:bg-accent/50 dark:hover:bg-accent/50"
          aria-label="Dismiss"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </button>
      </div>
    </div>
  )
}
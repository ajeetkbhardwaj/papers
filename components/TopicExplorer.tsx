'use client'
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

// Lazy-load the heavy client explorer
const PaperExplorer = dynamic(() => import('./PaperExplorer').then(m => m.default), {
  ssr: false,
  loading: () => <div className="card h-96 animate-pulse" />,
})

export default function TopicExplorer({ initialTopic, topicTitle, topicAbout }: { initialTopic: string; topicTitle: string; topicAbout: string }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  return (
    <div className="min-h-screen">
      {mounted ? (
        <PaperExplorer initialTopic={initialTopic} topicTitle={topicTitle} topicAbout={topicAbout} />
      ) : (
        <div className="card h-96 animate-pulse" />
      )}
    </div>
  )
}
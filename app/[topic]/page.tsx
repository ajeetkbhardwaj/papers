import { Metadata } from 'next'
import { loadTopics } from '@/lib/data'
import TopicExplorer from '@/components/TopicExplorer'
import { notFound } from 'next/navigation'

interface Props {
  params: Promise<{ topic: string }>
}

export async function generateStaticParams() {
  const topics = await loadTopics()
  return topics.map(t => ({ topic: t.key }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params
  const topics = await loadTopics()
  const t = topics.find(x => x.key === topic)
  if (!t) return { title: 'Topic not found' }
  return {
    title: `${t.title} · Research Papers`,
    description: t.about,
    openGraph: {
      title: `${t.title} · Research Papers`,
      description: t.about,
      type: 'website',
    },
  }
}

export default async function TopicPage({ params }: Props) {
  const { topic } = await params
  const topics = await loadTopics()
  const current = topics.find(t => t.key === topic)
  if (!current) notFound()

  return <TopicExplorer initialTopic={topic} topicTitle={current.title} topicAbout={current.about} />
}
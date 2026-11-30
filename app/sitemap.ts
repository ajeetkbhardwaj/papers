import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://ajeetkbhardwaj.github.io/papers'
  const topics = ['llm_serving', 'rag', 'agent_cdn', 'backdoor_attack', 'unlearning', 'federated']
  const now = new Date()

  return [
    { url: base, lastModified: now, changeFrequency: 'daily', priority: 1 },
    ...topics.map(t => ({
      url: `${base}/?topic=${t}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    })),
    { url: `${base}/feed.xml`, lastModified: now, changeFrequency: 'daily', priority: 0.5 },
    ...topics.map(t => ({
      url: `${base}/feed-${t}.xml`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.5,
    })),
  ]
}
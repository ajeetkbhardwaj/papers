import type { Paper } from '@/lib/data'
import type { Filters } from '@/app/page'

function escapeBibtex(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/{/g, '\\{')
    .replace(/}/g, '\\}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/~/g, '\\~{}')
    .replace(/\^/g, '\\^{}')
}

function formatAuthorsBibtex(authors: string): string {
  if (!authors) return 'Anonymous'
  return authors.split(', ').join(' and ')
}

function generateCiteKey(paper: Paper): string {
  if (paper.doi) return `doi:${paper.doi.replace(/[^a-zA-Z0-9]/g, '')}`
  if (paper.arxiv_id) return `arxiv:${paper.arxiv_id.replace(/[^a-zA-Z0-9]/g, '')}`
  if (paper.openalex_id) return `openalex:${paper.openalex_id}`
  const firstAuthor = paper.authors.split(',')[0]?.trim().replace(/[^a-zA-Z]/g, '') || 'unknown'
  const year = paper.date.slice(0, 4)
  const titleWord = paper.title.split(' ')[0]?.replace(/[^a-zA-Z]/g, '') || 'paper'
  return `${firstAuthor.toLowerCase()}${year}${titleWord.toLowerCase()}`.slice(0, 50)
}

export function toBibtex(papers: Paper[]): string {
  const entries = papers.map(p => {
    const key = generateCiteKey(p)
    const authors = formatAuthorsBibtex(p.authors)
    const title = escapeBibtex(p.title)
    const venue = escapeBibtex(p.venue)
    const year = p.date.slice(0, 4)
    const url = p.links[0]?.[1] || ''
    const code = p.code || ''

    let entry = `@article{${key},\n`
    entry += `  title = {${title}},\n`
    entry += `  author = {${authors}},\n`
    entry += `  journal = {${venue}},\n`
    entry += `  year = {${year}}`
    if (p.doi) entry += `,\n  doi = {${p.doi}}`
    if (p.arxiv_id) entry += `,\n  arxiv = {${p.arxiv_id}}`
    if (p.openalex_id) entry += `,\n  openalex = {${p.openalex_id}}`
    if (url) entry += `,\n  url = {${url}}`
    if (code) entry += `,\n  note = {Code: ${code}}`
    entry += `\n}`
    return entry
  })
  return entries.join('\n\n')
}

export function toRIS(papers: Paper[]): string {
  const entries = papers.map(p => {
    const authors = p.authors.split(', ').filter(Boolean)
    let entry = 'TY  - JOUR\n'
    entry += `TI  - ${p.title}\n`
    authors.forEach(a => { entry += `AU  - ${a}\n` })
    entry += `JO  - ${p.venue}\n`
    entry += `PY  - ${p.date.slice(0, 4)}\n`
    if (p.doi) entry += `DO  - ${p.doi}\n`
    if (p.arxiv_id) entry += `N1  - arXiv: ${p.arxiv_id}\n`
    if (p.openalex_id) entry += `N1  - OpenAlex: ${p.openalex_id}\n`
    if (p.links[0]?.[1]) entry += `UR  - ${p.links[0][1]}\n`
    if (p.code) entry += `N1  - Code: ${p.code}\n`
    entry += 'ER  -'
    return entry
  })
  return entries.join('\n\n')
}

export function toMarkdown(papers: Paper[]): string {
  const lines = ['# Papers Export', '', `Exported ${new Date().toISOString().slice(0, 10)}`, `Total: ${papers.length}`, '']
  papers.forEach((p, i) => {
    const url = p.links[0]?.[1]
    lines.push(`## ${i + 1}. ${p.title}`)
    lines.push(`**Authors:** ${p.authors || 'Anonymous (under review)'}`)
    lines.push(`**Venue:** ${p.venue}`)
    lines.push(`**Date:** ${p.date}`)
    if (p.first) lines.push(`**First appeared:** arXiv: ${p.first}`)
    if (p.code) lines.push(`**Code:** [${p.code}](${p.code})`)
    if (url) lines.push(`**URL:** [${url}](${url})`)
    lines.push('')
  })
  return lines.join('\n')
}

export function downloadFile(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadBibtex(papers: Paper[], filename = 'papers.bib'): void {
  downloadFile(toBibtex(papers), filename, 'text/x-bibtex')
}

export function downloadRIS(papers: Paper[], filename = 'papers.ris'): void {
  downloadFile(toRIS(papers), filename, 'application/x-research-info-systems')
}

export function downloadMarkdown(papers: Paper[], filename = 'papers.md'): void {
  downloadFile(toMarkdown(papers), filename, 'text/markdown')
}

export function downloadCSV(papers: Paper[], filename = 'papers.csv'): void {
  const esc = (s: string) => `"${(s || '').replace(/"/g, '""')}"`
  const lines = ['title,authors,date,venue,url,code']
  for (const p of papers) lines.push([p.title, p.authors, p.date, p.venue, p.links[0]?.[1] || '', p.code].map(esc).join(','))
  downloadFile(lines.join('\n'), filename, 'text/csv')
}
import type { ReactNode } from 'react'

const inlinePattern = /(\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*([^*\n]+)\*|_([^_\n]+)_)/g

function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  let match: RegExpExecArray | null
  const pattern = new RegExp(inlinePattern.source, 'g')
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index))
    const key = `inline-${match.index}`
    if (match[2] && match[3]) nodes.push(<a key={key} href={match[3]} rel="noreferrer">{inline(match[2])}</a>)
    else if (match[4] || match[5]) nodes.push(<strong key={key}>{inline(match[4] ?? match[5])}</strong>)
    else if (match[6]) nodes.push(<del key={key}>{inline(match[6])}</del>)
    else nodes.push(<em key={key}>{inline(match[7] ?? match[8])}</em>)
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) nodes.push(text.slice(cursor))
  return nodes
}

export function renderMarkdown(markdown: string): ReactNode[] {
  const blocks = markdown.trim().split(/\n\s*\n/).filter(Boolean)
  return blocks.map((block, index) => {
    const key = `block-${index}`
    const heading = block.match(/^(#{1,3})\s+(.+)$/)
    if (heading) return heading[1].length === 1
      ? <h2 key={key}>{inline(heading[2])}</h2>
      : <h3 key={key}>{inline(heading[2])}</h3>

    const lines = block.split('\n')
    if (lines.every((line) => /^\s*>\s?/.test(line))) {
      return <blockquote key={key}>{lines.map((line, lineIndex) => <span key={lineIndex}>{inline(line.replace(/^\s*>\s?/, ''))}{lineIndex < lines.length - 1 && <br/>}</span>)}</blockquote>
    }
    if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      return <ul key={key}>{lines.map((line, lineIndex) => <li key={lineIndex}>{inline(line.replace(/^\s*[-*]\s+/, ''))}</li>)}</ul>
    }
    if (lines.every((line) => /^\s*\d+[.)]\s+/.test(line))) {
      return <ol key={key}>{lines.map((line, lineIndex) => <li key={lineIndex}>{inline(line.replace(/^\s*\d+[.)]\s+/, ''))}</li>)}</ol>
    }
    return <p key={key}>{lines.map((line, lineIndex) => <span key={lineIndex}>{inline(line)}{lineIndex < lines.length - 1 && <br/>}</span>)}</p>
  })
}

import type { ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from './ui'

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80)
}

function nodeText(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children)
  if (Array.isArray(children)) return children.map(nodeText).join('')
  if (children && typeof children === 'object' && 'props' in children) {
    return nodeText((children as { props?: { children?: ReactNode } }).props?.children)
  }
  return ''
}

function resolveImage(src?: string): string {
  if (!src) return ''
  if (/^(data:|https?:)/.test(src)) return src
  const clean = src.split(/[?#]/)[0]
  const name = clean.split(/[\\/]/).pop()
  if (!name) return src
  return `/api/figures/${name}`
}

export function Markdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('prose', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 id={slugify(nodeText(children))}>{children}</h1>,
          h2: ({ children }) => <h2 id={slugify(nodeText(children))}>{children}</h2>,
          h3: ({ children }) => <h3 id={slugify(nodeText(children))}>{children}</h3>,
          h4: ({ children }) => <h4 id={slugify(nodeText(children))}>{children}</h4>,
          img: ({ src, alt }) => <img src={resolveImage(typeof src === 'string' ? src : undefined)} alt={alt || ''} loading="lazy" />,
          a: ({ href, children }) => {
            const external = href && /^https?:/.test(href)
            return (
              <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
                {children}
              </a>
            )
          },
          table: ({ children }) => (
            <div style={{ overflowX: 'auto' }}>
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}

export interface Heading {
  level: number
  text: string
  id: string
}

export function extractHeadings(markdown: string, maxLevel = 3): Heading[] {
  const headings: Heading[] = []
  let inCode = false
  for (const line of markdown.split('\n')) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    const match = line.match(/^(#{1,6})\s+(.+)$/)
    if (!match) continue
    const level = match[1].length
    if (level > maxLevel) continue
    const text = match[2]
      .replace(/[*_`~]/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .trim()
    if (!text) continue
    headings.push({ level, text, id: slugify(text) })
  }
  return headings
}

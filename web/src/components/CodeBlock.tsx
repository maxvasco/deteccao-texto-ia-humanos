import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from './ui'

const KEYWORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
  'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global', 'if', 'import',
  'in', 'is', 'lambda', 'None', 'not', 'or', 'pass', 'raise', 'return', 'True', 'try',
  'while', 'with', 'yield',
])

const BUILTINS = new Set([
  'abs', 'all', 'any', 'dict', 'enumerate', 'float', 'int', 'len', 'list', 'max',
  'min', 'print', 'range', 'set', 'sorted', 'str', 'sum', 'super', 'tuple', 'zip',
])

const MODULES = new Set(['np', 'torch', 'nn', 'plt', 'math', 'copy'])

const TOKEN_RE =
  /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(@[A-Za-z_][\w.]*)|\b(\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)\b|\b([A-Za-z_]\w*)\b/g

function highlightLine(line: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let match: RegExpExecArray | null
  let key = 0
  TOKEN_RE.lastIndex = 0

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > last) nodes.push(line.slice(last, match.index))

    const [raw, comment, string, decorator, number, word] = match
    let className = ''

    if (comment) className = 'tok-com'
    else if (string) className = 'tok-str'
    else if (decorator) className = 'tok-dec'
    else if (number) className = 'tok-num'
    else if (word) {
      if (KEYWORDS.has(word)) className = 'tok-kw'
      else if (word === 'self' || word === 'cls') className = 'tok-self'
      else if (MODULES.has(word)) className = 'tok-mod'
      else if (BUILTINS.has(word)) className = 'tok-bi'
      else if (/^[A-Z]/.test(word)) className = 'tok-cls'
      else if (/^\s*\(/.test(line.slice(match.index + raw.length))) className = 'tok-fn'
    }

    if (className) {
      nodes.push(
        <span key={`tok-${key}`} className={className}>
          {raw}
        </span>,
      )
      key += 1
    } else {
      nodes.push(raw)
    }

    last = match.index + raw.length
  }

  if (last < line.length) nodes.push(line.slice(last))
  return nodes
}

export function CodeBlock({
  code,
  title,
  language = 'python',
  className,
  compact = false,
}: {
  code: string
  title?: string
  language?: string
  className?: string
  compact?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)
  const lines = useMemo(() => code.replace(/\s+$/, '').split('\n'), [code])
  const highlighted = useMemo(() => lines.map(highlightLine), [lines])

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      const area = document.createElement('textarea')
      area.value = code
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      try {
        document.execCommand('copy')
      } catch {
        /* clipboard indisponível */
      }
      document.body.removeChild(area)
    }
    setCopied(true)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className={cn('codeblock', compact && 'codeblock-compact', className)}>
      <div className="codeblock-head">
        <span className="codeblock-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {title ? <span className="codeblock-title">{title}</span> : <span className="codeblock-title">Python</span>}
        <span className="codeblock-lang">{language}</span>
        <button
          type="button"
          className="codeblock-copy"
          onClick={copy}
          aria-label={copied ? 'Código copiado' : 'Copiar código'}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="codeblock-code" tabIndex={0} aria-label={title ? `Código: ${title}` : 'Código Python'}>
        <code>
          {highlighted.map((line, index) => (
            <span className="code-line" key={`line-${index}`}>
              <span className="code-ln" aria-hidden="true">
                {index + 1}
              </span>
              <span className="code-src">{line.length ? line : ' '}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}

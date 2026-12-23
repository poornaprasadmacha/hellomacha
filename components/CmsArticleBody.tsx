import type { ReactNode } from 'react'
import Image from 'next/image'
import type { RichTextNode } from '../functions/_shared/cms'

function isSafeHref(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if ((value.startsWith('/') && !value.startsWith('//')) || value.startsWith('#')) return true

  try {
    const url = new URL(value)
    return ['http:', 'https:', 'mailto:'].includes(url.protocol)
  } catch {
    return false
  }
}

function isSafeImageSource(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (value.startsWith('/') && !value.startsWith('//')) return true

  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function renderText(node: RichTextNode, key: string): ReactNode {
  let content: ReactNode = node.text || ''

  for (const mark of node.marks || []) {
    if (mark.type === 'bold') content = <strong key={`${key}-bold`}>{content}</strong>
    if (mark.type === 'italic') content = <em key={`${key}-italic`}>{content}</em>
    if (mark.type === 'strike') content = <s key={`${key}-strike`}>{content}</s>
    if (mark.type === 'underline') content = <u key={`${key}-underline`}>{content}</u>
    if (mark.type === 'code') content = <code key={`${key}-code`}>{content}</code>
    if (mark.type === 'link' && isSafeHref(mark.attrs?.href)) {
      let href = mark.attrs.href
      if (href === '/file-itr-self-own' || href === 'https://hellomacha.com/file-itr-self-own') {
        href = '/how-to-file-itr-online-india'
      } else if (href === '/PM-Shram-Yogi-Maandhan-Yojana' || href === 'https://hellomacha.com/PM-Shram-Yogi-Maandhan-Yojana') {
        href = '/pm-shram-yogi-maandhan-yojana'
      }
      const external = /^https?:\/\//.test(href)
      content = (
        <a
          key={`${key}-link`}
          href={href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
        >
          {content}
        </a>
      )
    }
  }

  return <span key={key}>{content}</span>
}

function extractNodeText(node: RichTextNode): string {
  if (node.type === 'text') return node.text || ''
  return (node.content || []).map(extractNodeText).join('')
}

function renderNode(node: RichTextNode, key: string): ReactNode {
  const children = (node.content || []).map((child, index) => renderNode(child, `${key}-${index}`))

  switch (node.type) {
    case 'text':
      return renderText(node, key)
    case 'paragraph':
      return <p key={key} className="mb-6 leading-8">{children}</p>
    case 'heading': {
      const level = Number(node.attrs?.level)
      const className = 'mb-4 mt-8 font-heading font-bold leading-tight text-[var(--ink)]'
      const plainText = extractNodeText(node).trim()
      const slug = plainText
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      const id = slug || undefined
      if (level === 2) return <h2 id={id} key={key} className={`${className} scroll-mt-24 text-2xl sm:text-3xl`}>{children}</h2>
      if (level === 3) return <h3 id={id} key={key} className={`${className} scroll-mt-24 text-xl sm:text-2xl`}>{children}</h3>
      if (level === 4) return <h4 id={id} key={key} className={`${className} scroll-mt-24 text-lg sm:text-xl`}>{children}</h4>
      if (level === 5) return <h5 id={id} key={key} className={`${className} scroll-mt-24 text-base sm:text-lg`}>{children}</h5>
      return <h6 id={id} key={key} className={`${className} scroll-mt-24 text-base`}>{children}</h6>
    }
    case 'bulletList':
      return <ul key={key} className="mb-6 list-disc space-y-2 pl-6">{children}</ul>
    case 'orderedList':
      return <ol key={key} className="mb-6 list-decimal space-y-2 pl-6">{children}</ol>
    case 'listItem':
      return <li key={key} className="leading-8">{children}</li>
    case 'blockquote':
      return <blockquote key={key} className="my-6 border-l-4 border-[var(--brand-red)] pl-5 italic text-[var(--muted)]">{children}</blockquote>
    case 'codeBlock':
      return <pre key={key} className="my-6 overflow-x-auto rounded-lg bg-[var(--surface)] p-4"><code>{children}</code></pre>
    case 'horizontalRule':
      return <hr key={key} className="my-8 border-[var(--line)]" />
    case 'hardBreak':
      return <br key={key} />
    case 'table':
      return (
        <div key={key} className="my-6 w-full overflow-x-auto rounded-xl border border-[var(--line)]">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
            <tbody>{children}</tbody>
          </table>
        </div>
      )
    case 'tableRow':
      return <tr key={key}>{children}</tr>
    case 'tableHeader':
      return <th key={key} scope="col" className="border-b border-r last:border-r-0 border-[var(--line)] bg-[var(--surface-hover)] px-4 py-3 font-semibold text-[var(--ink)] [&_p]:!m-0 [&_p]:!leading-6">{children}</th>
    case 'tableCell':
      return <td key={key} className="border-t border-r last:border-r-0 border-[var(--line)] px-4 py-3 align-top [&_p]:!m-0 [&_p]:!leading-6">{children}</td>
    case 'image': {
      const src = node.attrs?.src
      const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : ''
      const width = typeof node.attrs?.width === 'number' ? node.attrs.width : 1200
      const height = typeof node.attrs?.height === 'number' ? node.attrs.height : 630
      return isSafeImageSource(src)
        ? <figure key={key} className="my-8"><Image src={src} alt={alt} loading="lazy" width={width} height={height} unoptimized className="h-auto max-w-full rounded-lg" /></figure>
        : null
    }
    default:
      return null
  }
}

export default function CmsArticleBody({ document }: { document: RichTextNode }) {
  return <>{(document.content || []).map((node, index) => renderNode(node, `block-${index}`))}</>
}

'use client'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Model output → styled markdown. Internal links stay in-app; tables scroll on small screens. */
export default function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
      a: ({ href = '', children }) => href.startsWith('/')
        ? <Link href={href} className="font-medium underline decoration-[color:var(--accent)] underline-offset-2">{children}</Link>
        : <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2">{children}</a>,
      table: ({ children }) => <div className="my-3 overflow-x-auto rounded-md border rule bg-[color:var(--panel)]"><table className="w-full text-sm">{children}</table></div>,
      th: ({ children }) => <th className="th whitespace-nowrap">{children}</th>,
      td: ({ children }) => <td className="td num whitespace-nowrap">{children}</td>,
      h1: ({ children }) => <h3 className="mb-2 mt-1 text-lg font-semibold">{children}</h3>,
      h2: ({ children }) => <h3 className="mb-2 mt-1 text-lg font-semibold">{children}</h3>,
      h3: ({ children }) => <h4 className="mb-1 mt-3 font-semibold">{children}</h4>,
      p: ({ children }) => <p className="my-2 leading-relaxed">{children}</p>,
      ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
      ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
      code: ({ children }) => <code className="rounded bg-black/5 px-1 py-px font-mono text-[0.85em]">{children}</code>,
      em: ({ children }) => <em className="text-[color:var(--muted)]">{children}</em>,
    }}>{children}</ReactMarkdown>
  )
}

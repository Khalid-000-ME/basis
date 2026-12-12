import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import Link from 'next/link'
import Providers from '@/components/Providers'
import './globals.css'

const sans = Inter({ variable: '--font-sans', subsets: ['latin'] })
const mono = JetBrains_Mono({ variable: '--font-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Basis — the statement your self-custodied stocks don’t come with',
  description: 'Cost basis, P&L and corporate-action notices for tokenized stocks on Base. Lots stored in raw units, so a split is never a profit.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="overflow-x-clip">
      <body className={`${sans.variable} ${mono.variable} min-h-screen overflow-x-clip antialiased`}>
        <Providers>
          <header className="sticky top-0 z-20 border-b rule bg-[color:var(--paper)]/80 backdrop-blur">
            <nav className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-4">
              <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight"><span className="grid h-6 w-6 place-items-center rounded-md bg-[color:var(--accent)] text-xs text-white">B</span>Basis</Link>
              <Link href="/#how" className="hidden text-sm text-[color:var(--muted)] hover:text-[color:var(--ink)] sm:block">How it works</Link>
              <Link href="/actions" className="text-sm text-[color:var(--muted)] hover:text-[color:var(--ink)]">Corporate actions</Link>
              <Link href="/ask" className="btn press ml-auto whitespace-nowrap"><span className="sm:hidden">Ask</span><span className="hidden sm:inline">Ask for your statement</span></Link>
                          </nav>
          </header>
          <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
          <footer className="mx-auto max-w-6xl border-t rule px-5 py-6 text-xs text-[color:var(--muted)]">
            Not tax advice. Basis produces a record and an export; it files nothing. Prices: Chainlink NAV feeds and DEX pools on Base. Token list: Coinbase.
          </footer>
        </Providers>
      </body>
    </html>
  )
}

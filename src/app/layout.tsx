import type { Metadata } from 'next'
import { IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google'
import Link from 'next/link'
import Providers from '@/components/Providers'
import './globals.css'

const sans = IBM_Plex_Sans({ variable: '--font-sans', subsets: ['latin'], weight: ['400', '500', '600', '700'] })
const mono = IBM_Plex_Mono({ variable: '--font-mono', subsets: ['latin'], weight: ['400', '500', '600'] })

export const metadata: Metadata = {
  title: 'Basis — the statement your self-custodied stocks don’t come with',
  description: 'Cost basis, P&L and corporate-action notices for tokenized stocks on Base. Lots stored in raw units, so a split is never a profit.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${mono.variable} min-h-screen antialiased`}>
        <Providers>
          <header className="border-b rule">
            <nav className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-4">
              <Link href="/" className="text-xl font-bold tracking-tight">Basis<span className="text-[color:var(--accent)]">.</span></Link>
              <Link href="/#how" className="hidden text-sm text-[color:var(--muted)] hover:text-[color:var(--ink)] sm:block">How it works</Link>
              <Link href="/actions" className="text-sm text-[color:var(--muted)] hover:text-[color:var(--ink)]">Corporate actions</Link>
              <Link href="/ask" className="btn press ml-auto">Ask for your statement</Link>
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

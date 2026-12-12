import AddressForm from '@/components/AddressForm'
import Chat from '@/components/Chat'
import examples from '../../../data/examples.json'

export const metadata = { title: 'Ask Basis' }

export default function Ask() {
  return (
    <section className="space-y-5 pt-4">
      <div className="max-w-3xl space-y-3">
        <span className="pill">Nemotron on NVIDIA NIM</span>
        <h1 className="text-5xl leading-tight">Ask for your <span className="serif text-[1.1em]">statement.</span></h1>
        <p className="text-lg text-[color:var(--muted)]">
          Paste a Base address or ENS name.
        </p>
      </div>
      <Chat />
      <details className="text-sm text-[color:var(--muted)]">
        <summary className="cursor-pointer hover:text-[color:var(--ink)]">Or open a statement directly</summary>
        <div className="mt-3"><AddressForm examples={examples} /></div>
      </details>
    </section>
  )
}

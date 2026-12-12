import AddressForm from '@/components/AddressForm'
import Chat from '@/components/Chat'
import examples from '../../../data/examples.json'

export const metadata = { title: 'Ask Basis for your statement' }

export default function Ask() {
  return (
    <section className="space-y-5 pt-4">
      <div className="max-w-3xl space-y-3">
        <div className="eyebrow">Agent · Nemotron on NVIDIA NIM</div>
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Ask for your statement.</h1>
        <p className="text-lg text-[color:var(--muted)]">
          Paste a Base address or ENS name. Nemotron does the talking; Basis’s ledger does the maths, so every number comes from on-chain data, not the model.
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

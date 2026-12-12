export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#2f6bff" />
      <rect x="6" y="14" width="12" height="2.4" rx="1.2" fill="#fff" />
    </svg>
  )
}
export default function Logo() {
  return <span className="flex items-center gap-2"><Mark /><span className="text-[19px] font-semibold tracking-[-0.04em]">basis</span></span>
}

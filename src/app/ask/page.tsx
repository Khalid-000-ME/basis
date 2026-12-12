import { Suspense } from 'react'
import ChatApp from '@/components/ChatApp'

export const metadata = { title: 'Ask Basis' }

export default function Ask() {
  return <div className="-mt-4"><Suspense><ChatApp /></Suspense></div>
}

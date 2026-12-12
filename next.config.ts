import type { NextConfig } from 'next'
// pdfkit reads its built-in font metrics from disk at runtime, so it must not be bundled.
const nextConfig: NextConfig = { serverExternalPackages: ['pdfkit'] }
export default nextConfig

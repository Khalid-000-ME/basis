import type { NextConfig } from 'next'
// pdfkit reads its built-in font metrics from disk at runtime, so it must not be bundled.
// data/*.json is read from disk at runtime, so it must ship with every server function.
const nextConfig: NextConfig = {
  serverExternalPackages: ['pdfkit'],
  outputFileTracingIncludes: { '/*': ['./data/**/*'], '/api/**/*': ['./data/**/*'], '/actions': ['./data/**/*'] },
}
export default nextConfig

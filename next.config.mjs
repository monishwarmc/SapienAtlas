export default {
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
  experimental: { cpus: 3 },
  async headers() {
    return [
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] },
    ]
  },
}

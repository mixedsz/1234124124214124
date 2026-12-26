/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: '**.tebex.io' },
      { protocol: 'https', hostname: '**.cfx-services.net' },
      { protocol: 'https', hostname: 'forum.cfx.re' },
      { protocol: 'https', hostname: 'cdn.discordapp.com' },
      { protocol: 'https', hostname: 'dunb17ur4ymx4.cloudfront.net' },
    ],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.flakedev.com' }],
        destination: 'https://flakedev.com/:path*',
        permanent: true,
      },
      // The Tebex footer links here. These are Tebex's own copies of its legal pages.
      { source: '/terms/checkout', destination: 'https://checkout.tebex.io/terms', permanent: false },
      { source: '/terms/:page(impressum|privacy)', destination: 'https://checkout.tebex.io/:page', permanent: false },
      { source: '/category/:id', destination: '/scripts', permanent: true },
    ];
  },
}

export default nextConfig

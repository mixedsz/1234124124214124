/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Nothing uses Next's picture resizer, so it's off. Otherwise anyone could use up its free limit
  images: { unoptimized: true },
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        // No other website can show this one inside its own page and trick people into clicking
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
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

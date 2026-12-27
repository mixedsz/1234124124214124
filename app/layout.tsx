import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Providers } from '@/components/providers'
import { JsonLd } from '@/components/json-ld'
import { hasMlos } from '@/lib/mlo/store'
import { SiteAnalytics } from '@/components/site-analytics'
import Script from 'next/script'
import './globals.css'

const inter = Inter({ subsets: ["latin"], variable: '--font-sans', display: 'swap' });

const META_TITLE = 'Flake Development | QBCore, Qbox & ESX FiveM Scripts';
const META_DESC = 'Premium FiveM scripts for QBCore, Qbox and ESX servers: body bags, drugs and addiction, loading screens, shops, black markets and more. Instant Cfx.re delivery and free updates.';

// Pages set their own canonical address. One here would mark every page as a copy of the homepage.
export const metadata: Metadata = {
  metadataBase: new URL('https://flakedev.com'),
  applicationName: 'Flake Development',
  title: {
    default: META_TITLE,
    template: '%s | Flake Development',
  },
  description: META_DESC,
  authors: [{ name: 'Flake Development', url: 'https://flakedev.com' }],
  creator: 'Flake Development',
  publisher: 'Flake Development',
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  category: 'gaming',
  icons: {
    icon: [
      { url: '/flake-icon-48.png', type: 'image/png', sizes: '48x48' },
      { url: '/flake-icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/flake-apple-icon.png',
  },
  // Link previews. Title and description come from each page.
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Flake Development',
    images: [{ url: '/flake-icon-192.png', width: 192, height: 192, alt: 'Flake Development' }],
  },
  twitter: { card: 'summary', site: '@flakedevelopment', creator: '@flakedevelopment' },
}

export const viewport: Viewport = {
  themeColor: '#3b82f6',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark bg-black">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            var titleEl = document.querySelector('title');
            var origTitle = titleEl ? titleEl.textContent : '';
            var restoring = false;
            if (titleEl) {
              titleEl.setAttribute('translate', 'no');
              new MutationObserver(function() {
                if (restoring) return;
                if (document.title !== origTitle) {
                  restoring = true;
                  document.title = origTitle;
                  restoring = false;
                }
              }).observe(titleEl, { childList: true, characterData: true, subtree: true });
            }
            // Capture-phase intercept: fires before GT's own element-level listeners.
            // Stops GT from ever adding the hover highlight to translated <font> elements.
            document.addEventListener('mouseover', function(e) {
              if (e.target && e.target.tagName === 'FONT') {
                e.stopImmediatePropagation();
              }
            }, true);
          })();
          window.googleTranslateElementInit = function() {
            new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
          };
        `}} />
      </head>
      <body className={`${inter.variable} font-sans antialiased bg-black text-white min-h-screen overflow-x-hidden`}>
        <JsonLd data={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Flake Development',
            alternateName: ['FlakeDev', 'Flake Scripts'],
            url: 'https://flakedev.com/',
            inLanguage: 'en-US',
            publisher: { '@id': 'https://flakedev.com/#organization' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            '@id': 'https://flakedev.com/#organization',
            name: 'Flake Development',
            alternateName: ['FlakeDev', 'Flake Scripts'],
            url: 'https://flakedev.com/',
            logo: 'https://flakedev.com/flake-icon-192.png',
            description: 'FiveM scripts and resources for QBCore, Qbox and ESX servers.',
            sameAs: ['https://www.youtube.com/@flakedevelopment'],
            contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: 'https://flakedev.com/support', email: 'support@flakedev.com', availableLanguage: 'English' },
          },
        ]} />
        <div id="google_translate_element" style={{ position: 'fixed', top: 0, left: '-9999px', height: 0, overflow: 'hidden' }} />
        <Providers hasMap={await hasMlos()}>
          {children}
        </Providers>
        <SiteAnalytics />
        <Script src="https://js.tebex.io/v/1.js" strategy="afterInteractive" />
        <Script src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit" strategy="afterInteractive" />
      </body>
    </html>
  )
}

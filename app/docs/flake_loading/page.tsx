import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Flake Loading Screen FiveM Script Docs',
  description: 'A modern, customizable FiveM loading screen with background video playback, audio controls, server info, rules, staff showcase, and social links.',
  alternates: { canonical: '/docs/flake_loading' },
};

import { CodeBlock } from '@/components/docs-code-block';
import { Inline, Callout, SectionH2, SectionH3, DocTable } from '@/components/docs-kit';
import { ScriptFoot, ScriptHead } from '@/components/docs-page';
import { DocsOnThisPage } from '@/components/docs-on-this-page';

function CodeSnip({ children }: { children: string }) {
  return <CodeBlock code={children} whitespace py="py-4" my="my-4" />;
}

const ON_THIS_PAGE = [
  { href: '#overview',        label: 'Overview' },
  { href: '#installation',    label: 'Installation' },
  { href: '#videos',          label: 'Video & Music' },
  { href: '#configuration',   label: 'Configuration' },
  { href: '#troubleshooting', label: 'Troubleshooting' },
];

export default function FlakeLoadingDocsPage() {
  return (
    <div className="flex flex-1 w-full">
      <main className="flex-1 min-w-0">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">

          <ScriptHead slug="flake_loading" text="A loading screen with background videos, volume controls, server info, rules, your staff and social links." works={['Video and audio', 'HTML/JS']} />
            {/* ── Overview ─────────────────────────────────────────────── */}
            <section>
            <SectionH2 id="overview">Overview</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Flake Loading Screen replaces the default FiveM loading screen with your own. It supports background videos (MP4 or YouTube), background music with volume control, server branding, rules, staff cards, and social media links, all configurable through a single JavaScript file.
            </p>

            <SectionH3>Features</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><strong className="text-white">Background Videos</strong>: Play MP4s or YouTube videos behind the loading UI.</li>
              <li><strong className="text-white">Audio Control</strong>: Volume slider and skip-song button for video audio.</li>
              <li><strong className="text-white">Server Branding</strong>: Custom title, subtitle, and accent colour.</li>
              <li><strong className="text-white">Server Info &amp; Rules</strong>: Editable info blocks and rule list.</li>
              <li><strong className="text-white">Staff Showcase</strong>: Display team members with avatars and roles.</li>
              <li><strong className="text-white">Social Links</strong>: Discord, Website, YouTube, or any custom link.</li>
              <li><strong className="text-white">Localization</strong>: Customize all UI text strings.</li>
            </ul>
          </section>

          {/* ── Installation ─────────────────────────────────────────── */}
          <section>
            <SectionH2 id="installation">Installation</SectionH2>

            <SectionH3>1. Drop the Resource</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Place the <Inline>flake_loading</Inline> folder into your server&apos;s <Inline>resources</Inline> directory and add to <Inline>server.cfg</Inline>:
            </p>
            <CodeBlock code="ensure flake_loading" filename="server.cfg" whitespace py="py-4" my="my-4" />

            <SectionH3>2. Verify Loadscreen Entry</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              The <Inline>fxmanifest.lua</Inline> already points to the correct HTML file. No changes are needed unless you rename the <Inline>web/build</Inline> folder.
            </p>

            <Callout type="success" title="Done">
              Restart your server and the loading screen will appear on next connect.
            </Callout>

            <SectionH3>File Structure</SectionH3>
            <div className="rounded-lg border border-neutral-800 bg-[#131316] px-4 py-4 my-4 overflow-x-auto">
              <pre className="text-sm font-mono leading-6">
                <span className="text-white">{'flake_loading/\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'web/build/\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'index.html'}</span><span className="text-neutral-500">{'  -- Main loading screen HTML\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'config.js'}</span><span className="text-neutral-500">{'   -- All settings (edit this)\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-white">{'css/'}</span><span className="text-neutral-500">{'        -- Stylesheets\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-white">{'js/'}</span><span className="text-neutral-500">{'         -- Application logic\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-white">{'font/'}</span><span className="text-neutral-500">{'       -- Custom fonts\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'client/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'main.lua\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'server/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'main.lua\n'}</span>
                <span className="text-neutral-500">{'└── '}</span><span className="text-neutral-300">{'fxmanifest.lua\n'}</span>
              </pre>
            </div>
          </section>

          {/* ── Videos ───────────────────────────────────────────────── */}
          <section>
            <SectionH2 id="videos">Video &amp; Music</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              The loading screen supports two types of background media: <strong className="text-white">MP4 files</strong> (recommended) and <strong className="text-white">YouTube videos</strong>. MP4s allow full volume control; YouTube videos have restricted controls due to platform limitations.
            </p>

            <SectionH3>Uploading Your Media</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-2">We recommend using <strong className="text-white">Five Manage</strong> for fast, reliable video hosting:</p>
            <ol className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-decimal pl-5">
              <li>Create a Five Manage account at <span className="text-blue-400">fivemanage.com</span>.</li>
              <li>Go to the API Tokens section and create a token for <strong className="text-white">Media</strong>.</li>
              <li>Head to the Upload section and upload your MP4 videos or music files.</li>
              <li>Copy the direct file URL (ends in <Inline>.mp4</Inline>) and paste it into <Inline>config.js</Inline>.</li>
            </ol>
            <Callout type="info" title="Tip">
              You can use any direct MP4 URL, not just Five Manage. Make sure the URL supports CORS and hotlinking.
            </Callout>

            <SectionH3>Adding MP4 Videos</SectionH3>
            <CodeSnip>{`"videos": [
  "https://r2.fivemanage.com/your-account/video1.mp4",
  "https://r2.fivemanage.com/your-account/video2.mp4"
]`}</CodeSnip>

            <SectionH3>YouTube Videos</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              YouTube links are supported but volume cannot be controlled due to API restrictions. Paste a standard watch or share URL:
            </p>
            <CodeSnip>{`"videos": [
  "https://www.youtube.com/watch?v=VIDEO_ID",
  "https://youtu.be/VIDEO_ID"
]`}</CodeSnip>

            <SectionH3>Default Volume</SectionH3>
            <CodeSnip>{`"default_volume": 30`}</CodeSnip>
          </section>

          {/* ── Configuration ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="configuration">Configuration</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-4">
              All settings are in <Inline>web/build/config.js</Inline>. No server restart is required. Changes apply on next client connect.
            </p>

            <SectionH3>Accent Colour</SectionH3>
            <CodeSnip>{`"UIColor": "#81d0fdff"`}</CodeSnip>

            <SectionH3>Title &amp; Subtitle</SectionH3>
            <CodeSnip>{`"Title": {
  "enable": true,
  "title": "Flake Development",
  "subtitle": "Windy City Inspired Loading"
}`}</CodeSnip>

            <SectionH3>Server Information</SectionH3>
            <CodeSnip>{`"ServerInformation": {
  "enable": true,
  "title": "YOUR SERVER NAME",
  "subtitle": "",
  "infos": [
    {"info": "Content based roleplay server! Please read the rules..."}
  ]
}`}</CodeSnip>

            <SectionH3>Server Rules</SectionH3>
            <CodeSnip>{`"ServerRules": {
  "enable": true,
  "title": "SERVER RULES",
  "rules": [
    {"title": "Rule: 1", "description": "Stay In Character at all times."},
    {"title": "Rule: 2", "description": "Leave discord calls before loading in."}
  ]
}`}</CodeSnip>

            <SectionH3>Staff Members</SectionH3>
            <CodeSnip>{`"Staff": {
  "enable": true,
  "title": "STAFF",
  "members": [
    {
      "name": "Flake",
      "role": "Owner",
      "avatar": "https://cdn.discordapp.com/attachments/.../logo.png"
    }
  ]
}`}</CodeSnip>

            <SectionH3>Social Media</SectionH3>
            <CodeSnip>{`"SocialMedia": {
  "enable": true,
  "socials": [
    {
      "label": "Discord",
      "link": "https://discord.gg/yourserver",
      "icon": "fab fa-discord",
      "color": "linear-gradient(125.11deg, #5c8ed0 29.36%, #5c8ed0 90.83%)"
    }
  ]
}`}</CodeSnip>

            <SectionH3>Localization</SectionH3>
            <CodeSnip>{`"Locales": {
  "Welcome": "WELCOME TO FLAKE DEVELOPMENT",
  "Sound": "Volume",
  "Loading": "Loading in progress, please wait...",
  "Skip": "Skip Song"
}`}</CodeSnip>
          </section>

          {/* ── Troubleshooting ──────────────────────────────────────── */}
          <section>
            <SectionH2 id="troubleshooting">Troubleshooting</SectionH2>
            <DocTable
              headers={['Issue', 'Fix']}
              rows={[
                ['Video not playing', 'Ensure the URL is a direct MP4 link and supports CORS. Test in a browser tab first.'],
                ['YouTube video silent', 'YouTube volume cannot be controlled via code. Use MP4s for full audio control.'],
                ['Skip button missing', <span key="s">Ensure <Inline>config.js</Inline> is loaded and contains a valid <Inline>videos</Inline> array.</span>],
                ['Changes not showing', 'Clear your FiveM cache or reconnect. The loading screen is cached aggressively.'],
                ['Images not loading', 'Use HTTPS URLs for avatars and icons. Discord CDN links expire. Use permanent hosting.'],
              ]}
            />
          </section>


            <ScriptFoot slug="flake_loading" />
          </div>
        </main>
      <DocsOnThisPage items={ON_THIS_PAGE} />
    </div>
  );
}

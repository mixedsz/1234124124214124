import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Flake Scoreboard FiveM Script Docs',
  description: 'An advanced player scoreboard for FiveM with job counters, player history, staff badges, and a modern NUI interface. Supports ESX and QBCore with full search and context menu functionality.',
  alternates: { canonical: '/docs/flake_scoreboard' },
};

import { DocsOnThisPage } from '@/components/docs-on-this-page';
import { Inline, Callout, SectionH2, SectionH3, DocTable, Kbd } from '@/components/docs-kit';
import { ScriptFoot, ScriptHead } from '@/components/docs-page';
import { CodeBlock } from '@/components/docs-code-block';

const ON_THIS_PAGE = [
  { href: '#overview',        label: 'Overview' },
  { href: '#installation',    label: 'Installation' },
  { href: '#configuration',   label: 'Configuration' },
  { href: '#customization',   label: 'Customization' },
  { href: '#troubleshooting', label: 'Troubleshooting' },
];

export default function FlakeScoreboardDocsPage() {
  return (
    <div className="flex flex-1 w-full">

      <main className="flex-1 min-w-0">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">

          <ScriptHead slug="flake_scoreboard" text="A scoreboard with job counters, player history, staff badges and search. Works with ESX and QBCore." works={['ESX', 'QBCore', 'oxmysql', 'Lua 5.4']} />
            {/* ── Overview ─────────────────────────────────────────────── */}
            <section>
            <SectionH2 id="overview">Overview</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Flake Scoreboard replaces the default FiveM player list with a scoreboard you can search and click through. Players press <Kbd>F10</Kbd> (or type <Inline>/scoreboard</Inline>) to open it. It shows all online players, grouped job counters, staff badges, ping indicators, and a searchable player history log.
            </p>

            <SectionH3>Features</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4">
              {[
                ['Modern NUI Interface', 'Clean HTML/JS/CSS overlay with smooth animations and responsive grid layout.'],
                ['Job Counters', 'Live counters for Police, Medics, Mechanics, Civilians, and Staff.'],
                ['Player History', 'Tracks and displays previously connected players with timestamps.'],
                ['Context Menu', 'Right-click any player to copy their ID, character name, FiveM name, Discord, or all identifiers.'],
                ['Search & Sort', 'Instantly search players by name or ID; click counters to filter by job.'],
                ['Staff Badges', 'Crown icon for staff members with configurable rank lists.'],
                ['Framework Support', 'Works with ESX and QBCore out of the box.'],
                ['Configurable UI', 'Server name, icon, colors, icons, and visibility toggles are all adjustable.'],
              ].map(([title, desc]) => (
                <li key={title as string} className="flex gap-2">
                  <span className="text-neutral-500 flex-shrink-0 mt-0.5">•</span>
                  <span><strong className="text-white">{title}</strong>: {desc}</span>
                </li>
              ))}
            </ul>

            <SectionH3>Requirements</SectionH3>
            <DocTable
              headers={['Dependency', 'Purpose', 'Required']}
              rows={[
                [<Inline key="1">oxmysql</Inline>, 'Database queries for player history', <span key="r" className="text-green-400 font-medium">Yes</span>],
                ['ESX or QBCore', 'Framework for players, jobs, and permissions', <span key="r" className="text-green-400 font-medium">Yes</span>],
              ]}
            />
          </section>

          {/* ── Installation ─────────────────────────────────────────── */}
          <section>
            <SectionH2 id="installation">Installation</SectionH2>

            <SectionH3>1. Drop the Resource</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-2">
              Place the <Inline>flake-scoreboard</Inline> folder into your server&apos;s <Inline>resources</Inline> directory and add the following to your <Inline>server.cfg</Inline>:
            </p>
            <CodeBlock code="ensure flake-scoreboard" filename="server.cfg" whitespace py="py-4" my="my-4" />

            <SectionH3>2. Import Database</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-2">
              Open <Inline>installation.sql</Inline> in your database tool (HeidiSQL, phpMyAdmin, etc.) and run the appropriate section for your framework. This adds the <Inline>last_seen</Inline> column used by the history feature.
            </p>
            <Callout type="info" title="ESX Users">
              Run the <Inline>ALTER TABLE users</Inline> query. Make sure the <Inline>last_seen</Inline> column type is <Inline>INT(11)</Inline>, not <Inline>TIMESTAMP</Inline>.
            </Callout>
            <Callout type="info" title="QBCore Users">
              QBCore usually already has a <Inline>last_updated</Inline> column. If it does not exist, uncomment and run the provided <Inline>ALTER TABLE players</Inline> query.
            </Callout>

            <SectionH3>3. Configure</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Edit <Inline>config.lua</Inline> to match your framework, server name, job categories, and staff ranks. See the Configuration section below.
            </p>
            <Callout type="success" title="Done">
              Restart your server and press <Kbd>F10</Kbd> (or type <Inline>/scoreboard</Inline>) to open the scoreboard.
            </Callout>

            <SectionH3>File Structure</SectionH3>
            <div className="rounded-lg border border-neutral-800 bg-[#131316] px-4 py-4 my-4 overflow-x-auto">
              <pre className="text-sm font-mono leading-6">{[
                { text: 'flake-scoreboard/', type: 'dir' },
                { text: '├── ', type: 'conn' },
                { text: 'client/', type: 'dir' },
                { text: '│   └── ', type: 'conn' },
                { text: 'main.lua', type: 'file', comment: '-- Client-side logic (escrowed)' },
                { text: '├── ', type: 'conn' },
                { text: 'server/', type: 'dir' },
                { text: '│   └── ', type: 'conn' },
                { text: 'main.lua', type: 'file', comment: '-- Server-side logic, callbacks, DB queries (escrowed)' },
                { text: '├── ', type: 'conn' },
                { text: 'ui/', type: 'dir' },
                { text: '│   ├── ', type: 'conn' },
                { text: 'index.html', type: 'file', comment: '-- NUI interface markup' },
                { text: '│   ├── ', type: 'conn' },
                { text: 'style.css', type: 'file', comment: '-- NUI styles' },
                { text: '│   └── ', type: 'conn' },
                { text: 'script.js', type: 'file', comment: '-- NUI JavaScript' },
                { text: '├── ', type: 'conn' },
                { text: 'config.lua', type: 'file', comment: '-- All editable settings (escrow-ignored)' },
                { text: '├── ', type: 'conn' },
                { text: 'installation.sql', type: 'file', comment: '-- Database setup script' },
                { text: '└── ', type: 'conn' },
                { text: 'fxmanifest.lua', type: 'file', comment: '-- Resource manifest' },
              ].map((line, i) => {
                if (line.type === 'conn') return <span key={i} className="text-neutral-500">{line.text}</span>;
                if (line.type === 'dir') return (
                  <span key={i}>
                    <span className="text-white">{line.text}</span>
                    {line.comment && <span className="text-neutral-500">{'  '}{line.comment}</span>}
                    {'\n'}
                  </span>
                );
                return (
                  <span key={i}>
                    <span className="text-neutral-300">{line.text}</span>
                    {line.comment && <span className="text-neutral-500">{'  '}{line.comment}</span>}
                    {'\n'}
                  </span>
                );
              })}</pre>
            </div>
          </section>

          {/* ── Configuration ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="configuration">Configuration</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-4">
              All settings live in <Inline>config.lua</Inline>, which is escrow-ignored and safe to edit. Client and server files are escrow-protected.
            </p>

            <SectionH3>Framework</SectionH3>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.Framework = "esx"          -- "esx" or "qbcore"
Config.UseCharacterNames = true     -- Use character names instead of FiveM names`} />

            <SectionH3>Server Information</SectionH3>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.ServerName = "YOURSERVERNAME"
Config.ServerIcon = "YOUR_ICON_URL_HERE"  -- Paste a direct image link (PNG/JPG, 42x42px)
Config.MaxPlayers = 250             -- Max shown in the player counter`} />

            <SectionH3>Controls</SectionH3>
            <DocTable
              headers={['Setting', 'Default', 'Description']}
              rows={[
                [<Inline key="k">Config.OpenKey</Inline>,     <Kbd key="v">F10</Kbd>,           'Key to open the scoreboard'],
                [<Inline key="k">Config.Command</Inline>,     <Inline key="v">&quot;scoreboard&quot;</Inline>, 'Chat command to open the scoreboard'],
                [<Inline key="k">Config.CloseOnEsc</Inline>,  'true',                            'Allow closing with ESC key'],
                [<Inline key="k">Config.RefreshRate</Inline>, '5000',                            'Player list update interval in ms'],
              ]}
            />

            <SectionH3>Display Settings</SectionH3>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.Display = {
    showIds = true,           -- Show player IDs
    showPing = true,          -- Show player ping
    showStaffBadge = true,    -- Show crown icon for staff
    showStaffCounter = true,  -- Show staff member counter (ESX only)
    maxListHeight = 600,      -- Max height of player list in pixels
}`} />

            <SectionH3>Job Categories</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-2">
              Jobs are grouped into categories for counters and filtering. Add or remove job names in each list to match your server:
            </p>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.JobCategories = {
    police    = { "police", "sheriff", "fbi", "swat", "statepolice" },
    ambulance = { "ambulance", "doctor", "emergency", "paramedic", "nurse" },
    mechanic  = { "mechanic", "repair", "auto", "technician" },
}`} />

            <SectionH3>Staff Ranks</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-2">
              Players with these ranks are flagged as staff and shown the crown badge. Define separate lists for each framework:
            </p>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.StaffRanks = {
    esx    = { "owner", "admin", "superadmin", "mod", "support" },
    qbcore = { "admin", "god", "mod", "moderator" },
}`} />

            <SectionH3>Icons &amp; Colors</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-2">
              All icons use Font Awesome classes. Colors accept any valid CSS color value.
            </p>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.CounterIcons = {
    police  = "fas fa-shield-alt",
    medic   = "fas fa-notes-medical",
    civilian = "fas fa-user",
    staff   = "fas fa-user-shield",
    history = "fas fa-user-clock"
}

Config.CounterColors = {
    police  = "#4a8cff",
    medic   = "#ff4a4a",
    civilian = "#585e57",
    staff   = "#ffd700",
    history = "#8b8d91"
}

Config.JobColors = {
    police    = "#5c77ff",
    ambulance = "#ff5c5c",
    mechanic  = "#f1c40f",
    staff     = "#ffd700",
    civilian  = "#585e57"
}

Config.JobIcons = {
    police    = "fas fa-shield-alt",
    ambulance = "fas fa-kit-medical",
    mechanic  = "fas fa-wrench",
    staff     = "fas fa-user-shield",
    civilian  = "fas fa-user"
}`} />
          </section>

          {/* ── Customization ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="customization">Customization</SectionH2>

            <SectionH3>Adding a New Job Category</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              To add a new category (e.g. <strong className="text-white">Taxi</strong>), follow these steps:
            </p>
            <p className="text-neutral-300 text-[15px] leading-7 mb-1 font-medium text-white">1. Add the job list</p>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.JobCategories = {
    police    = { "police", "sheriff", "fbi", "swat", "statepolice" },
    ambulance = { "ambulance", "doctor", "emergency", "paramedic", "nurse" },
    mechanic  = { "mechanic", "repair", "auto", "technician" },
    taxi      = { "taxi", "cab", "uber" },  -- new
}`} />
            <p className="text-neutral-300 text-[15px] leading-7 mb-1 font-medium text-white">2. Add colors &amp; icons</p>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.JobColors.taxi       = "#f1c40f"
Config.JobIcons.taxi        = "fas fa-taxi"
Config.CounterIcons.taxi    = "fas fa-taxi"
Config.CounterColors.taxi   = "#f1c40f"`} />
            <Callout type="warning" title="Counter UI Limitation">
              The NUI <Inline>index.html</Inline> defines the visible counter buttons. Adding a new category to the config will not automatically add a new button in the UI. The built-in counters are Police, Medic, Mechanic, Civilian, Staff, and History. Job grouping still works for sorting and color-coding in the player list.
            </Callout>

            <SectionH3>Changing Server Icon</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7">
              Replace the <Inline>Config.ServerIcon</Inline> URL with a direct image link (PNG or JPG). Recommended size: 42×42 px.
            </p>

            <SectionH3>Test Mode</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-2">
              Enable fake players to test the UI without real players online:
            </p>
            <CodeBlock filename="config.lua" whitespace py="py-4" my="my-4" code={`Config.TestMode = {
    enabled     = false,
    playerCount = 21,
    staffChance = 5   -- percent chance a fake player is staff
}`} />
          </section>

          {/* ── Troubleshooting ──────────────────────────────────────── */}
          <section>
            <SectionH2 id="troubleshooting">Troubleshooting</SectionH2>
            <DocTable
              headers={['Issue', 'Fix']}
              rows={[
                ['Scoreboard does not open', <span key="f">Verify <Inline>ensure flake-scoreboard</Inline> is in <Inline>server.cfg</Inline> and that your framework is running before it.</span>],
                ['History shows "Never" for everyone', <span key="f">Run the <Inline>installation.sql</Inline> queries and ensure the <Inline>last_seen</Inline> column exists as <Inline>INT(11)</Inline>.</span>],
                ['Staff badges not showing', <span key="f">Check that <Inline>Config.StaffRanks</Inline> matches the group/permission names your framework uses exactly.</span>],
                ['Job colors are wrong', <span key="f">Verify the job key in <Inline>Config.JobColors</Inline> matches the job name returned by your framework.</span>],
                ['Player list duplicates or flickers', <span key="f">Make sure <Inline>oxmysql</Inline> is installed and started before <Inline>flake-scoreboard</Inline>.</span>],
                ['Server uptime stuck at "0m"', 'Uptime is pushed by the server script. If the resource recently restarted, uptime resets. This is normal.'],
              ]}
            />
          </section>


            <ScriptFoot slug="flake_scoreboard" />
          </div>
        </main>

      <DocsOnThisPage items={ON_THIS_PAGE} />
    </div>
  );
}

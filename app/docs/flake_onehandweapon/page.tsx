import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Flake One Hand Weapon FiveM Script Docs',
  description: 'A lightweight one-handed weapon holding system for FiveM. Toggle a realistic one-hand animation for any weapon via keybind or keep it always on.',
  alternates: { canonical: '/docs/flake_onehandweapon' },
};

import { CodeBlock } from '@/components/docs-code-block';
import { Inline, Callout, SectionH2, SectionH3, DocTable } from '@/components/docs-kit';
import { ScriptFoot, ScriptHead } from '@/components/docs-page';
import { DocsOnThisPage } from '@/components/docs-on-this-page';

const ON_THIS_PAGE = [
  { href: '#overview',        label: 'Overview' },
  { href: '#installation',    label: 'Installation' },
  { href: '#configuration',   label: 'Configuration' },
  { href: '#commands',        label: 'Commands' },
  { href: '#troubleshooting', label: 'Troubleshooting' },
];

export default function FlakeOneHandWeaponDocsPage() {
  return (
    <div className="flex flex-1 w-full">
      <main className="flex-1 min-w-0">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">

          <ScriptHead slug="flake_onehandweapon" text="Players hold any weapon with one hand. Turn it on and off with a key, or keep it always on." works={['Standalone', 'ox_lib (optional)', 'Lua 5.4']} />
            {/* ── Overview ─────────────────────────────────────────────── */}
            <section>
            <SectionH2 id="overview">Overview</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Applies a jerrycan-style movement clipset to make your character hold weapons in one hand. Works with any weapon (or a custom list) and supports both toggle and always-on modes.
            </p>

            <SectionH3>Features</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><strong className="text-white">Toggle or Always-On</strong>: Choose between a keybind toggle or permanent one-hand stance.</li>
              <li><strong className="text-white">All Weapons or Whitelist</strong>: Apply to every weapon or only specific ones.</li>
              <li><strong className="text-white">Custom Weapons Supported</strong>: Add any custom weapon hash to the list.</li>
              <li><strong className="text-white">ox_lib Notifications</strong>: Optional styled notifications instead of GTA feed.</li>
              <li><strong className="text-white">Admin Commands</strong>: Force enable/disable/list player states from console.</li>
              <li><strong className="text-white">Rebindable Key</strong>: Players can change the toggle key in GTA settings.</li>
            </ul>

            <SectionH3>Requirements</SectionH3>
            <DocTable
              headers={['Dependency', 'Purpose', 'Required']}
              rows={[
                [<Inline key="oxlib">ox_lib</Inline>, 'Styled notifications (optional)', 'No'],
              ]}
            />
          </section>

          {/* ── Installation ─────────────────────────────────────────── */}
          <section>
            <SectionH2 id="installation">Installation</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Place the <Inline>flake_onehandweapon</Inline> folder into your server&apos;s <Inline>resources</Inline> directory and add to <Inline>server.cfg</Inline>:
            </p>
            <CodeBlock code="ensure flake_onehandweapon" filename="server.cfg" whitespace py="py-4" my="my-4" />
            <Callout type="success" title="Done">
              Restart your server and press <kbd className="bg-neutral-800 border border-neutral-700 rounded px-1.5 py-0.5 text-xs text-neutral-300">M</kbd> (or your configured key) to toggle one-hand holding.
            </Callout>

            <SectionH3>File Structure</SectionH3>
            <div className="rounded-lg border border-neutral-800 bg-[#131316] px-4 py-4 my-4 overflow-x-auto">
              <pre className="text-sm font-mono leading-6">
                <span className="text-white">{'flake_onehandweapon/\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-neutral-300">{'config.lua'}</span><span className="text-neutral-500">{'       -- Settings (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'client/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'main.lua'}</span><span className="text-neutral-500">{'         -- Animation logic\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'server/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'main.lua'}</span><span className="text-neutral-500">{'         -- Admin commands\n'}</span>
                <span className="text-neutral-500">{'└── '}</span><span className="text-neutral-300">{'fxmanifest.lua'}</span><span className="text-neutral-500">{'   -- Resource manifest\n'}</span>
              </pre>
            </div>
          </section>

          {/* ── Configuration ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="configuration">Configuration</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-4">
              All settings live in <Inline>config.lua</Inline> and are escrow-ignored.
            </p>

            <SectionH3>Main Settings</SectionH3>
            <DocTable
              headers={['Setting', 'Default', 'Description']}
              rows={[
                [<Inline key="mo">Config.Mode</Inline>, <Inline key="mov">&quot;keybind&quot;</Inline>, '"keybind" (toggle) or "always" (permanent)'],
                [<Inline key="wc">Config.WeaponCheckMode</Inline>, <Inline key="wcv">&quot;all&quot;</Inline>, '"all" (any weapon) or "list" (whitelist only)'],
                [<Inline key="tk">Config.ToggleKey</Inline>, <Inline key="tkv">&quot;M&quot;</Inline>, 'Key to toggle one-hand holding (keybind mode only)'],
                [<Inline key="tc">Config.ToggleCooldown</Inline>, <Inline key="tcv">2000</Inline>, 'Minimum milliseconds between toggles'],
                [<Inline key="uo">Config.UseOxLib</Inline>, <Inline key="uov">false</Inline>, 'Use ox_lib notifications instead of GTA feed'],
              ]}
            />

            <SectionH3>Supported Weapons</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              When <Inline>Config.WeaponCheckMode = &quot;list&quot;</Inline>, only these weapons receive the animation. Add custom weapons by their spawn name.
            </p>
            <CodeBlock code={`Config.SupportedWeapons = {
    "WEAPON_ASSAULTRIFLE",
    "WEAPON_COMBATPISTOL",
    "WEAPON_CARBINERIFLE",
    "WEAPON_APPISTOL"
}`} whitespace py="py-4" my="my-4" />

            <SectionH3>ox_lib Notification Options</SectionH3>
            <CodeBlock code={`Config.OxLibNotify = {
    position = 'top-right',
    duration = 4000,
    icon     = 'gun'
}`} whitespace py="py-4" my="my-4" />
          </section>

          {/* ── Commands ─────────────────────────────────────────────── */}
          <section>
            <SectionH2 id="commands">Commands</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              These commands require ace permissions and are intended for server console or admin use.
            </p>
            <DocTable
              headers={['Command', 'Access', 'Description']}
              rows={[
                [<Inline key="c1">/onehand_check &lt;id&gt;</Inline>, 'Ace', "Check a player's current toggle state"],
                [<Inline key="c2">/onehand_enable &lt;id&gt;</Inline>, 'Ace', 'Force-enable one-hand for a player'],
                [<Inline key="c3">/onehand_disable &lt;id&gt;</Inline>, 'Ace', 'Force-disable one-hand for a player'],
                [<Inline key="c4">/onehand_list</Inline>, 'Ace', 'List all players with one-hand enabled'],
              ]}
            />
            <Callout type="info" title="Ace Permissions">
              Add these to your <Inline>server.cfg</Inline> to grant access: <Inline>add_ace group.admin command.onehand_check allow</Inline> (and similarly for the other commands).
            </Callout>
          </section>

          {/* ── Troubleshooting ──────────────────────────────────────── */}
          <section>
            <SectionH2 id="troubleshooting">Troubleshooting</SectionH2>
            <DocTable
              headers={['Issue', 'Fix']}
              rows={[
                ['Animation not applying on spawn', 'Fixed in v2.0. The script now waits for the ped to exist before applying the clipset.'],
                ['Keybind not working', <span key="k">Ensure <Inline>Config.Mode</Inline> is <Inline>&quot;keybind&quot;</Inline>. Players can rebind the key in GTA settings.</span>],
                ['Custom weapon not working', <span key="cw">Add the weapon spawn name to <Inline>Config.SupportedWeapons</Inline> and set mode to <Inline>&quot;list&quot;</Inline>.</span>],
                ['ox_lib notifications not showing', <span key="ox">Ensure ox_lib is started and <Inline>Config.UseOxLib</Inline> is <Inline>true</Inline>.</span>],
                ['Admin commands not working', 'Grant the corresponding ace permission to your admin group in server.cfg.'],
              ]}
            />
          </section>


            <ScriptFoot slug="flake_onehandweapon" />
          </div>
        </main>
      <DocsOnThisPage items={ON_THIS_PAGE} />
    </div>
  );
}

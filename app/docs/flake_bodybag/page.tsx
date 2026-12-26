import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Flake Body Bag FiveM Script Docs',
  description: 'A professional bodybag, burial, and character-kill system for FiveM. Supports ESX, QBX, and QB-Core with ox_target, qb-target, or TextUI interaction modes.',
  alternates: { canonical: '/docs/flake_bodybag' },
};

import { CodeBlock } from '@/components/docs-code-block';
import { Inline, Callout, SectionH2, SectionH3, DocTable } from '@/components/docs-kit';
import { ScriptFoot, ScriptHead } from '@/components/docs-page';
import { DocsOnThisPage } from '@/components/docs-on-this-page';

const ON_THIS_PAGE = [
  { href: '#overview',        label: 'Overview' },
  { href: '#installation',    label: 'Installation' },
  { href: '#configuration',   label: 'Configuration' },
  { href: '#usage',           label: 'Usage' },
  { href: '#features',        label: 'Features' },
  { href: '#commands',        label: 'Commands' },
  { href: '#troubleshooting', label: 'Troubleshooting' },
];

export default function FlakeBodybagDocsPage() {
  return (
    <div className="flex flex-1 w-full">
      <main className="flex-1 min-w-0">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">

          <ScriptHead slug="flake_bodybag" text="Bodybags, burials and character kills for ESX, QBX and QB-Core. Players interact through ox_target, qb-target or TextUI." works={['ESX', 'QBX', 'QB-Core', 'oxmysql', 'Lua 5.4']} />
            {/* ── Overview ─────────────────────────────────────────────── */}
            <section>
            <SectionH2 id="overview">Overview</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Flake Bodybag handles what happens after a character dies. It allows players and admins to bag deceased characters, place them in coffins, bury them at designated sites, or dump them into the ocean, with full character-kill (CK) backup and restoration support.
            </p>

            <SectionH3>What It Does</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><strong className="text-white">Bodybagging</strong>: Place dead players into a physical bodybag prop with progress-bar animations.</li>
              <li><strong className="text-white">Coffin Placement</strong>: Transfer a bodybagged player into a weighted coffin prop for transport.</li>
              <li><strong className="text-white">Burial</strong>: Bury bodybagged players at configured cemetery locations with shovel animations.</li>
              <li><strong className="text-white">Ocean Dumping</strong>: Push coffins into the water at pier locations for permanent disposal.</li>
              <li><strong className="text-white">Character Kill (CK)</strong>: Admins can permanently kill a character with full database backup.</li>
              <li><strong className="text-white">UnCK Restoration</strong>: Restore previously CKed characters from backup with one command.</li>
              <li><strong className="text-white">Gulag Integration</strong>: Optional compatibility with Flake Gulag for alternative sentencing.</li>
            </ul>

            <SectionH3>Requirements</SectionH3>
            <DocTable
              headers={['Dependency', 'Purpose', 'Required']}
              rows={[
                [<Inline key="oxmysql">oxmysql</Inline>, 'Database operations and CK backups', 'Yes'],
                [<Inline key="oxlib">ox_lib</Inline>, 'Progress bars, callbacks, menus, TextUI', 'Yes'],
                ['ESX / QBX / QB-Core', 'Framework for players, items, and jobs', 'Yes'],
                [<span key="target"><Inline>ox_target</Inline> or <Inline>qb-target</Inline></span>, 'Target system for interactions', 'Optional'],
              ]}
            />
            <Callout type="info">
              Target systems are optional. You can use <strong>TextUI</strong> mode instead by setting <Inline>Config.System = &quot;textui&quot;</Inline>.
            </Callout>
          </section>

          {/* ── Installation ─────────────────────────────────────────── */}
          <section>
            <SectionH2 id="installation">Installation</SectionH2>

            <SectionH3>1. Drop the Resource</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Place the <Inline>flake_bodybag</Inline> folder into your server&apos;s <Inline>resources</Inline> directory and add to <Inline>server.cfg</Inline>:
            </p>
            <CodeBlock code="ensure flake_bodybag" filename="server.cfg" whitespace py="py-4" my="my-4" />

            <SectionH3>2. Database</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              The script auto-creates the <Inline>ck_backup</Inline> table on resource start. No manual SQL is required. Ensure <Inline>oxmysql</Inline> is running before <Inline>flake_bodybag</Inline>.
            </p>

            <SectionH3>3. Add Items</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-1">Add the following items to your inventory configuration if you want item requirements:</p>
            <ul className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><strong className="text-white">Bodybag</strong>: Required to bag a dead player (configurable).</li>
              <li><strong className="text-white">Coffin</strong>: Required to place a bodybagged player into a coffin (configurable).</li>
              <li><strong className="text-white">Shovel</strong>: Required to bury a body at a cemetery (configurable).</li>
            </ul>

            <SectionH3>4. Configure</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Edit <Inline>config/config.lua</Inline> to match your framework, target system, and desired features.
            </p>
            <Callout type="success" title="Done">
              Restart your server. The script will auto-detect your framework and create the CK backup table on first start.
            </Callout>

            <SectionH3>File Structure</SectionH3>
            <div className="rounded-lg border border-neutral-800 bg-[#131316] px-4 py-4 my-4 overflow-x-auto">
              <pre className="text-sm font-mono leading-6">
                <span className="text-white">{'flake_bodybag/\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'client/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'client.lua'}</span><span className="text-neutral-500">{'       -- Client logic, animations, target zones\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'server/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'server.lua'}</span><span className="text-neutral-500">{'       -- Server logic, CK backup, database I/O\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'config/\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'config.lua'}</span><span className="text-neutral-500">{'       -- Main settings (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'edits.lua'}</span><span className="text-neutral-500">{'        -- Notifications and TextUI (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'dumpbury.lua'}</span><span className="text-neutral-500">{'     -- Locations and animations (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'└── '}</span><span className="text-neutral-300">{'fxmanifest.lua'}</span><span className="text-neutral-500">{'   -- Resource manifest\n'}</span>
              </pre>
            </div>
          </section>

          {/* ── Configuration ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="configuration">Configuration</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-4">All configuration files are escrow-ignored and safe to modify.</p>

            <SectionH3>Framework Settings</SectionH3>
            <DocTable
              headers={['Setting', 'Default', 'Description']}
              rows={[
                [<Inline key="s">Config.System</Inline>, <Inline key="v">&quot;ox_target&quot;</Inline>, 'Interaction mode: ox_target, qb-target, or textui'],
                [<Inline key="d">Config.Debug</Inline>, <Inline key="f">false</Inline>, 'Enable debug prints in server console'],
                [<Inline key="a">Config.AdminGroups</Inline>, 'Array', 'Groups allowed to use /ck and /unck'],
                [<Inline key="c">Config.CheckDistance</Inline>, <Inline key="n">3.0</Inline>, 'Max distance to interact with a body'],
                [<Inline key="di">Config.Distance</Inline>, <Inline key="tw">2.0</Inline>, 'Target interaction distance'],
              ]}
            />

            <SectionH3>Items</SectionH3>
            <DocTable
              headers={['Setting', 'Description']}
              rows={[
                [<Inline key="b">Config.BodyBagItem</Inline>, 'Item name, amount, remove flag for bodybags'],
                [<Inline key="c">Config.CoffinItem</Inline>, 'Item name, required flag, remove flag for coffins'],
                [<Inline key="s">Config.Shovel</Inline>, 'Item name, required flag, remove flag for burial'],
              ]}
            />

            <SectionH3>Props</SectionH3>
            <DocTable
              headers={['Setting', 'Default', 'Description']}
              rows={[
                [<Inline key="b">Config.BodyBagProp</Inline>, <Inline key="bv">&quot;xm_prop_body_bag&quot;</Inline>, 'Prop model for bodybags'],
                [<Inline key="c">Config.WeightedCoffinProp</Inline>, <Inline key="cv">&quot;prop_coffin_01&quot;</Inline>, 'Prop model for coffins'],
              ]}
            />

            <SectionH3>Locations</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Burial and dump sites are configured in <Inline>config/dumpbury.lua</Inline>. Each location supports:
            </p>
            <ul className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><Inline>coords</Inline>: <Inline>vec3(x, y, z)</Inline></li>
              <li><Inline>radius</Inline>: Zone radius for detection</li>
              <li><Inline>pedModel</Inline>: (dump only) NPC model for handoff</li>
              <li><Inline>waitTime</Inline>: (dump only) Delay before pickup</li>
              <li><Inline>label</Inline>: Display name for the location</li>
            </ul>

            <SectionH3>Discord Logging</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              All CK, bury, dump, and UnCK actions are logged to a configurable Discord webhook. Set <Inline>Config.Logs.enable</Inline> to <Inline>true</Inline> and provide your webhook URL.
            </p>
          </section>

          {/* ── Usage ────────────────────────────────────────────────── */}
          <section>
            <SectionH2 id="usage">Usage</SectionH2>

            <SectionH3>Bodybagging a Player</SectionH3>
            <ol className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-decimal pl-5">
              <li>Approach a dead player.</li>
              <li>Use your target system or press <kbd className="bg-neutral-800 border border-neutral-700 rounded px-1.5 py-0.5 text-xs text-neutral-300">E</kbd> (TextUI) to initiate bodybagging.</li>
              <li>Complete the progress-bar animation.</li>
              <li>The dead player is placed inside a bodybag prop and hidden from view.</li>
            </ol>

            <SectionH3>Placing in a Coffin</SectionH3>
            <ol className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-decimal pl-5">
              <li>Approach a bodybagged player.</li>
              <li>Select <strong className="text-white">Place in Coffin</strong> from the target menu.</li>
              <li>Complete the animation to replace the bodybag with a coffin prop.</li>
            </ol>

            <SectionH3>Burying a Body</SectionH3>
            <ol className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-decimal pl-5">
              <li>Carry or drag the bodybag to a burial site (marked on the map if blips are enabled).</li>
              <li>Use the target option or press <kbd className="bg-neutral-800 border border-neutral-700 rounded px-1.5 py-0.5 text-xs text-neutral-300">E</kbd> to begin burying.</li>
              <li>If configured, you must have a shovel in your inventory.</li>
              <li>Complete the digging animation to finish the burial.</li>
            </ol>

            <SectionH3>Dumping in the Ocean</SectionH3>
            <ol className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-decimal pl-5">
              <li>Transport the coffin to a dump pier (marked on the map if blips are enabled).</li>
              <li>Use the target option or press <kbd className="bg-neutral-800 border border-neutral-700 rounded px-1.5 py-0.5 text-xs text-neutral-300">E</kbd> to push the coffin into the water.</li>
              <li>The coffin is deleted and the player is permanently removed.</li>
            </ol>

            <Callout type="warning" title="Irreversible">
              Burial and dumping result in character deletion (or Gulag sentencing if configured). Always confirm the target before proceeding.
            </Callout>
          </section>

          {/* ── Features ─────────────────────────────────────────────── */}
          <section>
            <SectionH2 id="features">Features</SectionH2>

            <SectionH3>Character Kill (CK) System</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><strong className="text-white">Full Backup</strong>: Character data, inventory snapshot, vehicles, and metadata are saved to <Inline>ck_backup</Inline>.</li>
              <li><strong className="text-white">Safe Deletion</strong>: The player is kicked first, then character and vehicle rows are deleted from the framework tables.</li>
              <li><strong className="text-white">Discord Audit</strong>: Every CK is logged with admin name, victim name, identifiers, and timestamp.</li>
              <li><strong className="text-white">Funeral Broadcast</strong>: A breaking-news announcement is shown to all online players.</li>
            </ul>

            <SectionH3>UnCK Restoration</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li>Use <Inline>/unck</Inline> to open a searchable list of all CKed characters.</li>
              <li>Select a character and confirm restoration.</li>
              <li>Character data and vehicles are reinserted into the framework tables.</li>
              <li>The backup entry is deleted after successful restoration.</li>
            </ul>

            <SectionH3>Ambulance Compatibility</SectionH3>
            <ul className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li>Wasabi Ambulance</li>
              <li>AK47 AmbulanceJob (ESX &amp; QB)</li>
              <li>QB-AmbulanceJob (metadata &amp; state bags)</li>
              <li>Native ped death checks (fallback)</li>
            </ul>

            <SectionH3>Gulag Integration</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-4">
              If <Inline>flake_gulag</Inline> is installed and <Inline>Config.GulagScript</Inline> is enabled, burying or dumping will send the player to the gulag instead of deleting their character.
            </p>
          </section>

          {/* ── Commands ─────────────────────────────────────────────── */}
          <section>
            <SectionH2 id="commands">Commands</SectionH2>
            <DocTable
              headers={['Command', 'Access', 'Description']}
              rows={[
                [<Inline key="ck">/ck [id]</Inline>, 'Admin', "Permanently kill a player's character with full backup"],
                [<Inline key="unck">/unck [name]</Inline>, 'Admin', 'Open the CK restoration menu. Optional name filter.'],
              ]}
            />
            <Callout type="info" title="Tip">
              Command names are configurable via <Inline>Config.CKCommand</Inline> and <Inline>Config.UnCKCommand</Inline>. Chat suggestions are registered automatically.
            </Callout>
          </section>

          {/* ── Troubleshooting ──────────────────────────────────────── */}
          <section>
            <SectionH2 id="troubleshooting">Troubleshooting</SectionH2>
            <DocTable
              headers={['Issue', 'Fix']}
              rows={[
                ['Target options not showing', <span key="t">Ensure <Inline>ox_target</Inline> or <Inline>qb-target</Inline> is started and <Inline>Config.System</Inline> matches.</span>],
                ['Bodybag prop not spawning', 'Verify the prop model exists in your server build. Most use base-game props.'],
                ['CK command not working', <span key="c">Check that your player group is listed in <Inline>Config.AdminGroups</Inline>.</span>],
                ['Backup not saving', <span key="b">Ensure <Inline>oxmysql</Inline> is running and the <Inline>ck_backup</Inline> table was created.</span>],
                ['Discord logs not sending', <span key="d">Verify the webhook URL in <Inline>Config.Logs.webhook</Inline> and that <Inline>Config.Logs.enable</Inline> is <Inline>true</Inline>.</span>],
                ['Gulag not triggering', <span key="g">Ensure <Inline>flake_gulag</Inline> is started and <Inline>Config.GulagScript</Inline> is enabled.</span>],
                ['Player not detected as dead', 'Check that your ambulance script is supported or that native death checks are enabled.'],
              ]}
            />
          </section>


            <ScriptFoot slug="flake_bodybag" />
          </div>
        </main>
      <DocsOnThisPage items={ON_THIS_PAGE} />
    </div>
  );
}

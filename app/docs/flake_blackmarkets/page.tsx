import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Flake Black Markets FiveM Script Docs',
  description: 'A fully configurable black market system for FiveM with dual framework support, direct or pickup delivery, custom currencies, and per-market peds.',
  alternates: { canonical: '/docs/flake_blackmarkets' },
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
  { href: '#pickup',          label: 'Pickup System' },
  { href: '#troubleshooting', label: 'Troubleshooting' },
];

export default function FlakeBlackmarketsDocsPage() {
  return (
    <div className="flex flex-1 w-full">
      <main className="flex-1 min-w-0">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">

          <ScriptHead slug="flake_blackmarkets" text="Black markets with their own peds and currencies. Items are handed over directly or picked up at a location. Works with ESX and QB-Core." works={['ESX', 'QB-Core', 'ox_lib', 'Lua 5.4']} />
            {/* ── Overview ─────────────────────────────────────────────── */}
            <section>
            <SectionH2 id="overview">Overview</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Create multiple black market locations across the map, each with its own inventory, prices, accepted currencies, and delivery method.
            </p>

            <SectionH3>Features</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><strong className="text-white">Dual Framework</strong>: Auto-detects ESX or QB-Core.</li>
              <li><strong className="text-white">Multiple Markets</strong>: Define as many black markets as you want in config.</li>
              <li><strong className="text-white">Direct or Pickup</strong>: Per-market choice: instant delivery or delayed pickup.</li>
              <li><strong className="text-white">Custom Currencies</strong>: Accept cash, bank, black money, or any item as currency.</li>
              <li><strong className="text-white">Shop Peds</strong>: Optional NPCs at market locations with scenarios.</li>
              <li><strong className="text-white">Map Blips</strong>: Configurable blips per market.</li>
              <li><strong className="text-white">Server-Side Validation</strong>: Prices, items, and funds are validated on the server.</li>
              <li><strong className="text-white">Discord Logging</strong>: Optional webhook logging for purchases.</li>
            </ul>

            <SectionH3>Requirements</SectionH3>
            <DocTable
              headers={['Dependency', 'Purpose', 'Required']}
              rows={[
                [<Inline key="oxlib">ox_lib</Inline>, 'Callbacks, notifications', 'Yes'],
                ['ESX or QB-Core', 'Framework for players, money, items', 'Yes'],
              ]}
            />
          </section>

          {/* ── Installation ─────────────────────────────────────────── */}
          <section>
            <SectionH2 id="installation">Installation</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Place the <Inline>flake_blackmarkets</Inline> folder into your server&apos;s <Inline>resources</Inline> directory and add to <Inline>server.cfg</Inline>:
            </p>
            <CodeBlock code="ensure flake_blackmarkets" filename="server.cfg" whitespace py="py-4" my="my-4" />
            <Callout type="success" title="Done">
              Restart your server and black market blips will appear on the map.
            </Callout>

            <SectionH3>File Structure</SectionH3>
            <div className="rounded-lg border border-neutral-800 bg-[#131316] px-4 py-4 my-4 overflow-x-auto">
              <pre className="text-sm font-mono leading-6">
                <span className="text-white">{'flake_blackmarkets/\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'client/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'client.lua'}</span><span className="text-neutral-500">{'       -- Shop UI, peds, blips, pickup logic\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'server/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'server.lua'}</span><span className="text-neutral-500">{'       -- Purchase validation, money, items\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'config/\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'config.lua'}</span><span className="text-neutral-500">{'       -- Framework, settings, notifications (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'edits.lua'}</span><span className="text-neutral-500">{'        -- Notification overrides (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'sv_config.lua'}</span><span className="text-neutral-500">{'    -- Markets, items, prices, pickups (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'html/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-white">{'build/'}</span><span className="text-neutral-500">{'           -- Shop UI files\n'}</span>
                <span className="text-neutral-500">{'└── '}</span><span className="text-neutral-300">{'fxmanifest.lua'}</span><span className="text-neutral-500">{'   -- Resource manifest\n'}</span>
              </pre>
            </div>
          </section>

          {/* ── Configuration ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="configuration">Configuration</SectionH2>

            <SectionH3>Main Settings</SectionH3>
            <DocTable
              headers={['Setting', 'Default', 'Description']}
              rows={[
                [<Inline key="db">Config.Debug</Inline>, <Inline key="dbv">false</Inline>, 'Enable debug prints in console'],
                [<Inline key="dd">Config.DrawDistance</Inline>, <Inline key="ddv">25</Inline>, 'Marker draw distance'],
                [<Inline key="sz">Config.Size</Inline>, <Inline key="szv">&#123; x=0.4, y=0.4, z=0.2 &#125;</Inline>, 'Marker size'],
                [<Inline key="co">Config.Color</Inline>, <Inline key="cov">&#123; r=0, g=128, b=255 &#125;</Inline>, 'Marker RGB colour'],
                [<Inline key="ty">Config.Type</Inline>, <Inline key="tyv">2</Inline>, 'Marker type index'],
                [<Inline key="iu">Config.InventoryImgUrl</Inline>, <Inline key="iuv">ox_inventory/web/images/</Inline>, 'Path to inventory images'],
              ]}
            />

            <SectionH3>Market Configuration</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Markets are defined in <Inline>config/sv_config.lua</Inline>:
            </p>
            <CodeBlock code={`Config.BlackMarkets = {
    MyMarket = {
        Label    = "Black Market",
        SaleType = "direct",   -- "direct" or "pickup"

        Blip = {
            sprite     = 459,
            scale      = 0.8,
            colour     = 3,
            shortRange = true,
            name       = "Black Market",
        },

        Items = {
            { label = "Glock 17", item = "WEAPON_GLOCK17", price = 35000 },
        },

        Pos = {
            vector3(927.93, -1488.07, 30.49),
        },

        Currencies = {
            { name = "black_money", label = "Dirty Money" },
        },

        UsePickup = false,
        UsePed    = true,
        ShopPed   = {
            model    = "s_m_y_dealer_01",
            heading  = 180.0,
            scenario = "WORLD_HUMAN_DRUG_DEALER",
        },
        ShopLogo = "blackmarket.png",
    },
}`} whitespace py="py-4" my="my-4" />

            <SectionH3>Schema Reference</SectionH3>
            <DocTable
              headers={['Field', 'Type', 'Required', 'Description']}
              rows={[
                [<Inline key="la">Label</Inline>, 'String', 'Yes', 'Display name for the market'],
                [<Inline key="st">SaleType</Inline>, 'String', 'Yes', '"direct" (instant) or "pickup" (delayed)'],
                [<Inline key="it">Items</Inline>, 'Array', 'Yes', 'Items for sale with label, item name, and price'],
                [<Inline key="po">Pos</Inline>, 'Array', 'Yes', 'Market locations (vector3)'],
                [<Inline key="cu">Currencies</Inline>, 'Array', 'Yes', 'Accepted payment types with display labels'],
                [<Inline key="up">UsePickup</Inline>, 'Boolean', 'No', 'Enable delayed pickup for this market'],
                [<Inline key="upe">UsePed</Inline>, 'Boolean', 'No', 'Spawn an NPC at the location'],
                [<Inline key="sp">ShopPed</Inline>, 'Object', 'No', 'Ped model, heading, and scenario'],
                [<Inline key="sl">ShopLogo</Inline>, 'String', 'No', 'Image filename from html/img/'],
                [<Inline key="bl">Blip</Inline>, 'Object', 'No', 'Map blip configuration'],
              ]}
            />

            <SectionH3>Pickup Locations</SectionH3>
            <CodeBlock code={`Config.PickUpLocations = {
    [1] = {
        coords   = vector4(950.5, -203.6, 73.2, 296.1),
        pedModel = "g_m_y_mexgang_01",
        waitTime = 30,  -- seconds
        label    = "BROKEN MOTELS"
    },
}`} whitespace py="py-4" my="my-4" />

            <SectionH3>Accepted Currencies</SectionH3>
            <DocTable
              headers={['Framework', 'Currency Name', 'Description']}
              rows={[
                ['QBCore', <Inline key="qc1">cash, bank, markedbills</Inline>, 'Built-in money types'],
                ['QBCore', 'Any item name', 'Item-based currency (e.g., crypto)'],
                ['ESX', <Inline key="es1">money, bank, black_money</Inline>, 'Built-in account types'],
                ['ESX', 'Any item name', 'Item-based currency (e.g., blackdiamond)'],
              ]}
            />
          </section>

          {/* ── Usage ────────────────────────────────────────────────── */}
          <section>
            <SectionH2 id="usage">Usage</SectionH2>

            <SectionH3>Shopping Flow</SectionH3>
            <ol className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-decimal pl-5">
              <li>Approach the market marker or ped.</li>
              <li>Press <kbd className="bg-neutral-800 border border-neutral-700 rounded px-1.5 py-0.5 text-xs text-neutral-300">E</kbd> to open the shop UI.</li>
              <li>Add items to your cart.</li>
              <li>Select a payment method and confirm purchase.</li>
              <li>If the market uses Direct, items go straight to inventory.</li>
              <li>If the market uses Pickup, a blip spawns and you must wait before collecting.</li>
            </ol>

            <SectionH3>Server-Side Validation</SectionH3>
            <ul className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li>Item prices are checked against the server config. Client cannot modify them.</li>
              <li>Payment method must be in the market&apos;s accepted currency list.</li>
              <li>Player funds are verified before deducting.</li>
              <li>Invalid items are rejected and logged as potential cheating.</li>
            </ul>
          </section>

          {/* ── Pickup System ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="pickup">Pickup System</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              When <Inline>UsePickup = true</Inline> on a market, purchased items are not given immediately. Instead, the player receives a blip to a random pickup location.
            </p>

            <SectionH3>How It Works</SectionH3>
            <ol className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-4 list-decimal pl-5">
              <li>Player completes purchase.</li>
              <li>A random pickup location is selected from <Inline>Config.PickUpLocations</Inline>.</li>
              <li>A blip is created on the player&apos;s map.</li>
              <li>After <Inline>waitTime</Inline> seconds, a ped spawns and the order becomes ready.</li>
              <li>Player approaches the ped and presses <kbd className="bg-neutral-800 border border-neutral-700 rounded px-1.5 py-0.5 text-xs text-neutral-300">E</kbd> to collect items.</li>
            </ol>
            <Callout type="warning" title="Important">
              Pickup orders are stored in server memory and will be lost if the server restarts before collection. Orders are also cleared when the player disconnects.
            </Callout>
          </section>

          {/* ── Troubleshooting ──────────────────────────────────────── */}
          <section>
            <SectionH2 id="troubleshooting">Troubleshooting</SectionH2>
            <DocTable
              headers={['Issue', 'Fix']}
              rows={[
                ['Markets not appearing', 'Ensure the resource is ensured after the framework. Check console for errors.'],
                ['Images not loading', <span key="img">Verify <Inline>Config.InventoryImgUrl</Inline> matches your inventory&apos;s image directory.</span>],
                ['Purchases failing', 'Check that the currency exists in the player\'s account/inventory and the item is valid.'],
                ['Pickup not working', <span key="pu">Ensure <Inline>Config.PickUpLocations</Inline> has at least one entry and the market has <Inline>UsePickup = true</Inline>.</span>],
                ['Peds not spawning', 'Confirm the ped model exists in your server build. Most use base-game models.'],
                ['Discord logs not sending', 'Verify the webhook URL in config.lua and that logging is enabled.'],
                ['Shop UI not opening', 'Ensure ox_lib is running and the HTML build folder is intact.'],
              ]}
            />
          </section>


            <ScriptFoot slug="flake_blackmarkets" />
          </div>
        </main>
      <DocsOnThisPage items={ON_THIS_PAGE} />
    </div>
  );
}

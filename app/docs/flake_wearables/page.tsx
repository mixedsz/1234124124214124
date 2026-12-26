import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Flake Wearables FiveM Script Docs',
  description: 'A wearable accessories system for FiveM. Players equip chains, watches, bags, bulletproof vests, decals, and t-shirts through an ox_lib context menu, with full illenium-appearance integration.',
  alternates: { canonical: '/docs/flake_wearables' },
};

import { CodeBlock } from '@/components/docs-code-block';
import { Inline, Callout, SectionH2, SectionH3, DocTable } from '@/components/docs-kit';
import { ScriptFoot, ScriptHead } from '@/components/docs-page';
import { DocsOnThisPage } from '@/components/docs-on-this-page';

const ON_THIS_PAGE = [
  { href: '#overview',      label: 'Overview' },
  { href: '#installation',  label: 'Installation' },
  { href: '#configuration', label: 'Configuration' },
  { href: '#adding-items',  label: 'Adding Items' },
  { href: '#troubleshooting', label: 'Troubleshooting' },
];

export default function FlakeWearablesDocsPage() {
  return (
    <div className="flex flex-1 w-full">
      <main className="flex-1 min-w-0">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">

          <ScriptHead slug="flake_wearables" text="Players put on chains, watches, bags, vests, decals and t-shirts from an ox_lib menu. Works with illenium-appearance." works={['ESX', 'QBX', 'QB-Core', 'ox_lib', 'Lua 5.4']} />
            {/* ── Overview ─────────────────────────────────────────────── */}
            <section>
            <SectionH2 id="overview">Overview</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Flake Wearables adds equippable clothing accessories to your server. Players use an item to open a context menu, select from available presets, and the component is applied directly to their ped through illenium-appearance. Items are removed from inventory on equip and restored on unequip.
            </p>

            <SectionH3>Features</SectionH3>
            <ul className="space-y-2 text-[15px] leading-7 text-neutral-300 mb-4 list-disc pl-5">
              <li><strong className="text-white">Six Categories</strong>: Chains, Watches, Bags, Bulletproof Vests, Decals, T-Shirts.</li>
              <li><strong className="text-white">Context Menu UI</strong>: Clean ox_lib menu for browsing and equipping.</li>
              <li><strong className="text-white">Gender Support</strong>: Separate male and female drawable/texture presets.</li>
              <li><strong className="text-white">illenium-appearance</strong>: Saves and restores wearables with player outfits.</li>
              <li><strong className="text-white">Item-Based</strong>: Each wearable is a usable inventory item.</li>
              <li><strong className="text-white">Easy Presets</strong>: Add new styles by editing simple Lua tables.</li>
            </ul>

            <SectionH3>Requirements</SectionH3>
            <DocTable
              headers={['Dependency', 'Purpose', 'Required']}
              rows={[
                [<Inline key="oxl">ox_lib</Inline>, 'Callbacks, context menus, notifications', 'Yes'],
                [<Inline key="oxi">ox_inventory</Inline>, 'Item storage and usable item registration', 'Yes'],
                [<Inline key="ill">illenium-appearance</Inline>, 'Ped component application and outfit saving', 'Yes'],
                ['ESX / QBX / QB-Core', 'Framework for players and items', 'Yes'],
              ]}
            />
          </section>

          {/* ── Installation ─────────────────────────────────────────── */}
          <section>
            <SectionH2 id="installation">Installation</SectionH2>

            <SectionH3>1. Drop the Resource</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Place the <Inline>flake_wearables</Inline> folder into your server&apos;s <Inline>resources</Inline> directory and add to <Inline>server.cfg</Inline>:
            </p>
            <CodeBlock code="ensure flake_wearables" filename="server.cfg" whitespace py="py-4" my="my-4" />

            <SectionH3>2. Add Items</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Add each wearable item to your <Inline>ox_inventory/data/items.lua</Inline> (or QB inventory equivalent). Each item requires:
            </p>
            <ul className="space-y-1 text-[15px] leading-7 text-neutral-300 mb-3 list-disc pl-5">
              <li><Inline>usable = true</Inline></li>
              <li><Inline>close = true</Inline> (optional, closes inventory on use)</li>
            </ul>
            <CodeBlock code={`['chain_gold'] = {
    label  = 'Gold Chain',
    weight = 100,
    stack  = false,
    close  = true,
    usable = true,
},`} whitespace py="py-4" my="my-4" />

            <SectionH3>3. Configure</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Edit <Inline>shared.lua</Inline> to map your inventory item names to wearable categories. See the <a href="#adding-items" className="text-blue-400 hover:text-blue-300 underline">Adding Items</a> section below.
            </p>
            <Callout type="success" title="Done">
              Restart your server and players can use wearable items from their inventory.
            </Callout>

            <SectionH3>File Structure</SectionH3>
            <div className="rounded-lg border border-neutral-800 bg-[#131316] px-4 py-4 my-4 overflow-x-auto">
              <pre className="text-sm font-mono leading-6">
                <span className="text-white">{'flake_wearables/\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'wearables/\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'chains.lua'}</span><span className="text-neutral-500">{'   -- Chain presets (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'watches.lua'}</span><span className="text-neutral-500">{'  -- Watch presets (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'bag.lua'}</span><span className="text-neutral-500">{'      -- Bag presets (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'bproof.lua'}</span><span className="text-neutral-500">{'   -- Bulletproof vest presets (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   ├── '}</span><span className="text-neutral-300">{'decals.lua'}</span><span className="text-neutral-500">{'   -- Decal presets (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'tshirt.lua'}</span><span className="text-neutral-500">{'   -- T-shirt presets (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'client/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'main.lua'}</span><span className="text-neutral-500">{'     -- Menu logic, component application\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-white">{'server/\n'}</span>
                <span className="text-neutral-500">{'│   └── '}</span><span className="text-neutral-300">{'main.lua'}</span><span className="text-neutral-500">{'     -- Item registration, callbacks\n'}</span>
                <span className="text-neutral-500">{'├── '}</span><span className="text-neutral-300">{'shared.lua'}</span><span className="text-neutral-500">{'   -- Item-to-category mapping (escrow-ignored)\n'}</span>
                <span className="text-neutral-500">{'└── '}</span><span className="text-neutral-300">{'fxmanifest.lua'}</span><span className="text-neutral-500">{'  -- Resource manifest\n'}</span>
              </pre>
            </div>
          </section>

          {/* ── Configuration ────────────────────────────────────────── */}
          <section>
            <SectionH2 id="configuration">Configuration</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-4">
              All preset files and <Inline>shared.lua</Inline> are escrow-ignored and fully editable.
            </p>

            <SectionH3>Item Mapping</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              <Inline>shared.lua</Inline> maps inventory item names to wearable categories. When a player uses any item in the list, the script opens the context menu for that category.
            </p>
            <CodeBlock code={`Config.Chains = {
    Items = {
        'chain_gold',
        'chain_silver',
        'chain_diamond',
    },
}`} whitespace py="py-4" my="my-4" />

            <SectionH3>Categories</SectionH3>
            <DocTable
              headers={['Category', 'Component', 'Preset File']}
              rows={[
                ['Chains',            'Neck / Torso accessory', <Inline key="c">wearables/chains.lua</Inline>],
                ['Watches',           'Left wrist',             <Inline key="w">wearables/watches.lua</Inline>],
                ['Bags',              'Backpack / duffle',      <Inline key="b">wearables/bag.lua</Inline>],
                ['Bulletproof Vests', 'Body armour',            <Inline key="bp">wearables/bproof.lua</Inline>],
                ['Decals',            'Torso overlay',          <Inline key="d">wearables/decals.lua</Inline>],
                ['T-Shirts',          'Undershirt',             <Inline key="t">wearables/tshirt.lua</Inline>],
              ]}
            />
          </section>

          {/* ── Adding Items ─────────────────────────────────────────── */}
          <section>
            <SectionH2 id="adding-items">Adding Items</SectionH2>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Adding a new wearable style takes three steps.
            </p>

            <SectionH3>1. Add Inventory Item</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Register the item in your inventory config:
            </p>
            <CodeBlock code={`['chain_ruby'] = {
    label  = 'Ruby Chain',
    weight = 100,
    stack  = false,
    close  = true,
    usable = true,
},`} whitespace py="py-4" my="my-4" />

            <SectionH3>2. Map to Category</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Add the item name to the correct list in <Inline>shared.lua</Inline>:
            </p>
            <CodeBlock code={`Config.Chains.Items = {
    'chain_gold',
    'chain_silver',
    'chain_ruby',  -- new
}`} whitespace py="py-4" my="my-4" />

            <SectionH3>3. Add Preset</SectionH3>
            <p className="text-neutral-300 text-[15px] leading-7 mb-3">
              Open the corresponding preset file (e.g. <Inline>wearables/chains.lua</Inline>) and add the drawable data:
            </p>
            <CodeBlock code={`Config.Chains.Presets.Chains.chain_ruby = {
    male = {
        drawable = 15,
        texture  = 0,
    },
    female = {
        drawable = 15,
        texture  = 0,
    },
}`} whitespace py="py-4" my="my-4" />
            <Callout type="info" title="Finding Drawable IDs">
              Use a tool like <strong>vMenu</strong> or <strong>Menyoo</strong> to browse component drawables on your ped. Note the component index, drawable ID, and texture ID, then map them to the correct category.
            </Callout>
            <Callout type="warning" title="Gender Support">
              You can omit the <Inline>male</Inline> or <Inline>female</Inline> block if a style only exists for one gender. The script skips missing genders gracefully.
            </Callout>
          </section>

          {/* ── Troubleshooting ──────────────────────────────────────── */}
          <section>
            <SectionH2 id="troubleshooting">Troubleshooting</SectionH2>
            <DocTable
              headers={['Issue', 'Fix']}
              rows={[
                ['Item not usable', <span key="u">Ensure <Inline>usable = true</Inline> is set in your inventory item definition.</span>],
                ['Menu not opening', <span key="m">Verify the item name matches exactly in <Inline>shared.lua</Inline> and your inventory config.</span>],
                ['Component not showing', 'Double-check the drawable and texture IDs. Some drawables require a specific component slot.'],
                ['Component disappears on relog', <span key="r">Ensure <Inline>illenium-appearance</Inline> is saving outfits correctly and the player saves after equipping.</span>],
                ['Wrong component applied', 'Verify you are editing the correct preset file for the category. Chains and Decals use different component indices.'],
                ['Female drawables not working', 'Female ped models often use different drawable IDs. Test on both genders or omit unsupported blocks.'],
              ]}
            />
          </section>


            <ScriptFoot slug="flake_wearables" />
          </div>
        </main>
      <DocsOnThisPage items={ON_THIS_PAGE} />
    </div>
  );
}

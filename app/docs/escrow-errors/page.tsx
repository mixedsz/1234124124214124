import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Fix FiveM Escrow Errors',
  description: 'How to fix common Cfx.re asset escrow errors on a FiveM server, such as missing entitlements and scripts that will not start.',
  alternates: { canonical: '/docs/escrow-errors' },
};

import { DocsOnThisPage } from '@/components/docs-on-this-page';
import { ExternalLink } from 'lucide-react';
import { CodeBlock, LogBlock, AccordionItem } from '@/components/docs-code-block';
import { Callout, DocFoot, DocHead, Inline } from '@/components/docs-kit';
// ── Primitives ────────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[15px] font-semibold text-white">{children}</p>;
}

function BulletList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-2 text-sm text-neutral-400">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="text-neutral-500 flex-shrink-0 mt-0.5">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function EscrowErrorsPage() {
  return (
      <div className="flex flex-1 w-full">
        <main className="flex-1 min-w-0">
          <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">

            <DocHead title="Escrow errors" text="What the common escrow and Keymaster errors mean, and how to fix them." />

            <div className="mt-10" />
            {/* Accordions */}
            <AccordionItem id="syntax" title={`Error parsing script… syntax error near '<\\1>'`}>
              <div>
                <SectionLabel>Error Example</SectionLabel>
                <LogBlock code={`[script:flake_drug] Error parsing script @flake_drugselling/server/sv-main.lua in resource flake_drugselling: @flake_drugselling/server/sv-main.lua:1: syntax error near '<\\1>'\n[    c-scripting-core] Failed to load script server/sv-main.lua.`} />
              </div>
              <div>
                <SectionLabel>Solutions</SectionLabel>
                <BulletList items={[
                  <><strong className="text-white">You are using FileZilla and files have been corrupted during transfer</strong>. Try using an alternative FTP client such as <a href="https://winscp.net/eng/index.php" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">WinSCP</a>.</>,
                  <>You are transferring the folder to your server file by file. <strong className="text-white">You must upload the .zip file as-is</strong> and then extract it <strong className="text-white">after</strong> it has been transferred to your VPS.</>,
                  <>Your server artifact is too old. The minimum version is <Inline>7290</Inline>. Download updated artifacts <a href="https://runtime.fivem.net/artifacts/fivem/build_server_windows/master/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">here</a>.</>,
                ]} />
              </div>
            </AccordionItem>

            <AccordionItem id="verify" title="Failed to verify protected resource">
              <div>
                <SectionLabel>Error Example</SectionLabel>
                <LogBlock code="[svadhesive] Failed to verify protected resource flake_drugselling" />
              </div>
              <div>
                <SectionLabel>Solutions</SectionLabel>
                <BulletList items={[
                  'Try fully restarting your server.',
                  <>You are transferring the folder file by file. You must upload the <Inline>.zip</Inline> file as-is and extract it <strong className="text-white">after</strong> it has been transferred to your VPS.</>,
                  <>You don&apos;t have a <Inline>.fxap</Inline> file in the script folder. Try re-installing the script from your Cfx.re portal.</>,
                  <>You are using <strong className="text-white">FileZilla</strong> and files have been corrupted. Try an alternative FTP client such as <a href="https://winscp.net/eng/index.php" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">WinSCP</a>.</>,
                ]} />
              </div>
            </AccordionItem>

            <AccordionItem id="entitlement" title="You lack the required entitlement">
              <div>
                <SectionLabel>Error Example</SectionLabel>
                <LogBlock code="You lack the required entitlement to use flake_drugselling" />
              </div>

              <div>
                <SectionLabel>What does this mean?</SectionLabel>
                <p className="text-[15px] leading-7 text-neutral-300">
                  All Flake Development scripts use the FiveM escrow system, which means scripts are linked to your FiveM account, the one you used on Tebex. The script must run on a server using a <strong className="text-white">server key created by the same FiveM account</strong> you used to purchase.
                </p>
                <p className="text-[15px] leading-7 text-neutral-300 mt-2">
                  You can create a server key at <a href="https://keymaster.fivem.net/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">FiveM Keymaster</a>, then add it to your <Inline>server.cfg</Inline>:
                </p>
                <CodeBlock filename="server.cfg" code={`sv_licenseKey "your_license_key_here"`} />
              </div>

              <div>
                <SectionLabel>The script is on my friend&apos;s FiveM account</SectionLabel>
                <p className="text-[15px] leading-7 text-neutral-300 mb-3">
                  To transfer the script to another account, go to:{' '}
                  <a href="https://keymaster.fivem.net/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">FiveM Keymaster</a>
                  {' '}→ <strong className="text-white">Purchased Assets</strong> → <strong className="text-white">Transfer to another account</strong>.
                </p>
                <Callout type="danger">cfx.re only allows scripts to be transferred <strong>once</strong>. You will not be able to transfer it again after doing this.</Callout>
              </div>

              <div>
                <SectionLabel>ZAP-Hosting</SectionLabel>
                <p className="text-[15px] leading-7 text-neutral-300">
                  If you are on ZAP-Hosting, do <strong className="text-white">not</strong> enter your server key in <Inline>server.cfg</Inline>. Instead, add it directly in your ZAP control panel. Official instructions can be found{' '}
                  <a href="https://zap-hosting.com/guides/docs/en/fivem_licensekey/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">here <ExternalLink className="w-3 h-3 inline-block mb-0.5" /></a>.
                </p>
              </div>
            </AccordionItem>

            <Callout type="warning">
              Make sure you read all the instructions above <strong>very carefully</strong>. If you have tried everything and are still having issues, wait at least <strong>30 minutes</strong> after purchasing before trying again. This can sometimes fix entitlement issues. Always do a <strong>full server restart</strong> before concluding there is a problem.
            </Callout>

            <DocFoot before={{ href: '/docs', name: 'All scripts' }} />
          </div>
        </main>
        <DocsOnThisPage items={[
          { href: '#syntax', label: 'Syntax error near <\\1>' },
          { href: '#verify', label: 'Failed to verify resource' },
          { href: '#entitlement', label: 'You lack entitlement' },
        ]} />
      </div>
  );
}

// Discount codes inside Discord posts. Shared by the embed sender and the bot.
import type { MessageDraft } from '@/lib/message';

/** A code that works right now. `off` is ready to read: 20% or $5. */
export interface ActiveCode { code: string; off: string; ends?: string; note: string; holiday: boolean }

const at = (ends: string, style: string) => `<t:${Math.floor(new Date(ends).getTime() / 1000)}:${style}>`;
/** One small line with the code highlighted. */
export const codeLine = (c: ActiveCode) => `-# Use code **\`${c.code}\`** at checkout for ${c.off} off${c.ends ? `, ends ${at(c.ends, 'R')}` : ''}`;
const LINE = /\n*^-# Use code \*\*`([^`\n]+)`\*\* at checkout for [^\n]*$/m;

export const saleTitle = (c?: ActiveCode | null) => `${c ? c.off : '{{How much}}'} off right now`;
export const saleText = (c?: ActiveCode | null) => `Use code **\`${c ? c.code : '{{CODE}}'}\`** at checkout.\n\n${!c ? "Ends {{when}}, so grab what you've been looking at." : c.ends ? `Ends ${at(c.ends, 'R')}, so grab what you've been looking at.` : "Grab what you've been looking at."}`;
const SALE = /^Use code \*\*`([^`\n]+)`\*\* at checkout\.\n\n(?:Ends (?:<t:\d+:R>|\{\{when\}\}), so grab|Grab) what you've been looking at\./;

/** The code that is in the message now, or ''. */
export const codeIn = (d: MessageDraft) => d.embeds.flatMap(e => e.description.match(SALE)?.[1] ?? e.description.match(LINE)?.[1] ?? [])[0]?.replace('{{CODE}}', '') ?? '';

/** Puts a code in the message, swaps it for another one, or takes it out (null). */
export function withCode(d: MessageDraft, code: ActiveCode | null): MessageDraft {
  const sale = d.embeds.findIndex(e => SALE.test(e.description));
  if (sale >= 0) return { ...d, embeds: d.embeds.map((e, i) => (i !== sale ? e : { ...e, title: /off right now$/.test(e.title) ? saleTitle(code) : e.title, description: e.description.replace(SALE, () => saleText(code)) })) };
  const embeds = d.embeds.map(e => ({ ...e, description: e.description.replace(LINE, '') }));
  const last = embeds.at(-1);
  if (code && last) last.description = `${last.description}${last.description && '\n'}${codeLine(code)}`;
  return { ...d, embeds };
}

// Channel names in the style emoji, dot, name. Shared by the admin panel and the bot.
export const DOTS = ['・', '•', '·', '┃', '│', '-'];
/** What stands between the emoji and the name in the server already, so new channels match. */
export function usualDot(names: string[]): string {
  const count = DOTS.map(d => names.filter(n => new RegExp(`^[^\\p{L}\\p{N}]*\\p{Extended_Pictographic}[\\uFE0F\\u200D\\p{Extended_Pictographic}]*\\s*${d === '-' ? '-' : d}`, 'u').test(n)).length);
  const most = Math.max(...count);
  return most ? DOTS[count.indexOf(most)] : DOTS[0];
}
/** Text channels can't have spaces or capital letters, so this is how Discord will show it. */
export const channelSlug = (s: string) => s.toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const channelName = (emoji: string, dot: string, name: string) => `${emoji}${emoji ? dot : ''}${channelSlug(name)}`;

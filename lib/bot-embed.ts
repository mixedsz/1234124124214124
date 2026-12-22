// The "Leave a Review" message. Shared by the bot and the editor in the admin panel.
export interface BotEmbed { title: string; description: string; color: string; button: string; footer: string; image: string; logo: boolean }

export const DEFAULT_EMBED: BotEmbed = {
  title: '⭐ Leave a Review!',
  description:
    "We hugely appreciate any reviews, good or bad! If you're having a problem, please open a ticket first and let us try to solve it for you. 💙\n\n" +
    '**How it works**\n1. Press **Leave a Review** below\n2. Pick 1 to 5 stars and write your review\n3. Press **Submit** and it goes live on [flakedev.com](https://flakedev.com)',
  color: '#3b82f6',
  button: 'Leave a Review',
  footer: '',
  image: '',
  logo: true,
};

export function cleanEmbed(input: unknown): BotEmbed {
  const e = (input ?? {}) as Partial<BotEmbed>;
  const text = (v: unknown, max: number, fallback = '') => (typeof v === 'string' ? v.slice(0, max) : fallback);
  return {
    title: text(e.title, 256, DEFAULT_EMBED.title),
    // Discord refuses a completely empty embed
    description: text(e.description, 4000, DEFAULT_EMBED.description).trim() || (e.title?.trim() ? '' : DEFAULT_EMBED.description),
    color: /^#[0-9a-f]{6}$/i.test(e.color ?? '') ? e.color! : DEFAULT_EMBED.color,
    button: text(e.button, 80).trim() || DEFAULT_EMBED.button,
    footer: text(e.footer, 300),
    image: /^https:\/\/\S+$/.test(e.image ?? '') ? e.image!.slice(0, 1000) : '',
    logo: e.logo !== false,
  };
}

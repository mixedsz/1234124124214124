// Ready-made messages for the embed sender. {{...}} is a part that has to be filled in, and can't be sent by accident.
import { newEmbed, newMessage, type EmbedDraft, type MessageDraft } from '@/lib/message';

const SITE = 'https://flakedev.com';
const YOUTUBE = 'https://www.youtube.com/@flakedevelopment';
const banner = (name: string) => `${SITE}/embeds/${name}.jpg`;

export interface TemplateInfo {
  channels: { id: string; name: string }[];
  tickets?: string; // the ticket channel picked for the scripts message
  offer?: { code: string; percent: number; ends: string } | null;
}
export interface Template { key: string; name: string; hint: string; make: (info: TemplateInfo) => MessageDraft }

const message = (embed: Partial<EmbedDraft>, rest: Partial<MessageDraft> = {}): MessageDraft => ({ ...newMessage(), embeds: [{ ...newEmbed(), color: '#2f6bff', ...embed }], ...rest });
const find = ({ channels }: TemplateInfo, words: RegExp) => channels.find(c => words.test(c.name))?.id;
const ticketOf = (i: TemplateInfo) => i.tickets || find(i, /ticket/i) || find(i, /support|help/i);
const numbered = (...lines: (string | false | undefined)[]) => lines.filter(Boolean).map((l, n) => `**${n + 1}.** ${l}`).join('\n');

export const TEMPLATES: Template[] = [
  {
    key: 'welcome', name: 'Welcome', hint: 'For your welcome channel',
    make: i => {
      const rules = find(i, /rule/i), tickets = ticketOf(i), links = find(i, /useful.?links?|^\W*links?\W*$/i);
      const watch = [find(i, /announce|news|release/i), find(i, /sneak|snippet|preview|teaser/i)].filter(Boolean).map(id => `<#${id}>`).join(' and ');
      return message({
        title: 'Welcome to Flake Development',
        description: `You are in the official **Flake Development** community. We make scripts and MLOs for QBCore, Qbox and ESX servers, and we help you get them set up.

**🚀 Start Here**
${numbered(rules && `Read the rules in <#${rules}>.`, `Browse our scripts and MLOs in the [store](${SITE}/scripts).`, `Find setup guides in the [docs](${SITE}/docs).`, watch && `Watch for new releases in ${watch}.`)}

**🗺️ MLO Map**
See where our MLOs are before you buy one on the [interactive map](${SITE}/map).

**🎫 Need Help?**
Open a ticket${tickets ? ` in <#${tickets}>` : ''} and tell us which script it is. A screenshot of the error helps a lot. Please do not DM staff.

**🔗 Official Links**
[Store](${SITE}) • [Docs](${SITE}/docs) • [YouTube](${YOUTUBE})${links ? ` • all other links in <#${links}>` : ''}

For your safety, only trust links posted by staff.`,
        image: banner('welcome-2'), footer: 'We are glad to have you here.',
      });
    },
  },
  {
    key: 'links', name: 'Useful links', hint: 'All your official links',
    make: () => message({
      title: 'Flake Development links',
      description: `### 🛒 Store
Every script, with instant delivery.
[flakedev.com](${SITE})
### 📖 Docs
How to install and set up each script.
[flakedev.com/docs](${SITE}/docs)
### 🎬 YouTube
See the scripts in game before you buy.
[youtube.com/@flakedevelopment](${YOUTUBE})
### 🤖 Venym
Our Discord bot for FiveM servers.
[flakedev.com/venym](${SITE}/venym)`,
      image: banner('links'), footer: 'Someone sent you another link? Don\'t open it. Ask us in a ticket first.',
    }),
  },
  {
    key: 'soon', name: 'Coming soon', hint: 'A teaser a day or two before',
    make: () => message({
      title: 'Something new is coming',
      description: '{{One line about it, without saying the name}}\n\nWhat do you think it is? Guess below 👇',
      image: banner('soon'),
    }),
  },
  {
    key: 'sale', name: 'Sale', hint: 'Fills in your running discount',
    make: ({ offer }) => message({
      color: '#f59e0b',
      title: offer ? `${offer.percent}% off right now` : '{{How much}}% off right now',
      description: `Use code **\`${offer ? offer.code : '{{CODE}}'}\`** at checkout.\n\nEnds ${offer ? `<t:${Math.floor(new Date(offer.ends).getTime() / 1000)}:R>` : '{{when}}'}, so grab what you've been looking at.`,
      image: banner('sale'),
    }, { content: '||@everyone||', ping: true, buttons: [{ label: 'Shop scripts', url: `${SITE}/scripts` }] }),
  },
  {
    key: 'support', name: 'Get help', hint: 'For your ticket or support channel',
    make: i => {
      const tickets = ticketOf(i);
      return message({
        title: 'Need help with a script?',
        description: `Check the [docs](${SITE}/docs) first. Most setup questions are answered there.
### Still stuck?
Open a ticket${tickets ? ` in <#${tickets}>` : ''} and send us:
- The name of the script
- Your framework: QBCore, Qbox or ESX
- A screenshot of the error in your server console and in F8
### Paid but don't have it?
Look in your [Cfx.re portal](https://portal.cfx.re/) with the account you logged in with. If it isn't there, send your Tebex order number in the ticket.`,
        image: banner('support'),
      }, { buttons: [{ label: 'Open the docs', url: `${SITE}/docs` }] });
    },
  },
  {
    key: 'updates', name: 'Script updates', hint: 'To pin in your updates channel',
    make: i => {
      const tickets = ticketOf(i), links = find(i, /useful.?links?|^\W*links?\W*$/i);
      return message({
        title: 'Script Updates',
        description: `Every update to a Flake Development script or MLO is posted here.

**📦 What You Will See**
• New features and changes
• Bug fixes
• Any config or database changes you need to make

**🔄 How to Update**
Updates are free. Download the script again from your [Cfx.re portal](https://portal.cfx.re/), then follow the notes in the update. Setup guides are in the [docs](${SITE}/docs)${links ? `, and all our links are in <#${links}>` : ''}.

**🔔 Stay Notified**
Turn on notifications for this channel to know when a script you own is updated.

Found a bug after updating? Open a ticket${tickets ? ` in <#${tickets}>` : ''} and tell us which script it is.`,
        footer: 'Flake Development',
      });
    },
  },
];

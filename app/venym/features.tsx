import Link from 'next/link';
import {
  Bell, Building2, ClipboardList, Clock, Eye, Gavel, Gift, Hand, Lightbulb, Link2, type LucideIcon, MessageCircle, PanelTop, Pin, Rocket,
  ScrollText, ShieldCheck, ShoppingCart, Star, Tag, Ticket, Unlink, Users, Vote, SmilePlus,
} from 'lucide-react';

const GROUPS: [title: string, about: string, list: [Icon: LucideIcon, name: string, doc: string][]][] = [
  ['Run your city', 'What players ask about', [
    [Building2, 'City status', 'city-status'], [Bell, 'Restart alerts', 'city-status'], [ClipboardList, 'Applications', 'applications'], [ShoppingCart, 'Tebex purchases', 'tebex'], [Users, 'Gangs', 'gangs'], [Gift, 'Giveaways', 'giveaways'],
  ]],
  ['Help and protect', 'Less work for your staff', [
    [Ticket, 'Tickets', 'tickets'], [Star, 'Staff ratings', 'staff-ratings'], [Gavel, 'Moderation', 'moderation'], [Unlink, 'Link filter', 'link-filter'], [Eye, 'Status filter', 'status-filter'], [ScrollText, 'Server logs', 'server-logs'],
  ]],
  ['Welcome members', 'From joining to boosting', [
    [Hand, 'Welcome', 'welcome'], [ShieldCheck, 'Verification', 'verification'], [Tag, 'Automatic roles', 'automatic-roles'], [SmilePlus, 'Reaction roles', 'verification'], [Rocket, 'Boost messages', 'boosts-and-vanity'], [Link2, 'Vanity role', 'boosts-and-vanity'],
  ]],
  ['Post messages', 'Written once, sent for you', [
    [PanelTop, 'Embeds', 'messages'], [Clock, 'Scheduled messages', 'scheduled-messages'], [Pin, 'Sticky messages', 'sticky-messages'], [MessageCircle, 'Auto replies', 'auto-replies'], [Vote, 'Polls', 'polls-and-suggestions'], [Lightbulb, 'Suggestions', 'polls-and-suggestions'],
  ]],
];

export const Features = () => (
  <div className="v-all">{GROUPS.map(([title, about, list]) => (
    <div key={title}>
      <h3>{title}</h3><p>{about}</p>
      <ul>{list.map(([Icon, name, doc]) => <li key={name}><Link href={`/venym/docs/${doc}`}><Icon size={21} strokeWidth={2} aria-hidden="true" />{name}</Link></li>)}</ul>
    </div>
  ))}</div>
);

export const FEATURES = GROUPS.flatMap(([, , list]) => list.map(([, name]) => name));

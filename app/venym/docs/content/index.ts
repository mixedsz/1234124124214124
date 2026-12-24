import { START } from './start';
import { CITY } from './city';
import { MESSAGES } from './messages';
import { MEMBERS } from './members';
import { STAFF } from './staff';
import { REFERENCE } from './reference';

export const DOCS = [...START, ...CITY, ...MESSAGES, ...MEMBERS, ...STAFF, ...REFERENCE];
export const GROUPS = [...new Set(DOCS.map(d => d.group))].map(name => ({ name, docs: DOCS.filter(d => d.group === name) }));
export const anchor = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** What the menu needs, without the pages themselves. */
export const MENU = GROUPS.map(g => ({ name: g.name, docs: g.docs.map(d => ({ slug: d.slug, title: d.title, find: [d.title, d.about, d.find, ...d.sections.map(s => s[0])].join(' ').toLowerCase(), parts: d.sections.map(s => ({ title: s[0], to: anchor(s[0]) })) })) }));

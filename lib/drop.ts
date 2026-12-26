// The text for two or three scripts in one post. Shared by the bot and the admin panel, so both write the same.
export const MOST_SCRIPTS = 3;
export const LINE_MAX = 40; // the line under a name on the banner
export interface DropItem { name: string; page: string; price: string; mini: string }

export const dropText = (items: DropItem[]) => items.map(i => `### [${i.name}](${i.page}) ${i.price}\n${i.mini}`.trim()).join('\n');

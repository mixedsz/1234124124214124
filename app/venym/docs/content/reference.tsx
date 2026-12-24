import { Go, Note, Shot, Table, type Doc } from './parts';

const group = 'Reference';
const list = (rows: [string, string][]) => <Table head={['Command', 'What it does']} rows={rows.map(([c, t]) => [<code key="c">{c}</code>, t])} />;
export const REFERENCE: Doc[] = [
  { slug: 'bot-look', title: 'Bot look and modules', group, about: 'Give Venym your own name, colour, footer and banner in your server, and turn off the parts you do not use.', find: 'branding colour color nickname footer banner modules disable',
    intro: <><p>Make the bot’s messages match your city.</p><Shot name="look" alt="The Bot look page with a name, colour, footer and banner" /></>,
    sections: [
      ['Bot look', <><p>The name, colour, footer and banner you set here count for your server only. Messages you design yourself, such as tickets or welcome messages, keep the colour you gave them there.</p><p>The profile picture is the same in every server.</p></>],
      ['Modules', <><p>Turning a module off blocks its commands. The setup is kept, so you can turn it back on at any time.</p><Shot name="modules" alt="Switches for all modules" /></>],
    ] },
  { slug: 'commands', title: 'All commands', group, about: 'Every Venym slash command, what it does and who can use it.', find: 'slash list help',
    intro: <p>You can do nearly all of this in the panel too. In Discord, type <code>/</code> and the bot shows what a command needs. <Go to="staff-roles">Staff roles</Go> decides who counts as Admin or Owner.</p>,
    sections: [
      ['For everyone', list([['/suggestion', 'Sends in an idea'], ['/staff upvote', 'Rates a staff member up'], ['/staff downvote', 'Rates a staff member down'], ['/roles', 'Lists the roles of the server'], ['/info', 'About the bot, with a link to the panel'], ['/help', 'Explains the commands']])],
      ['For gang owners and managers', list([['/prio add', 'Gives someone a slot in your gang'], ['/prio remove', 'Takes the slot back'], ['/gang create', 'Makes a gang'], ['/gang upgrade', 'Changes the tier or slots'], ['/gang lookup', 'Shows one gang'], ['/gang list', 'Shows all gangs'], ['/gang delete', 'Deletes a gang']])],
      ['For Tebex staff', list([['/lookup', 'Shows a purchase'], ['/verify', 'Marks a purchase as delivered']])],
      ['For Admin roles', list([['/purge', 'Deletes a number of messages'], ['/role', 'Gives someone a role'], ['/embed generate, edit, template', 'Embeds'], ['/poll start, end', 'Polls'], ['/stickymessage create, status, delete', 'Sticky messages'], ['/keyword create, list, delete', 'Auto replies'], ['/strike add, remove, view', 'Gang strikes'], ['/autoroles create, list, delete', 'Join roles'], ['/autoroles whitelist, whitelist-disable', 'Temporary whitelist role'], ['/applications create, multi, delete', 'Applications'], ['/verification setup, embed', 'Verification with a button'], ['/welcome setup', 'Welcome message'], ['/booster', 'Boost message'], ['/vanityroles setup, embed', 'Vanity role'], ['/feedback setup', 'Staff ratings'], ['/fivemstatus setup', 'Live status message'], ['/restarts setup', 'Restart alerts'], ['/tebex setup', 'Tebex purchases'], ['/modules enable, disable, list', 'Turns features on and off']])],
      ['For Owner roles', list([['/ban', 'Bans someone, and can clear all their messages'], ['/nuke', 'Replaces a channel with an empty copy'], ['/mass-unban', 'Unbans everyone'], ['/status_blacklist add, del, list', 'Status filter'], ['/gangpriority setup', 'Gang manager role and log'], ['/branding name, colour, footer, banner', 'How the bot looks in your server']])],
      ['For administrators', list([['/license activate', 'Enters a license key'], ['/license status', 'Shows until when the server is active']])],
    ] },
  { slug: 'troubleshooting', title: 'Troubleshooting', group, about: 'Fixes for the most common Venym problems: the bot does not answer, roles are not given, messages are not posted or you cannot open the panel.', find: 'help error not working broken fix problem',
    intro: <p>Most problems are one of three things: no active license, the bot’s role is too low, or the bot cannot see the channel. Check those first.</p>,
    sections: [
      ['The bot does not answer', <ul><li><b>“This server has no active license.”</b> Start the <Go to="free-trial">free trial</Go> or enter a key on the <Go to="license">License</Go> page.</li><li><b>“You need Admin role, Owner role, or Administrator permission.”</b> Add your role under <Go to="staff-roles">Staff roles</Go>.</li><li><b>“This command is part of the … module which is currently disabled.”</b> Turn it on under Modules.</li><li><b>No commands when you type a slash.</b> Restart Discord. If they are still missing, open <b>Server Settings &gt; Integrations &gt; Venym</b> and check that the commands are allowed in that channel.</li></ul>],
      ['A role is not given', <><p>In Discord, open <b>Server Settings &gt; Roles</b> and drag Venym above the role it should give. Also check that Venym still has <b>Manage Roles</b>.</p><p>For verification, press <b>Give role to everyone who already clicked</b> afterwards.</p></>],
      ['A message is not posted', <p>The bot needs View Channel, Send Messages and Embed Links in that channel, and Attach Files for pictures and transcripts. In a private channel you have to add it yourself: see <Go to="permissions">Private channels</Go>.</p>],
      ['Someone cannot be timed out, kicked or banned', <p>Their highest role is above the bot’s, or they own the server. Move the Venym role up. The server owner can never be punished.</p>],
      ['You cannot open the panel', <ul><li><b>Your server is not in the list.</b> You need Administrator there, and the bot has to be in it. The owner may also have <Go to="panel-access">limited who can open the panel</Go>. If you just got Administrator, log out and in again.</li><li><b>“That login took too long.”</b> Press Log in again, and use one tab.</li><li><b>You see the wrong account.</b> The panel uses the account that is logged in at discord.com in the same browser. Switch there, then log in again.</li></ul>],
      ['Members do not get a DM', <p>They closed their DMs for your server, or blocked the bot. Nobody can change that but them. Use a channel for results and announcements that matter.</p>],
      ['Still stuck?', <><p>Come to <a href="/discord">our Discord</a> and tell us your server name, the page or command you used, and the exact text you saw. A screenshot helps.</p><Note stop>We never ask for your password, your bot token or your webhook link. Do not send them to anyone.</Note></>],
    ] },
];

import { Go, Note, Shot, Steps, Table, type Doc } from './parts';

const group = 'Start here';
export const START: Doc[] = [
  { slug: 'quick-start', title: 'Quick start', group, about: 'Add Venym to your Discord, start your free trial and set up the first features.', find: 'install setup invite add begin',
    intro: <p>You need Administrator on the Discord server you want to use it in. You do not need a key to begin: every new server can try everything free for 3 days.</p>,
    sections: [
      ['Add the bot', <>
        <Steps>
          <li>Open <a href="/venym">flakedev.com/venym</a> and press <b>Add to Discord</b>.</li>
          <li>Pick your server and press <b>Authorize</b>. Leave all the permissions ticked: each one belongs to a feature, and <Go to="permissions">this list</Go> says which.</li>
          <li>You land in the panel. If you manage more than one server, choose the right one at the top left.</li>
        </Steps></>],
      ['Switch it on', <>
        <p>Venym sends you a DM. Press <b>Activate Trial</b> and it is on. No DM? Then your DMs are closed: open <b>License</b> in the panel and press <b>Start my free trial</b> there.</p>
        <p>If you already have a key, paste it on the <b>License</b> page and press <b>Activate</b>. See <Go to="free-trial">Free trial</Go> for how the trial works.</p></>],
      ['Move the bot’s role up', <>
        <p>This is the step people skip, and it causes most problems. Discord only lets a bot give, remove or punish roles that are <b>below its own</b>.</p>
        <Steps>
          <li>In Discord, open <b>Server Settings &gt; Roles</b>.</li>
          <li>Drag the <b>Venym</b> role above every role it should give out, and above the roles of members it should be able to time out, kick or ban.</li>
        </Steps></>],
      ['What to set up first', <>
        <p>Most cities start with these five, in this order:</p>
        <Steps>
          <li><Go to="city-status">City status</Go>: connect your FiveM server, so members see who is online.</li>
          <li><Go to="verification">Verification</Go>: new members read the rules and click to get in.</li>
          <li><Go to="tickets">Tickets</Go>: one place for support, donations and reports.</li>
          <li><Go to="applications">Applications</Go>: police, EMS, staff.</li>
          <li><Go to="link-filter">Link filter</Go>: keeps adverts for other cities out.</li>
        </Steps>
        <Note>Try everything in a private channel first. Most pages show a preview while you type, and many have a <b>Save and send a test</b> button.</Note></>],
    ] },
  { slug: 'panel', title: 'Finding your way in the panel', group, about: 'How the Venym panel works: who can open it, choosing a server, finding pages and getting text and pictures into messages.', find: 'login dashboard overview website access',
    intro: <><p>Everything is set up at <a href="https://bot.flakedev.com" rel="nofollow">bot.flakedev.com</a>. You log in with Discord, so there is no extra password.</p><Shot name="overview" alt="The Overview page with the player count of the city, bot delay, license date and the list of players" /></>,
    sections: [
      ['Who can open it', <><p>Anyone with <b>Administrator</b> in your Discord server, and its owner. The panel asks Discord every time, so someone who loses Administrator loses the panel at the same moment. The owner can let in only some administrators: see <Go to="panel-access">Panel access</Go>.</p><p>Staff without Administrator cannot open it. They work with commands and buttons in Discord: see <Go to="staff-roles">Staff roles</Go>.</p></>],
      ['Finding a page', <p>Type a word in <b>Find a page</b> at the top of the menu and press Enter. <b>Add to another server</b> is at the bottom of the menu.</p>],
      ['Pictures', <p>Wherever a message can have a picture, paste a link that starts with <code>https://</code> or press <b>Upload</b>. Uploaded pictures keep working: they do not depend on another website.</p>],
      ['Previews', <p>What you see under <b>Preview</b> is how the message will look in Discord. Nothing is posted until you press the button that says so, such as <b>Post application</b> or <b>Save and update message</b>.</p>],
    ] },
  { slug: 'free-trial', title: 'Free trial', group, about: 'How the free 3 day trial of Venym works: starting it from the DM or the panel, the countdown, and what happens when it ends.', find: 'trial free test days dm activate countdown',
    intro: <><p>Every server that is new to Venym can use all features free for 3 days. There is no payment and no key.</p><Shot name="offer" alt="The License page with a button to start the free trial" /></>,
    sections: [
      ['Start it', <Steps><li>Add the bot to your server.</li><li>Venym sends a DM to the person who added it. Press <b>Activate Trial</b>.</li><li>No DM? Open the panel, go to <b>License</b> and press <b>Start my free trial</b>.</li></Steps>],
      ['The countdown', <><p>While the trial runs, the top of every page in the panel shows how much time is left. You also get a DM on the last day.</p><Shot name="trial" alt="The panel with a green bar on top: You are on the free 3 day trial, with a countdown" /></>],
      ['When it ends', <><p>Venym pauses. Your settings, tickets and messages are kept. Enter a license key and it carries on where it stopped.</p><p>If you enter a key while the trial is still running, its days start after the trial, so you lose nothing.</p></>],
      ['Who can get it', <ul><li>One trial per server. Removing the bot and adding it again does not start a new one.</li><li>One trial per person. If you or the owner of the server used it somewhere else, it is not available again.</li><li>Servers that had a license before do not get one.</li><li>Your Discord account has to be at least 14 days old.</li></ul>],
    ] },
  { slug: 'license', title: 'License keys', group, about: 'How Venym license keys work: activating, adding more time, what happens when a key runs out, and moving to another server.', find: 'renew expire trial subscription days extend',
    intro: <><p>A key switches the bot on in one server, for as long as the key lasts. All features are included in every key.</p><Shot name="license" alt="The License page showing until when the server is active, with a field to add another key" /></>,
    sections: [
      ['Get your key', <p>You see your key right after paying. To see it again, open <a href="/venym/key">Get your key</a> and enter the order number from the email Tebex sent you. It starts with <code>tbx-</code>.</p>],
      ['Activate a key', <p>Paste it on the <b>License</b> page, or use <code>/license activate</code> in your server. Only administrators can do this. A key is tied to the server it is used in.</p>],
      ['Add more time', <p>Add the next key whenever you like. Its days come after the days you still have, so adding it early costs you nothing.</p>],
      ['When it runs out', <><p>The server owner gets a DM from the bot when fewer than three days are left, and one when the license has ended.</p><p>After that the bot stays in your server but is paused: commands, buttons and automatic messages stop. <b>Your settings are kept.</b> Enter a new key and everything continues where it was.</p></>],
      ['More than one server', <p>Each server needs its own key and has its own settings. Nothing is shared between them. To move a key to another server, ask in <a href="/discord">our Discord</a>.</p>],
    ] },
  { slug: 'permissions', title: 'Permissions and roles', group, about: 'Every Discord permission Venym asks for, what it is used for, and why the bot role has to be high in the list.', find: 'administrator role order hierarchy missing access invite',
    intro: <p>Venym does not ask for Administrator. It asks for the permissions its features need, and nothing works behind your back: everything it does with them is on this page.</p>,
    sections: [
      ['Role order comes first', <><p>Having a permission is not enough. Discord also looks at the order in <b>Server Settings &gt; Roles</b>:</p><ul><li>The bot can only give and remove roles that are <b>below</b> its own role.</li><li>It can only time out, kick, ban or rename members whose <b>highest</b> role is below its own.</li><li>Nobody, including the bot, can do this to the server owner.</li></ul><p>In the panel, roles that are too high are greyed out with the note “above the bot”.</p></>],
      ['What each permission is for', <Table head={['Permission', 'Used for']} rows={[
        ['View Channels, Send Messages, Embed Links, Attach Files, Read Message History', 'Everything the bot posts, and the previews in the panel'],
        ['Manage Channels', 'Opening and closing ticket channels, locking channels, slowmode, Nuke'],
        ['Manage Roles', 'Verification, automatic roles, applications, gangs, vanity role, private ticket channels'],
        ['Manage Messages', 'Link filter, sticky messages, purge, clean up'],
        ['Manage Webhooks', 'Receiving purchases from Tebex, and keeping webhooks when a channel is nuked'],
        ['Manage Server', 'Pausing invites'],
        ['Moderate, Kick and Ban Members', 'Time outs, kicks and bans, by you or by the filters'],
        ['Manage Nicknames, Change Nickname', 'Changing a member’s nickname, and the bot’s own name in your server'],
        ['Mute, Deafen and Move Members', 'Voice buttons on the Moderation page'],
        ['View Audit Log', 'The Audit log tab under Moderation'],
        ['Mention Everyone', 'Pinging roles, for example after a restart'],
        ['Add Reactions, Use External Emojis', 'Verification, and your own emojis in messages'],
        ['Create, use and manage Threads', 'Reading and cleaning up threads and forum posts'],
      ]} />],
      ['Private channels', <p>A channel only some roles can see is also hidden from the bot, unless you let it in. Open the channel’s settings, go to <b>Permissions</b>, add the Venym role and allow View Channel, Send Messages and Embed Links. If the bot is missing something, the panel names the permission and the channel when you save.</p>],
    ] },
  { slug: 'panel-access', title: 'Panel access', group, about: 'As the owner of the Discord server, choose which admin roles or people can open and use the Venym panel.', find: 'admin roles limit owner restrict lock view manage permissions',
    intro: <><p>At first every administrator of your server can open the panel. If you do not want all of them changing things, the <b>owner</b> of the Discord server can limit it.</p><Shot name="access" alt="The Panel access page with roles and people, and a list of who can open the panel" /></>,
    sections: [
      ['Set it up', <Steps><li>Log in as the owner of the server and open <b>Panel access</b>. Nobody else sees this page.</li><li>Choose <b>Only the administrators I choose</b>.</li><li>Turn on the roles, the people, or both. On the right you see right away who gets in and who does not.</li><li>Press <b>Save panel access</b>. Everyone else is locked out from that moment, also if they are logged in.</li></Steps>],
      ['Roles or people', <><p>Choosing a role is easy, because new admins get in by themselves. But an administrator can give themselves most roles in Discord. If you want to be certain, choose people.</p><Note>Someone you choose still needs Administrator. When they lose it, they lose the panel too.</Note></>],
      ['What it does not change', <p>Commands in Discord are separate: see <Go to="staff-roles">Staff roles</Go>. The owner of the server can always open the panel and cannot be locked out.</p>],
    ] },
  { slug: 'staff-roles', title: 'Staff roles', group, about: 'Choose which Discord roles can use Venym’s staff commands without giving them Administrator.', find: 'admin owner access commands moderators',
    intro: <><p>These roles decide who can use the bot’s <b>commands</b> in Discord. They do not give access to the panel: that takes Administrator.</p><Shot name="staff" alt="The Staff roles page with owner roles and admin roles" /></>,
    sections: [
      ['Who can do what', <Table head={['Who', 'What they can use']} rows={[
        ['Administrators and Owner roles', 'Every command, including /ban, /nuke, /mass-unban and /branding'],
        ['Admin roles', 'Everyday staff commands, such as /purge, /role, /embed and /strike'],
        ['Everyone', '/suggestion, /staff upvote, /staff downvote, /roles, /info and /help'],
        ['Gang owners', '/prio, for their own gang'],
        ['The gang manager role', '/gang'],
        ['The role chosen on the Tebex store page', '/lookup and /verify'],
      ]} />],
      ['Nobody can go over your head', <><p>The bot follows the same ranks as Discord, in commands and in the panel:</p><ul><li>You can only give roles that are below your own highest role.</li><li>Roles with staff permissions can only be given by administrators.</li><li>You cannot kick, ban, time out or rename someone whose highest role is the same as yours or higher.</li></ul></>],
      ['Who sees tickets and applications', <p>That is separate, on purpose. Ticket staff are chosen on the <Go to="tickets">Tickets</Go> page. Applications are handled by everyone who can see the staff channel you send them to.</p>],
    ] },
];

import { Commands, Fill, Go, Note, Shot, Steps, Table, type Doc } from './parts';

const group = 'Staff';
export const STAFF: Doc[] = [
  { slug: 'tickets', title: 'Tickets', group, about: 'Set up Discord tickets with your own buttons, categories, staff roles and transcripts that keep the pictures.', find: 'support help report donation transcript claim close category',
    intro: <><p>Members press a button and get a private channel with your staff. When it closes, everyone keeps a transcript.</p><Shot name="tickets" alt="The ticket message editor with a preview showing three buttons" /></>,
    sections: [
      ['Set it up', <Steps>
        <li><b>Ticket message:</b> choose the channel and write what members see. They choose with buttons or with a dropdown menu.</li>
        <li><b>Buttons:</b> make one for every kind of ticket, up to 10. Support, Donations and Report a player are there to start with.</li>
        <li><b>Staff and transcripts:</b> choose the staff roles that see every ticket, and a staff-only channel for the transcripts.</li>
        <li>Press <b>Save and post message</b>. Later the same button updates the message that is already there.</li>
      </Steps>],
      ['What each button can have', <><Shot name="tickets-buttons" alt="Settings of the Support button and what the member sees" /><ul>
        <li><b>Its own category</b>, so reports and donations do not end up in one long list. Discord allows 50 channels in a category. When it is full, tickets open outside it.</li>
        <li><b>Extra staff</b>, on top of the general staff. Use this to let only management see donation tickets: leave the general staff empty and give every button its own roles.</li>
        <li><b>A channel name.</b> <code>{'{type}-{number}'}</code> becomes <code>support-0143</code>.</li>
        <li><b>A first message</b>, with up to 10 embeds. Ask for what you need there, such as a clip and a player ID, and you save a round of questions.</li>
      </ul></>],
      ['During a ticket', <><p><b>Claim</b> shows who is handling it. Other staff can still read and answer. The one who claimed it, or someone with Manage Channels, can release it.</p><p><b>Close</b> asks for confirmation, with or without a reason. You choose whether members can close their own ticket. The panel lists everything that is open under <b>Open tickets</b>.</p><Shot name="tickets-open" alt="A list of two open tickets with who opened them and who claimed them" /></>],
      ['Transcripts', <p>The transcript is one file that opens in any browser, with the whole conversation and the pictures inside it. It goes to your transcript channel, and the member gets a copy in a DM. It is not kept on our side, so without a transcript channel the member has the only copy.</p>],
      ['If something is off', <><h4>Staff cannot see a ticket</h4><p>Their role is not in <b>General staff</b> or in the extra staff of that button. Changes count for new tickets, not for ones that are already open.</p><h4>“You already have an open ticket”</h4><p>Members can have one open ticket at a time. Change this under <b>Staff and transcripts</b>.</p><h4>The buttons do nothing</h4><p>Look at <Go to="license">License</Go>: without an active license the bot does not open tickets.</p></>],
      ['Words you can use', <Fill list={[['{member}', 'A mention of the member'], ['{member.name}', 'Their name'], ['{server}', 'The name of your server'], ['{type}', 'The text of the button'], ['{number}', 'The ticket number, such as 0143']]} />],
    ] },
  { slug: 'moderation', title: 'Moderation', group, about: 'Warn, time out, kick, ban and clear messages from one page, lock channels, and lock down your whole Discord during a raid.', find: 'ban kick timeout warn mute purge lockdown raid audit log slowmode unban nuke clear',
    intro: <><p>Everything about one person on one page: their roles, warnings and messages in every channel, with the actions beside it.</p><Shot name="moderation" alt="The Moderation page of a member with warnings, timeout, kick and ban" /></>,
    sections: [
      ['One member', <><p>Search a name or paste a user ID. This also works for people who already left. Write a <b>reason</b> once: it is used in the audit log and in the DM they get.</p><Table head={['Action', 'Good to know']} rows={[
        ['Warn', 'Saved with the member. You see all warnings here and when they apply for something.'],
        ['Time out', 'From one minute to 28 days, which is Discord’s limit.'],
        ['Kick', 'They can come back with an invite.'],
        ['Ban', 'Can also remove their messages of the last 7 days, or every message they ever sent.'],
        ['Clear messages', 'Deletes everything they ever wrote, without a ban. Discord makes the bot do old messages one at a time, so this can take a while. You see the progress and can stop it.'],
      ]} /></>],
      ['One channel', <p>Under <b>Channel</b> you lock it, set slowmode, or clean up: search the newest messages for links, invites, pictures or a word, look at the result, and delete only what you selected.</p>],
      ['During a raid', <Steps><li>Open <b>Whole server</b> and press <b>Lock every channel</b>.</li><li>Press <b>Pause all invites</b>, so nobody new gets in. This needs Community to be on in your Discord settings.</li><li>Paste the IDs of the accounts under <b>Ban many users at once</b>, up to 200 at a time.</li><li>Press <b>End lockdown</b>. Every channel gets back the permissions it had before.</li></Steps>],
      ['Nuke a channel', <><p>Replaces a channel with an empty copy: same name, place, permissions and webhooks, no messages. Settings of the bot that used the old channel move along.</p><Note stop>The messages, threads and pins are gone for good. If only a few messages are bad, use the clean up on the channel page.</Note></>],
      ['Commands', <Commands list={[['/ban', 'Bans someone and removes their messages'], ['/purge', 'Deletes a number of messages'], ['/nuke', 'Replaces a channel with an empty copy'], ['/role', 'Gives someone a role'], ['/roles', 'Lists every role'], ['/mass-unban', 'Unbans everyone. There is no way back: Discord keeps no copy of the list.']]} />],
    ] },
  { slug: 'link-filter', title: 'Link filter', group, about: 'Remove links and invites to other servers automatically, allow the sites you want, and set warnings, timeouts or bans per offence.', find: 'automod links invites advertising block spam allow whitelist discord.gg punishment',
    intro: <><p>Removes every link you did not allow. It also finds links written without https://, spaced out like “discord . gg / city”, or added later by editing a message.</p><Shot name="links" alt="The link filter with allowed sites and a preview of the notice" /></>,
    sections: [
      ['Set it up', <Steps>
        <li>Turn on the sites you want under <b>Allowed links</b>. GIFs and files hosted by Discord are on from the start.</li>
        <li>Add your own store under <b>Other websites you allow</b>. <code>youtube.com</code> allows the whole site, <code>discord.gg/partner</code> only that one invite.</li>
        <li>Choose who can send any link: admins, certain roles, certain channels, or everyone inside tickets.</li>
        <li>Set the <b>Punishment</b>, step by step.</li>
        <li>Choose a log channel and press <b>Save link filter</b>.</li>
        <li>Paste a few links under <b>Try a message</b> to see what would happen. Nothing is sent.</li>
      </Steps>],
      ['Punishment steps', <><p>The first link gets the first step, the second link the next one. The last step is used for every link after that. It starts like this:</p><Table head={['Link', 'What happens']} rows={[['1st', 'A warning'], ['2nd', 'Timeout of 10 minutes'], ['3rd and later', 'Timeout of 1 hour']]} /><p>Several links sent within a few seconds count as one. Someone who behaves for 30 days starts from zero, and you can change that number. <b>Start over</b> in the list resets one person.</p></>],
      ['What the member sees', <p>A short notice in the channel that disappears again. The button <b>See your punishment</b> tells them, and only them, what happened and what the next step is. You can also show it openly, or only send a DM.</p>],
      ['Admins and the filter', <p>With <b>Admins and owners</b> turned off, their links are removed too, but they are never punished. To test the filter, use an account without staff roles.</p>],
    ] },
  { slug: 'status-filter', title: 'Status filter', group, about: 'Act on members who advertise other servers in their Discord status: kick, ban or give them a role.', find: 'custom status blacklist advertising',
    intro: <><p>Watches the custom status of your members, for example for invites to other cities.</p><Shot name="statusfilter" alt="The status filter with two texts and what happens" /></>,
    sections: [
      ['Set it up', <><Steps><li>Write the text to look for, such as <code>discord.gg/othercity</code>.</li><li>Choose what happens: kick, ban, or give a role.</li><li>Press <b>Add</b>.</li></Steps><Note stop>This counts for staff too, if the bot’s role is above theirs. Use a whole invite rather than a short word: “rp” would match half your members.</Note></>],
      ['A softer way', <p>Choose <b>Give them a role</b> and make a role that can only see one channel. Members can fix their status and ask to be let back in.</p>],
      ['Commands', <Commands list={[['/status_blacklist add, del, list', 'The same from Discord']]} />],
    ] },
  { slug: 'server-logs', title: 'Server logs', group, about: 'Log deleted and edited messages, joins, bans, role changes and more to a staff channel.', find: 'audit deleted messages edited joins log channel',
    intro: <><p>Keeps a record of what happens in your server, in a channel only staff can see.</p><Shot name="logs" alt="The server logs page with a list of what can be logged" /></>,
    sections: [
      ['Set it up', <><Steps><li>Choose a staff-only channel. The panel warns you if everyone can see it.</li><li>Tick what you want to log and turn on <b>Write server logs</b>.</li><li>Press <b>Save logs</b>.</li></Steps><p>In a big server, leave voice channels and nicknames off. They make a lot of noise.</p></>],
      ['What you can log', <ul><li>Deleted and edited messages</li><li>Members joining and leaving</li><li>Bans and unbans</li><li>Role and nickname changes</li><li>Voice channels</li><li>Channels created and deleted</li></ul>],
      ['Deleted messages without text', <p>Discord does not tell a bot what was in a deleted message. The text is only shown for messages that were sent while the bot was running.</p>],
    ] },
  { slug: 'staff-ratings', title: 'Staff ratings', group, about: 'Let members rate your staff with a reason, shown on one wall and logged for management.', find: 'feedback upvote downvote reviews staff wall',
    intro: <><p>Members rate the staff who helped them, with a reason. You see who does well and who gets complaints.</p><Shot name="feedback" alt="The staff ratings page with ratings for two staff members" /></>,
    sections: [
      ['Set it up', <Steps><li>Choose your staff role. Only people with this role can be rated.</li><li>Choose the channel where the ratings are shown, and optionally a private channel that gets every rating with its reason.</li><li>Press <b>Save</b>.</li></Steps>],
      ['How it counts', <p>Every member has one rating per staff member. Rating someone again replaces the old one, and nobody can rate themselves. In the panel, open a name to read the latest reasons, or press <b>Reset ratings</b>.</p>],
      ['Commands', <Commands list={[['/staff upvote', 'For everyone: a good rating, with a reason'], ['/staff downvote', 'For everyone: a bad rating, with a reason'], ['/feedback setup', 'Sets the role and channels from Discord']]} />],
    ] },
];

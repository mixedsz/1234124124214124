import { Commands, Go, Note, Shot, Steps, type Doc } from './parts';

const group = 'City';
export const CITY: Doc[] = [
  { slug: 'city-status', title: 'City status and restarts', group, about: 'Show the live player count of your FiveM server in Discord and ping a role when it comes back after a restart.', find: 'fivem player count online offline server status restart ping cfx connect',
    intro: <><p>The bot keeps one message up to date with your player count, and can ping a role when the city is back after a restart. You find it under <b>FiveM server</b>.</p><Shot name="fivem" alt="The FiveM server page with the server link, status channel, restart channel and the list of players" /></>,
    sections: [
      ['Set it up', <Steps>
        <li>Find your join link: open your server in the FiveM server list and copy its link. It looks like <code>cfx.re/join/abc123</code>. The last part is your code.</li>
        <li>Paste the link or the code and press <b>Test connection</b>. You should see your server name and player count.</li>
        <li>Choose a channel under <b>Live status message in</b>. Use a channel where members cannot write, so the message stays in view.</li>
        <li>Choose a channel under <b>Restart alerts in</b> and a role to ping. A separate role is best, so only people who want it get the ping.</li>
        <li>Press <b>Save FiveM settings</b>. The status message is posted straight away.</li>
      </Steps>],
      ['How often it updates', <p>Every 20 seconds. If you delete the message, the bot posts a new one. A restart alert is sent once, when the server was really down and answers again.</p>],
      ['If something is off', <>
        <h4>“FiveM does not know a server with the code…”</h4><p>The code is wrong, or your server has never been on the FiveM server list. Check the link by opening it in your browser.</p>
        <h4>The count works, but there are no player names</h4><p>The names come from your game server itself. If a firewall or proxy hides its address, the bot only has the number from the FiveM list.</p>
        <h4>It says offline while players are inside</h4><p>FiveM’s own list can be a few minutes behind right after a start. If it stays like this, press <b>Test connection</b> and read what it says.</p></>],
      ['Commands', <Commands list={[['/fivemstatus setup', 'Posts the live status message in a channel'], ['/restarts setup', 'Sets the channel, link and role for restart alerts']]} />],
    ] },
  { slug: 'tebex', title: 'Tebex purchases', group, about: 'See purchases from your Tebex store in Discord and let staff check a transaction ID before they hand something over.', find: 'store donations payment chargeback transaction verify lookup webhook',
    intro: <><p>Purchases from your store appear in a staff channel and in the panel. When someone opens a donation ticket, staff can look up the transaction ID instead of trusting a screenshot.</p><Shot name="tebex" alt="The Tebex store page with settings, the steps for the Tebex dashboard and a list of purchases" /></>,
    sections: [
      ['Set it up', <><Steps>
        <li>Open <b>Tebex store</b>, choose a staff-only channel and press <b>Save Tebex settings</b>.</li>
        <li>Press <b>Copy webhook link</b>.</li>
        <li>In your Tebex dashboard, open the Discord notifications of your webstore and paste the link.</li>
        <li>Copy the two templates from the panel into Tebex, one for payments and one for chargebacks. Paste them <b>exactly as they are</b>: the bot reads the buyer and package from that text.</li>
      </Steps><Note stop>Keep the webhook link private. Anyone who has it can post in that channel.</Note></>],
      ['Handing something over', <Steps>
        <li>Ask the buyer for their transaction ID. It is in the email from Tebex and starts with <code>tbx-</code>.</li>
        <li>Use <code>/lookup</code> to see the buyer, package and price.</li>
        <li>Give them what they bought, then use <code>/verify</code> or press <b>Mark delivered</b> in the panel. The next person can see it was already handled.</li>
      </Steps>],
      ['Commands', <><Commands list={[['/lookup', 'Shows a purchase by its transaction ID'], ['/verify', 'Marks a purchase as delivered'], ['/tebex setup', 'Sets the channel and the role from Discord']]} /><p><code>/lookup</code> and <code>/verify</code> work for members with Manage Messages and for the role you choose on the page.</p></>],
    ] },
  { slug: 'gangs', title: 'Gangs', group, about: 'Keep track of gangs in your FiveM city: members, slots, tier roles and strikes, with owners managing their own members.', find: 'priority prio strike slots owner tier faction',
    intro: <><p>Every gang has an owner, a number of slots, a role its members get, and a list of strikes. The owner fills the slots, so staff do not have to.</p><Shot name="gangs" alt="The Gangs page with a form for a new gang, settings and two example gangs" /></>,
    sections: [
      ['Set it up', <Steps>
        <li>Choose the <b>role that manages gangs</b> and a channel for the log, then press <b>Save settings</b>.</li>
        <li>Under <b>New gang</b>, fill in the name, slots, owner and the tier role, then press <b>Create gang</b>.</li>
        <li>Tell the owner they can add people with <code>/prio add</code>.</li>
      </Steps>],
      ['Tiers', <p>The tier role is a normal Discord role. Use it for anything that depends on a role, such as queue priority or access to a channel. When you change a gang’s tier, its members get the new role and lose the old one.</p>],
      ['Strikes', <p>Open a gang in the list to give a strike with a reason or to remove one. The bot counts them; what happens at three strikes is up to you.</p>],
      ['Commands', <Commands list={[['/prio add', 'For gang owners: gives someone a slot in their gang'], ['/prio remove', 'For gang owners: takes the slot back'], ['/gang create, upgrade, lookup, list, delete', 'For the gang manager role'], ['/strike add, remove, view', 'For Admin roles'], ['/gangpriority setup', 'Sets the manager role and the log channel']]} />],
    ] },
];

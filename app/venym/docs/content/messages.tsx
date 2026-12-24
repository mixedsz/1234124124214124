import { Commands, Fill, Go, Note, Shot, Steps, type Doc } from './parts';

const group = 'Messages';
export const MESSAGES: Doc[] = [
  { slug: 'messages', title: 'Messages and embeds', group, about: 'Write Discord messages and embeds with Venym, edit them later, add link buttons and save them as templates.', find: 'announcement embed builder edit template button post',
    intro: <><p>Rules, announcements, info channels: write them here and the bot posts them. Because the bot is the author, any administrator can change them later.</p><Shot name="messages" alt="The message editor with an embed for a car meet and its preview" /></>,
    sections: [
      ['Send a message', <Steps><li>Choose the channel at the top.</li><li>Write in <b>Message text</b>, in the embed, or both. A message can have up to 10 embeds.</li><li>Use <b>Insert channel</b> and <b>Insert role</b> below the text to mention them without looking up an ID.</li><li>Press <b>Send message</b>, or <b>Schedule</b> to send it <Go to="scheduled-messages">later</Go>.</li></Steps>],
      ['Pinging people', <p>Mentions only notify people when you tick <b>Let mentions in this message notify people</b>. Without it, <code>@everyone</code> is shown but nobody’s phone goes off.</p>],
      ['Change a message that is already posted', <><p>Scroll down to <b>In this channel</b>, find the message and press <b>Edit</b>. Or right-click it in Discord, choose <b>Copy Message Link</b>, paste the link at the top and press <b>Open message</b>.</p><Note>This works for messages the bot sent. Discord does not let a bot change what someone else wrote, but you can press <b>Copy to editor</b> and post it again as the bot.</Note></>],
      ['Buttons and templates', <><p><b>Link buttons</b> open a website, such as your store or rules. For buttons that open a ticket or an application, use <Go to="tickets">Tickets</Go> and <Go to="applications">Applications</Go>.</p><p><b>Save as template</b> keeps a message for next time, for example your event announcement.</p></>],
      ['Commands', <Commands list={[['/embed generate', 'Makes an embed from Discord'], ['/embed edit', 'Changes an embed of the bot'], ['/embed template', 'Starts from a ready-made one']]} />],
    ] },
  { slug: 'scheduled-messages', title: 'Scheduled messages', group, about: 'Post restart warnings, event reminders and weekly announcements in Discord automatically, once or on repeat.', find: 'timer repeat daily weekly automatic restart warning later',
    intro: <><p>For anything you post at a set time: restart warnings, weekly events, the start of a sale.</p><Shot name="schedule" alt="Three scheduled messages: a nightly restart warning, a weekly car meet and a store sale" /></>,
    sections: [
      ['Schedule one', <Steps><li>Press <b>Write a message to schedule</b> and write it like any other message.</li><li>Press <b>Schedule</b> and choose the channel, the first time, and how often: once, every few hours, every day or every week.</li><li>Tick <b>Delete the previous one first</b> for messages that repeat, so the channel does not fill up.</li></Steps>],
      ['Which time is used', <p>You enter times in your own time zone. To change a schedule later, use <b>Change time</b> or <b>Edit message</b>. <b>Send now</b> posts it once and leaves the schedule as it is.</p>],
      ['When a message was not sent', <p>The reason is shown in red under its name. Usually the channel was deleted, or the bot is not allowed to write there.</p>],
    ] },
  { slug: 'sticky-messages', title: 'Sticky messages', group, about: 'Keep one message at the bottom of a Discord channel, whatever members write.', find: 'pin bottom stick rules reminder',
    intro: <><p>A sticky message is always the last one in its channel. Good for short reminders: “clips only”, “open a ticket, do not DM staff”.</p><Shot name="sticky" alt="The sticky message editor with a preview" /></>,
    sections: [
      ['Set it up', <Steps><li>Choose the channel, and whether you want an embed, plain text or both.</li><li>Write it and press <b>Stick it</b>.</li></Steps>],
      ['Good to know', <ul><li>A channel can have one sticky message.</li><li><b>Pause</b> takes it out of the channel and keeps your text. <b>Delete</b> removes both.</li><li>It moves down about a second after someone writes. In a busy channel it waits a little longer, six seconds at most.</li></ul>],
      ['Commands', <Commands list={[['/stickymessage create', 'Makes one from Discord'], ['/stickymessage status', 'Pauses it or turns it on'], ['/stickymessage delete', 'Removes it']]} />],
    ] },
  { slug: 'auto-replies', title: 'Auto replies', group, about: 'Let Venym answer common questions such as !ip, !rules and !store by itself.', find: 'keyword trigger custom command !ip',
    intro: <><p>When a message starts with a word you chose, the bot answers. Good ones for a city are <code>!ip</code>, <code>!rules</code>, <code>!store</code> and <code>!apply</code>.</p><Shot name="keywords" alt="An auto reply for !ip with its preview" /></>,
    sections: [
      ['Set it up', <Steps><li>Fill in the word under <b>When a message starts with</b>. Use one word, without spaces.</li><li>Write the answer. It can have a picture and a footer.</li><li>Press <b>Add reply</b>. It works right away.</li></Steps>],
      ['Tip', <p>Start the word with a <code>!</code>. Without it, a normal sentence that happens to start with “rules” gets an answer too. Capitals make no difference.</p>],
      ['Commands', <Commands list={[['/keyword create', 'Adds a reply'], ['/keyword list', 'Shows all of them'], ['/keyword delete', 'Removes one']]} />],
    ] },
  { slug: 'polls-and-suggestions', title: 'Polls and suggestions', group, about: 'Post Discord polls and collect member suggestions with votes in one channel.', find: 'vote poll suggestion idea feedback',
    intro: <><p>Ask your members something with a poll, or let them bring their own ideas with <code>/suggestion</code>.</p><Shot name="polls" alt="A new poll about which gang block to rework first, with suggestion settings beside it" /></>,
    sections: [
      ['Post a poll', <Steps><li>Choose a channel, write the question and 2 to 10 answers.</li><li>Choose how long it runs, from one hour to two weeks.</li><li>Press <b>Post poll</b>. The votes show live at the bottom of the page, and you can end the poll early.</li></Steps>],
      ['Suggestions', <p>Choose the channel under <b>Send all suggestions to</b>. Members type <code>/suggestion</code> anywhere, their idea is posted in that channel, and others vote on it with two buttons. If you choose no channel, it is posted where they typed the command.</p>],
      ['Commands', <Commands list={[['/suggestion', 'For everyone: sends in an idea'], ['/poll start', 'Makes a poll from Discord'], ['/poll end', 'Ends a poll made with /poll start']]} />],
    ] },
  { slug: 'giveaways', title: 'Giveaways', group, about: 'Run Discord giveaways with an Enter button, automatic winners, role requirements and rerolls.', find: 'prize winner reroll raffle enter',
    intro: <><p>Members press <b>Enter</b>, the bot counts, draws the winners when the time is up and mentions them.</p><Shot name="giveaways" alt="A new giveaway for a gang starter pack with its preview, and the running giveaways below" /></>,
    sections: [
      ['Start one', <Steps><li>Choose the channel and write the prize.</li><li>Set the number of winners, up to 20, and how long it runs, from one minute to 60 days.</li><li>Under <b>More options</b> you can add details, a picture, and a role that is needed to enter.</li><li>Press <b>Start giveaway</b>.</li></Steps>],
      ['While it runs', <p>Pressing <b>Enter</b> a second time takes someone out again. <b>End now</b> draws the winners right away. <b>Delete</b> removes the giveaway and nobody wins.</p>],
      ['A winner does not respond', <p>Open the giveaway in the list and press <b>Draw another winner</b>.</p>],
    ] },
];

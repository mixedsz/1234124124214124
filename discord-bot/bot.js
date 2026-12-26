// Optional always-on helper for the review bot.
//
// The bot itself runs inside the website (lib/discord.ts). A website can't watch a channel
// every second or show a bot as online, so this small program does those two things:
//   - deletes anything typed in the reviews channel instantly, then has the website explain
//     to that person how to leave a review
//   - shows the bot as online
//
// Needs DISCORD_BOT_TOKEN and WEBSITE_URL. The channel comes from the admin panel.
require('./env');

const http = require('http');
const { createHash } = require('crypto');
const { Client, Events, GatewayIntentBits, ActivityType } = require('discord.js');

const TOKEN = process.env.DISCORD_BOT_TOKEN;
const WEBSITE = (process.env.WEBSITE_URL || 'https://flakedev.com').replace(/\/$/, '');
if (!TOKEN) { console.error('DISCORD_BOT_TOKEN is missing.'); process.exit(1); }

const headers = { 'Content-Type': 'application/json', 'x-helper-key': createHash('sha256').update(`helper:${TOKEN}`).digest('hex') };
const api = async (method, body) => {
  const res = await fetch(`${WEBSITE}/api/discord/helper`, { method, headers, body: body && JSON.stringify(body) });
  if (!res.ok) throw new Error(`Website answered HTTP ${res.status}`);
  return res.json();
};

let settings = { channelId: null, ownerId: null };
const refresh = () => api('GET').then(s => { settings = s; }).catch(err => console.error('Could not load settings:', err.message));

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });

client.once(Events.ClientReady, async () => {
  client.user.setActivity('flakedev.com', { type: ActivityType.Watching });
  await refresh();
  setInterval(refresh, 60_000);
  console.log(`${client.user.tag} is online.`);
});

const told = new Map(); // so ten quick messages lead to one explanation, not ten

client.on(Events.MessageCreate, async message => {
  if (message.channelId !== settings.channelId || message.author.bot || message.system || message.author.id === settings.ownerId) return;
  try {
    await message.delete();
    if (Date.now() - (told.get(message.author.id) ?? 0) < 60_000) return;
    told.set(message.author.id, Date.now());
    const { messageId } = await api('POST', { userId: message.author.id, username: message.author.username });
    // Their DMs are closed, so it was explained in the channel: tidy that up
    if (messageId) setTimeout(() => message.channel.messages.delete(messageId).catch(() => {}), 30_000);
  } catch (err) {
    console.error('Could not handle a message:', err.message);
  }
});

client.on(Events.Error, err => console.error('Discord:', err.message));
process.on('unhandledRejection', err => console.error('Unhandled:', err));

// Hosts like Render check that a web port is open
http.createServer((_, res) => res.end('OK')).listen(process.env.PORT || 3000);
client.login(TOKEN);

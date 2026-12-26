# Always-on helper (optional)

The review bot runs inside the website and is managed at `/admin` under **Discord bot**. This helper
is only needed for two things a website can't do:

- delete messages typed in the reviews channel **instantly**
- show the bot as **online**

With "Lock this channel" switched on in the admin panel, only server admins can type there anyway.

## Run it

1. Put it on any host that runs Node.js 18+ around the clock, with this folder as the root.
2. Set `DISCORD_BOT_TOKEN` (the same as in Vercel) and `WEBSITE_URL` (`https://flakedev.com`).
3. Run `npm install`, then `npm start`.

It needs no commands or channel IDs. Those come from the admin panel.

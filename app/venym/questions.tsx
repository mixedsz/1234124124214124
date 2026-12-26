export type Question = [question: string, answer: string];
export const FAQ: Question[] = [
  ['What happens when the trial ends?', 'Venym pauses in your server. Nothing is deleted: your tickets, applications, messages and settings are saved. Add a license and it carries on where it stopped.'],
  ['Can I get a second trial?', 'No. There is one free trial per server and per person. Removing the bot and adding it again does not start a new one.'],
  ['Do I have to install anything on my FiveM server?', 'No. Venym only works in Discord and reads the public player count of your server, so it works with QBCore, Qbox, ESX and any other framework.'],
  ['Can every admin change my settings?', 'Only if you want that. As the owner of the Discord server you choose which admin roles, or which people, can open the panel.'],
  ['Does the bot need Administrator?', 'No. It asks only for the permissions its features use, and the documentation says what each one is for.'],
  ['Can I use one license for two servers?', 'Each server needs its own license. If you move to a new Discord server, ask us and we move your license with the time it has left.'],
];
/** The ones people ask before they pay. */
export const BUYING: Question[] = [
  ['When do I get my key?', 'Right after paying. It shows on your screen, and you can open it again with the order number from the email Tebex sends you.'],
  ['When does my time start?', 'When you enter the key in your server, not when you buy it. If you still have days left, the new ones are added after them.'],
  ['What happens when my license runs out?', 'Venym pauses in your server and tells the owner in a DM. Your settings are kept, and it carries on when you add a new key.'],
  ...FAQ.filter(([q]) => /two servers|install anything/.test(q)),
];
export const Questions = ({ list }: { list: Question[] }) => (
  <section className="v-section v-faq">
    <h2>Questions</h2>
    <div>{list.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
  </section>
);

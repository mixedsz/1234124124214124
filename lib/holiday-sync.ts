import 'server-only';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { discord } from '@/lib/discord';
import { createCoupon, createGiftCard, deleteCoupon } from '@/lib/tebex-admin';
import {
  cleanSettings, currentOccurrence, endMoment, findHoliday, HolidayPublic, HolidayRecord, HolidayRecords, HolidaySettings,
} from '@/lib/holidays';

const SETTINGS = 'config/holidays.json';
const RECORDS = 'config/holiday-records.json';
export const HOLIDAY_FILES = [SETTINGS, RECORDS];

export const readHolidaySettings = async () => cleanSettings(await readJson(SETTINGS));
export const readHolidayRecords = async () => (await readJson<HolidayRecords>(RECORDS)) ?? {};
export const writeHolidaySettings = (s: HolidaySettings) => writeJson(SETTINGS, s);

export async function publicHoliday(): Promise<HolidayPublic | null> {
  const settings = cleanSettings(await cachedJson(SETTINGS).catch(() => null));
  if (settings.mode === 'off') return null;
  const now = currentOccurrence();
  const running = now && settings.holidays[now.holiday.id].enabled ? now : null;
  const holiday = settings.mode === 'auto' ? running?.holiday : findHoliday(settings.mode);
  if (!holiday) return null;

  // Codes follow the calendar even when a different look is picked
  const record = running && settings.popup ? (await cachedJson<HolidayRecords>(RECORDS).catch(() => null))?.[running.key] : undefined;
  return {
    id: holiday.id,
    message: settings.holidays[(record?.code ? running!.holiday : holiday).id].message,
    decorations: settings.decorations,
    offer: record?.code && record.percent ? { key: running!.key, code: record.code, percent: record.percent, ends: endMoment(running!).toISOString() } : null,
  };
}

/** The holiday code that works right now, also when the website's popup is switched off. */
export async function activeOffer(): Promise<{ code: string; percent: number; ends: string } | null> {
  const settings = cleanSettings(await cachedJson(SETTINGS));
  const now = currentOccurrence();
  if (!now || settings.mode === 'off' || !settings.holidays[now.holiday.id].enabled) return null;
  const record = (await cachedJson<HolidayRecords>(RECORDS))?.[now.key];
  return record?.code && record.percent ? { code: record.code, percent: record.percent, ends: endMoment(now).toISOString() } : null;
}

/**
 * Creates the discount code and gift cards for the holiday that is on right now, and posts
 * them in Discord. Safe to run any number of times. Runs daily and after saving settings.
 */
export async function syncHoliday(): Promise<HolidayRecord | null> {
  const now = currentOccurrence();
  if (!now) return null;
  const settings = await readHolidaySettings();
  if (settings.mode === 'off' || !settings.holidays[now.holiday.id].enabled) return null;

  const choice = settings.holidays[now.holiday.id];
  const records = await readHolidayRecords();
  const before = records[now.key];
  if (!before && !choice.discount && !(choice.giftAmount && choice.giftCount)) return null;
  const record: HolidayRecord = { ...before };
  const save = () => writeJson(RECORDS, { ...records, [now.key]: record });
  const expires = endMoment(now);
  const problems: string[] = [];

  // Discount code. A changed percentage replaces the old code.
  if ((record.percent ?? 0) !== choice.discount) {
    try {
      if (record.couponId) await deleteCoupon(record.couponId);
      delete record.code; delete record.couponId; delete record.percent;
      if (choice.discount) {
        const coupon = await createCoupon({ code: now.code, type: 'percentage', value: choice.discount, expires, note: `${now.holiday.name} (automatic)` });
        Object.assign(record, { code: now.code, couponId: coupon.id, percent: choice.discount });
      }
    } catch (err) {
      problems.push(`Discount code: ${(err as Error).message}`);
    }
    await save();
  }

  const post = (title: string, description: string) => discord('POST', `/channels/${settings.channelId}/messages`, {
    embeds: [{
      color: parseInt(now.holiday.colors[0].slice(1), 16),
      title, description,
      footer: { text: 'flakedev.com' },
    }],
  });
  const endsText = `<t:${Math.floor(expires.getTime() / 1000)}:D>`;

  if (record.code && settings.channelId && !record.codePosted) {
    record.codePosted = true;
    await save(); // before posting, so a crash can never post it twice
    try {
      await post(choice.message, `**${record.percent}% off** at [flakedev.com](https://flakedev.com/scripts) with the code\n\`\`\`${record.code}\`\`\`Ends ${endsText}.`);
    } catch (err) {
      record.codePosted = false;
      problems.push(`Discord post: ${(err as Error).message}`);
    }
  }

  // Gift cards are worth money: made once per holiday, and only when there is somewhere to post them
  if (choice.giftAmount && choice.giftCount && settings.channelId && !record.giftsMade) {
    record.giftsMade = true;
    record.giftCodes = [];
    await save();
    try {
      let currency = 'USD';
      for (let i = 0; i < choice.giftCount; i++) {
        const card = await createGiftCard(choice.giftAmount, `${now.holiday.name} giveaway (automatic)`);
        record.giftCodes.push(card.code);
        currency = card.balance?.currency || currency;
      }
      const worth = new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(choice.giftAmount);
      await post(`${choice.message} Free gift cards`, `First come, first served. Each one is worth **${worth}** at [flakedev.com](https://flakedev.com/scripts).\n\`\`\`${record.giftCodes.join('\n')}\`\`\``);
    } catch (err) {
      problems.push(`Gift cards: ${(err as Error).message}${record.giftCodes.length ? ' The codes made so far are listed here.' : ''}`);
    }
  }

  record.problem = problems.join(' ') || undefined;
  if (JSON.stringify(record) !== JSON.stringify(before)) await save();
  return record;
}

/** For the admin panel: what is saved now, without a listing. */
export const viewHolidays = async () => ({ settings: cleanSettings(await cachedJson(SETTINGS)), records: (await cachedJson<HolidayRecords>(RECORDS)) ?? {} });

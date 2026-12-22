// Shared by the website, the admin panel and the daily job.

export type Falling = 'snow' | 'confetti' | 'hearts' | 'clovers' | 'eggs' | 'stars' | 'leaves' | 'bats';

export interface Holiday {
  id: string;
  name: string;
  /** Used for the discount code: XMAS + 26 */
  code: string;
  message: string;
  falling: Falling;
  colors: string[];
  /** First and last day, as YYYY-MM-DD */
  dates: (year: number) => [string, string];
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const day = (year: number, month: number, date: number) => ymd(new Date(Date.UTC(year, month - 1, date)));
const shift = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return ymd(d); };

function thanksgiving(year: number) {
  const first = new Date(Date.UTC(year, 10, 1)).getUTCDay();
  return day(year, 11, 1 + ((4 - first + 7) % 7) + 21);
}

function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 19 * l) / 433);
  const month = Math.floor((h + l - 7 * m + 90) / 25);
  return day(y, month, (h + l - 7 * m + 33 * month + 19) % 32);
}

export const HOLIDAYS: Holiday[] = [
  { id: 'newyear', name: 'New Year', code: 'NEWYEAR', message: 'Happy New Year!', falling: 'confetti', colors: ['#facc15', '#60a5fa', '#f8fafc'], dates: y => [day(y, 12, 27), day(y + 1, 1, 3)] },
  { id: 'valentines', name: "Valentine's Day", code: 'LOVE', message: "Happy Valentine's Day!", falling: 'hearts', colors: ['#f472b6', '#ef4444', '#fecdd3'], dates: y => [day(y, 2, 8), day(y, 2, 15)] },
  { id: 'stpatricks', name: "St. Patrick's Day", code: 'LUCKY', message: "Happy St. Patrick's Day!", falling: 'clovers', colors: ['#22c55e', '#86efac', '#facc15'], dates: y => [day(y, 3, 14), day(y, 3, 18)] },
  { id: 'easter', name: 'Easter', code: 'EASTER', message: 'Happy Easter!', falling: 'eggs', colors: ['#f9a8d4', '#93c5fd', '#fde68a', '#86efac'], dates: y => [shift(easter(y), -6), shift(easter(y), 1)] },
  { id: 'july4', name: 'Fourth of July', code: 'FREEDOM', message: 'Happy Fourth of July!', falling: 'stars', colors: ['#ef4444', '#f8fafc', '#3b82f6'], dates: y => [day(y, 7, 1), day(y, 7, 6)] },
  { id: 'halloween', name: 'Halloween', code: 'SPOOKY', message: 'Happy Halloween!', falling: 'bats', colors: ['#f97316', '#a855f7', '#22c55e'], dates: y => [day(y, 10, 20), day(y, 11, 1)] },
  { id: 'thanksgiving', name: 'Thanksgiving', code: 'THANKS', message: 'Happy Thanksgiving!', falling: 'leaves', colors: ['#f97316', '#eab308', '#b45309'], dates: y => [shift(thanksgiving(y), -4), thanksgiving(y)] },
  { id: 'blackfriday', name: 'Black Friday', code: 'BLACKFRIDAY', message: 'The Black Friday sale is on!', falling: 'confetti', colors: ['#3b82f6', '#f8fafc', '#facc15'], dates: y => [shift(thanksgiving(y), 1), shift(thanksgiving(y), 4)] },
  { id: 'christmas', name: 'Christmas', code: 'XMAS', message: 'Merry Christmas!', falling: 'snow', colors: ['#ef4444', '#22c55e', '#facc15', '#60a5fa'], dates: y => [day(y, 12, 1), day(y, 12, 26)] },
];

export const findHoliday = (id: string) => HOLIDAYS.find(h => h.id === id);

export const todayInNewYork = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);

export interface Occurrence { holiday: Holiday; start: string; end: string; key: string; code: string }

function occurrence(holiday: Holiday, year: number): Occurrence {
  const [start, end] = holiday.dates(year);
  // New Year starts in December, so name it after the year it ends in
  return { holiday, start, end, key: `${holiday.id}-${end.slice(0, 4)}`, code: `${holiday.code}${end.slice(2, 4)}` };
}

export function currentOccurrence(today = todayInNewYork()): Occurrence | null {
  const year = Number(today.slice(0, 4));
  for (const h of HOLIDAYS) for (const y of [year - 1, year]) {
    const o = occurrence(h, y);
    if (o.start <= today && today <= o.end) return o;
  }
  return null;
}

/** This one if it is on now, otherwise the next one coming up */
export function nextOccurrence(h: Holiday, today = todayInNewYork()): Occurrence {
  const year = Number(today.slice(0, 4));
  return [year - 1, year, year + 1].map(y => occurrence(h, y)).find(o => o.end >= today)!;
}

/** Midnight in New York at the end of the last day */
export function endMoment(o: Occurrence): Date {
  const next = shift(o.end, 1);
  const noon = new Date(`${next}T12:00:00Z`);
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(noon));
  return new Date(`${next}T0${12 - hour}:00:00Z`);
}

// ── Settings ──────────────────────────────────────────────────────────────────

export interface HolidayChoice {
  enabled: boolean;
  message: string;
  /** Percent off. 0 = no code */
  discount: number;
  giftAmount: number;
  giftCount: number;
}

export interface HolidaySettings {
  /** 'auto' follows the calendar, 'off' hides everything, or a holiday id to always show its look */
  mode: string;
  decorations: boolean;
  popup: boolean;
  /** Discord channel for codes and gift cards. Empty = don't post */
  channelId: string;
  holidays: Record<string, HolidayChoice>;
}

const number = (v: unknown, max: number) => Math.min(max, Math.max(0, Math.round(Number(v) || 0)));

/** Fills in anything missing. Discounts and gift cards cost money, so they start switched off. */
export function cleanSettings(input: unknown): HolidaySettings {
  const s = (input ?? {}) as Partial<HolidaySettings>;
  return {
    mode: s.mode === 'off' || (s.mode && findHoliday(s.mode)) ? s.mode : 'auto',
    decorations: s.decorations !== false,
    popup: s.popup !== false,
    channelId: /^\d{17,20}$/.test(s.channelId ?? '') ? s.channelId! : '',
    holidays: Object.fromEntries(HOLIDAYS.map(h => {
      const c = s.holidays?.[h.id];
      return [h.id, {
        enabled: c?.enabled !== false,
        message: String(c?.message || h.message).slice(0, 120),
        discount: number(c?.discount, 90),
        giftAmount: number(c?.giftAmount, 100),
        giftCount: number(c?.giftCount, 10),
      }];
    })),
  };
}

/** What was already created for a holiday, so nothing is ever made or posted twice */
export interface HolidayRecord {
  code?: string;
  couponId?: number;
  percent?: number;
  codePosted?: boolean;
  giftsMade?: boolean;
  giftCodes?: string[];
  problem?: string;
}
export type HolidayRecords = Record<string, HolidayRecord>;

/** What visitors' browsers receive */
export interface HolidayPublic {
  id: string;
  message: string;
  decorations: boolean;
  offer: { key: string; code: string; percent: number; ends: string } | null;
}

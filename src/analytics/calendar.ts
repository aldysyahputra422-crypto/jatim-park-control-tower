export type Category = 'lebaran' | 'nataru' | 'nasional' | 'cuti' | 'sekolah' | 'ramadan' | 'biasa';

export const CATEGORY_PRIORITY: Category[] = ['lebaran', 'nataru', 'nasional', 'cuti', 'sekolah', 'ramadan', 'biasa'];

export const CATEGORY_LABEL: Record<Category, string> = {
  lebaran: 'Lebaran',
  nataru: 'Nataru',
  nasional: 'Libur nasional',
  cuti: 'Cuti bersama',
  sekolah: 'Libur sekolah',
  ramadan: 'Ramadan',
  biasa: 'Hari biasa',
};

const Y = '2023-';

/** S10: SKB libur nasional 2023 beserta perubahan. */
export const NATIONAL_HOLIDAYS_2023: Record<string, string> = {
  [Y + '01-01']: 'Tahun Baru Masehi',
  [Y + '01-22']: 'Tahun Baru Imlek',
  [Y + '02-18']: 'Isra Mikraj',
  [Y + '03-22']: 'Hari Suci Nyepi',
  [Y + '04-07']: 'Wafat Isa Almasih',
  [Y + '04-22']: 'Idul Fitri',
  [Y + '04-23']: 'Idul Fitri',
  [Y + '05-01']: 'Hari Buruh',
  [Y + '05-18']: 'Kenaikan Isa Almasih',
  [Y + '06-01']: 'Hari Lahir Pancasila',
  [Y + '06-04']: 'Hari Raya Waisak',
  [Y + '06-29']: 'Idul Adha',
  [Y + '07-19']: 'Tahun Baru Islam',
  [Y + '08-17']: 'Hari Kemerdekaan',
  [Y + '09-28']: 'Maulid Nabi',
  [Y + '12-25']: 'Natal',
};

/** S10: cuti bersama 2023, termasuk perubahan Idul Adha (28 dan 30 Juni). */
export const CUTI_BERSAMA_2023: Record<string, string> = {
  [Y + '01-23']: 'Imlek',
  [Y + '03-23']: 'Nyepi',
  [Y + '04-19']: 'Idul Fitri',
  [Y + '04-20']: 'Idul Fitri',
  [Y + '04-21']: 'Idul Fitri',
  [Y + '04-24']: 'Idul Fitri',
  [Y + '04-25']: 'Idul Fitri',
  [Y + '06-02']: 'Waisak',
  [Y + '06-28']: 'Idul Adha',
  [Y + '06-30']: 'Idul Adha',
  [Y + '12-26']: 'Natal',
};

export const WINDOWS = {
  lebaran: [[Y + '04-19', Y + '04-25']],
  nataru: [
    [Y + '01-01', Y + '01-01'],
    [Y + '12-22', Y + '12-31'],
  ],
  /** S11; 17–29 Apr berstatus perkiraan. */
  sekolah: [
    [Y + '01-01', Y + '01-01'],
    [Y + '04-17', Y + '04-29'],
    [Y + '06-26', Y + '07-15'],
    [Y + '12-22', Y + '12-30'],
  ],
  ramadan: [[Y + '03-23', Y + '04-20']],
} as const;

const inWindows = (iso: string, w: readonly (readonly [string, string])[]) => w.some(([a, b]) => iso >= a && iso <= b);

export function dayOfWeek(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isWeekend(iso: string): boolean {
  const d = dayOfWeek(iso);
  return d === 0 || d === 6;
}

/** Exactly one category per day, by priority (spec 4.1.2). */
export function categoryOf(iso: string): Category {
  return calendarCategories(iso)[0];
}

/** Every original calendar category of a day, in priority order ("kategori kalender asli"). */
export function calendarCategories(iso: string): Category[] {
  const c: Category[] = [];
  if (inWindows(iso, WINDOWS.lebaran)) c.push('lebaran');
  if (inWindows(iso, WINDOWS.nataru)) c.push('nataru');
  if (iso in NATIONAL_HOLIDAYS_2023) c.push('nasional');
  if (iso in CUTI_BERSAMA_2023) c.push('cuti');
  if (inWindows(iso, WINDOWS.sekolah)) c.push('sekolah');
  if (inWindows(iso, WINDOWS.ramadan)) c.push('ramadan');
  return c.length ? c : ['biasa'];
}

/** Every calendar tag a day carries before the priority rule picks one. */
export function rawTags(iso: string): string[] {
  const t: string[] = [];
  if (inWindows(iso, WINDOWS.lebaran)) t.push('Lebaran');
  if (inWindows(iso, WINDOWS.nataru)) t.push('Nataru');
  if (iso in NATIONAL_HOLIDAYS_2023) t.push(`Libur nasional: ${NATIONAL_HOLIDAYS_2023[iso]}`);
  if (iso in CUTI_BERSAMA_2023) t.push(`Cuti bersama: ${CUTI_BERSAMA_2023[iso]}`);
  if (inWindows(iso, WINDOWS.sekolah)) t.push('Libur sekolah');
  if (inWindows(iso, WINDOWS.ramadan)) t.push('Ramadan');
  return t;
}

export function daysOf2023(): string[] {
  const out: string[] = [];
  for (let t = Date.UTC(2023, 0, 1); t <= Date.UTC(2023, 11, 31); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

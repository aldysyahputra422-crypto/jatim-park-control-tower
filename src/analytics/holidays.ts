/** Official national holidays and cuti bersama 2026–2027 (SKB 3 Menteri), used for the forward-looking calendar. */
export interface Holiday {
  date: string;
  name: string;
  kind: 'nasional' | 'cuti';
  source: 'S17' | 'S18';
}

const N = (date: string, name: string, source: 'S17' | 'S18'): Holiday => ({ date, name, kind: 'nasional', source });
const C = (date: string, name: string, source: 'S17' | 'S18'): Holiday => ({ date, name, kind: 'cuti', source });

export const HOLIDAYS: Holiday[] = [
  N('2026-01-01', 'Tahun Baru Masehi', 'S17'),
  N('2026-01-16', 'Isra Mikraj', 'S17'),
  C('2026-02-16', 'Cuti bersama Imlek', 'S17'),
  N('2026-02-17', 'Tahun Baru Imlek', 'S17'),
  C('2026-03-18', 'Cuti bersama Nyepi', 'S17'),
  N('2026-03-19', 'Hari Suci Nyepi', 'S17'),
  C('2026-03-20', 'Cuti bersama Idul Fitri', 'S17'),
  N('2026-03-21', 'Idul Fitri', 'S17'),
  N('2026-03-22', 'Idul Fitri', 'S17'),
  C('2026-03-23', 'Cuti bersama Idul Fitri', 'S17'),
  C('2026-03-24', 'Cuti bersama Idul Fitri', 'S17'),
  N('2026-04-03', 'Wafat Yesus Kristus', 'S17'),
  N('2026-04-05', 'Paskah', 'S17'),
  N('2026-05-01', 'Hari Buruh', 'S17'),
  N('2026-05-14', 'Kenaikan Yesus Kristus', 'S17'),
  C('2026-05-15', 'Cuti bersama Kenaikan', 'S17'),
  N('2026-05-27', 'Idul Adha', 'S17'),
  C('2026-05-28', 'Cuti bersama Idul Adha', 'S17'),
  N('2026-05-31', 'Waisak', 'S17'),
  N('2026-06-01', 'Hari Lahir Pancasila', 'S17'),
  N('2026-06-16', '1 Muharam', 'S17'),
  N('2026-08-17', 'Hari Kemerdekaan', 'S17'),
  N('2026-08-25', 'Maulid Nabi', 'S17'),
  C('2026-12-24', 'Cuti bersama Natal', 'S17'),
  N('2026-12-25', 'Natal', 'S17'),
  N('2027-01-01', 'Tahun Baru Masehi', 'S18'),
  N('2027-01-05', 'Isra Mikraj', 'S18'),
  C('2027-02-05', 'Cuti bersama Imlek', 'S18'),
  N('2027-02-06', 'Tahun Baru Imlek', 'S18'),
  N('2027-03-08', 'Hari Suci Nyepi', 'S18'),
  C('2027-03-09', 'Cuti bersama Idul Fitri', 'S18'),
  N('2027-03-10', 'Idul Fitri', 'S18'),
  N('2027-03-11', 'Idul Fitri', 'S18'),
  C('2027-03-12', 'Cuti bersama Idul Fitri', 'S18'),
  C('2027-03-15', 'Cuti bersama Idul Fitri', 'S18'),
  C('2027-03-25', 'Cuti bersama Wafat Yesus Kristus', 'S18'),
  N('2027-03-26', 'Wafat Yesus Kristus', 'S18'),
  N('2027-03-28', 'Paskah', 'S18'),
  N('2027-05-01', 'Hari Buruh', 'S18'),
  N('2027-05-06', 'Kenaikan Yesus Kristus', 'S18'),
  N('2027-05-17', 'Idul Adha', 'S18'),
  C('2027-05-18', 'Cuti bersama Idul Adha', 'S18'),
  C('2027-05-19', 'Cuti bersama Waisak', 'S18'),
  N('2027-05-20', 'Waisak', 'S18'),
  N('2027-06-01', 'Hari Lahir Pancasila', 'S18'),
  N('2027-06-06', '1 Muharam', 'S18'),
  N('2027-08-15', 'Maulid Nabi', 'S18'),
  N('2027-08-17', 'Hari Kemerdekaan', 'S18'),
  C('2027-12-24', 'Cuti bersama Natal', 'S18'),
  N('2027-12-25', 'Natal', 'S18'),
  N('2027-12-26', 'Isra Mikraj', 'S18'),
];

/** Calendar date in Kota Batu (WIB, UTC+7, no DST), independent of the viewer's device time zone. */
export function localISO(d: Date): string {
  return new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function upcomingHolidays(today: string, n = 5): Holiday[] {
  return HOLIDAYS.filter((h) => h.date >= today).slice(0, n);
}

export function daysUntil(today: string, date: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** Weekend-adjacent holidays create long weekends; demand-relevant context, not a demand forecast. */
export function isLongWeekend(date: string): boolean {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return dow === 1 || dow === 5;
}

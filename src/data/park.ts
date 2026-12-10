import profiles from './profiles.json';

export type ZoneId = 'A' | 'B' | 'C' | 'D';
export type RideKind = 'outdoor' | 'indoor';
export type ProxyName = keyof typeof profiles.rides;
export type DayType = 'weekday' | 'weekend';

export interface Zone {
  id: ZoneId;
  name: string;
  short: string;
}

export interface Ride {
  id: string;
  name: string;
  zone: ZoneId;
  kind: RideKind;
  proxy: ProxyName;
  /** Share of in-park demand heading to this ride (Asumsi). Sums to 1. */
  weight: number;
  /** Position on the 1000 x 600 schematic, traced from the official 2022 zone map. */
  x: number;
  y: number;
  /** Not on the 2022 official map; position is an estimate. */
  approx?: boolean;
  /** Number on the official 2022 map, if present. */
  mapNo?: number;
}

export const ZONES: Record<ZoneId, Zone> = {
  A: { id: 'A', name: 'Zona A · Thrill', short: 'Thrill' },
  B: { id: 'B', name: 'Zona B · Air & Panorama', short: 'Air' },
  C: { id: 'C', name: 'Zona C · Edukasi', short: 'Edukasi' },
  D: { id: 'D', name: 'Zona D · Museum Tubuh', short: 'Museum' },
};

export const RIDES: Ride[] = [
  { id: 'superman', name: 'Superman Coaster', zone: 'A', kind: 'outdoor', proxy: 'Superman Ride', weight: 0.18, x: 885, y: 225, mapNo: 56 },
  { id: 'gatotkaca', name: 'Gatot Kaca Coaster', zone: 'A', kind: 'outdoor', proxy: 'Inverted Coaster', weight: 0.14, x: 760, y: 95, approx: true },
  { id: 'himalaya', name: 'Himalaya Coaster', zone: 'A', kind: 'outdoor', proxy: 'Roller Coaster', weight: 0.14, x: 690, y: 200, approx: true },
  { id: 'waterboom', name: 'Waterboom', zone: 'B', kind: 'outdoor', proxy: 'Water Ride', weight: 0.16, x: 545, y: 175, mapNo: 33 },
  { id: 'skyride', name: 'Sky Ride', zone: 'B', kind: 'outdoor', proxy: 'Skyway', weight: 0.08, x: 420, y: 250, mapNo: 36 },
  { id: 'science', name: 'Science Center', zone: 'C', kind: 'indoor', proxy: 'Haunted House', weight: 0.12, x: 200, y: 470, mapNo: 6 },
  { id: 'galeri', name: 'Galeri Etnik', zone: 'C', kind: 'indoor', proxy: 'Oz Theatre', weight: 0.06, x: 330, y: 385, mapNo: 1 },
  { id: 'museumtubuh', name: 'Museum Tubuh', zone: 'D', kind: 'indoor', proxy: 'Haunted House', weight: 0.12, x: 905, y: 500, approx: true },
];

export const FOOD_COURT = { x: 560, y: 310, name: 'Food Court' };
export const ENTRANCE = { x: 420, y: 470, name: 'Gerbang' };

export type TicketId = 'jp1mt' | 'jp1ma' | 'terusan3';

export interface Ticket {
  id: TicketId;
  name: string;
  short: string;
  price: Record<DayType, number>;
}

/** Terverifikasi: Kompas.com 6 Agustus 2026, mengutip laman resmi Jawa Timur Park. */
export const TICKETS: Ticket[] = [
  { id: 'jp1mt', name: 'Jatim Park 1 + Museum Tubuh', short: 'JP1 + Museum Tubuh', price: { weekday: 115_000, weekend: 125_000 } },
  { id: 'jp1ma', name: 'Jatim Park 1 + Museum Angkut', short: 'JP1 + Museum Angkut', price: { weekday: 150_000, weekend: 170_000 } },
  { id: 'terusan3', name: 'JP1 + Museum Angkut + Museum Tubuh', short: 'Terusan 3 tempat', price: { weekday: 180_000, weekend: 200_000 } },
];

export const PRICE_SOURCE = {
  label: 'Kompas.com, 6 Agu 2026 (mengutip jtp.id)',
  url: 'https://travel.kompas.com/read/2026/08/06/140000227/berlibur-ke-jatim-park-1-malang-simak-harga-tiket-dan-wahananya-',
};

/** Terverifikasi: jtp.id/jatimpark1 dan peta zona resmi. */
export const OPEN_MIN = 8 * 60 + 30;
export const SLOT_MIN = 15;
export const SLOTS = 32;

export const BMKG_ADM4 = '35.79.01.1004';

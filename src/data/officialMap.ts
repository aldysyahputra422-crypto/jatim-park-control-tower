/**
 * Pins traced by hand from the official Jatim Park 1 visitor map (jtp.id/jatimpark1, user-supplied copy),
 * cropped to 900×660 px. Coordinates are % of the crop. Positions are illustrative, not surveyed.
 */
export const OFFICIAL_MAP = {
  src: '/media/jtp1-official-map.webp',
  w: 900,
  h: 660,
  credit: 'Peta © Jatim Park Group · jtp.id',
} as const;

export interface MapPin {
  no: number;
  x: number;
  y: number;
}

export const RIDE_PINS: Record<string, MapPin> = {
  gatotkaca: { no: 56, x: 81.6, y: 34.7 },
  himalaya: { no: 59, x: 58.0, y: 50.9 },
  waterboom: { no: 36, x: 61.1, y: 32.4 },
  skyride: { no: 35, x: 32.6, y: 35.0 },
  science: { no: 7, x: 19.6, y: 73.9 },
  galeri: { no: 1, x: 36.2, y: 58.2 },
};

/** Rides modelled by the dashboard that have no pin on the current official map. */
export const OFF_MAP: Record<string, string> = {
  superman: 'tidak ada di peta resmi terbaru',
  museumtubuh: 'gedung terpisah · shuttle',
};

export const LANDMARKS = [
  { id: 'gate', label: 'Pintu masuk', x: 37.4, y: 75.0 },
  { id: 'fc', label: 'Food court', x: 47.8, y: 41.2 },
] as const;

export interface Photo {
  src: string;
  alt: string;
  credit: string;
  url: string;
}

const CC = (file: string, alt: string, src: string): Photo => ({
  src,
  alt,
  credit: 'Foto: Indonesiagood · CC BY 4.0 · Wikimedia Commons',
  url: `https://commons.wikimedia.org/wiki/File:${file}`,
});

export const PARK_PHOTO = CC('Pemandangan_Jawa_Timur_Park_1_Dari_Jauh.jpg', 'Plaza depan Jawa Timur Park 1', '/media/jtp1-kawasan.webp');

/** Only photos whose subject is unambiguous; rides without one fall back to the map pin. */
export const RIDE_PHOTOS: Record<string, Photo> = {
  science: CC('Galeri_Ilmu_Pengetahuan_-_Pintu_Masuk.jpg', 'Pintu masuk Galeri Ilmu Pengetahuan (Science Center)', '/media/science-center.webp'),
  galeri: CC('Galeri_Budaya_Nusantara_-_Rumah_Adat_Minang.jpg', 'Rumah adat Minang di Galeri Budaya Nusantara', '/media/galeri-etnik.webp'),
  museumtubuh: CC('The_Bagong_Adventure_Museum_Tubuh.jpg', 'Gedung The Bagong Adventure Museum Tubuh', '/media/museum-tubuh.webp'),
  waterboom: CC('Kolam_Renang_Jawa_Timur_Park_1_Bagian_Atas-1.jpg', 'Area kolam Zona B (bukan foto perosotan Waterboom)', '/media/kolam-zona-b.webp'),
};

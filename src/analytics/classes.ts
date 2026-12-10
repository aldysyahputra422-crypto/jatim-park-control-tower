export type DataClass = 'Observasi' | 'Konteks termodelkan' | 'Prakiraan' | 'Proksi' | 'Asumsi' | 'Simulasi' | 'Pending';
export type Grade = 'A' | 'B' | 'C' | 'D';

export interface Provenance {
  cls: DataClass;
  grade?: Grade;
  reconstructed?: boolean;
  /** Source registry ids (S01, J2, ...). */
  sources?: string[];
  /** Indicator registry ids (V1, R2, ...). */
  indicators?: string[];
}

export const CLASS_ORDER: DataClass[] = ['Observasi', 'Konteks termodelkan', 'Prakiraan', 'Proksi', 'Asumsi', 'Simulasi', 'Pending'];

export const CLASS_INFO: Record<DataClass, { code: string; label: string; definition: string; not: string }> = {
  Observasi: {
    code: 'O',
    label: 'Observasi',
    definition: 'Data historis atau publik yang merujuk langsung ke Jatim Park 1, atau fakta resmi untuk tanggalnya.',
    not: '–',
  },
  'Konteks termodelkan': {
    code: 'K',
    label: 'Konteks termodelkan',
    definition: 'Keluaran model fisik untuk lokasi Batu, misalnya reanalysis ERA5.',
    not: 'Pengamatan stasiun di JTP1.',
  },
  Prakiraan: {
    code: 'F',
    label: 'Prakiraan',
    definition: 'Prakiraan resmi ke depan, misalnya BMKG 3-jam.',
    not: 'Kondisi yang sudah terjadi.',
  },
  Proksi: {
    code: 'P',
    label: 'Proksi eksternal',
    definition: 'Data taman lain (PortAventura World, Tivoli Gardens) atau temuan penelitian di lokasi lain.',
    not: 'Antrean, utilisasi, downtime, atau efek cuaca aktual JTP1.',
  },
  Asumsi: {
    code: 'A',
    label: 'Asumsi',
    definition: 'Parameter tanpa observasi aktual, dengan default dan rentang sensitivitas.',
    not: 'Fakta.',
  },
  Simulasi: {
    code: 'S',
    label: 'Simulasi',
    definition: 'Keluaran rumus dari kombinasi kelas lain.',
    not: 'Pengukuran aktual.',
  },
  Pending: {
    code: '–',
    label: 'Pending',
    definition: 'Indikator tanpa sumber memadai.',
    not: 'Angka apa pun.',
  },
};

export function provenanceLabel(p: Provenance): string {
  const parts: string[] = [CLASS_INFO[p.cls].label];
  if (p.grade) parts.push(p.grade);
  if (p.reconstructed) parts.push('terekonstruksi');
  return parts.join(' · ');
}

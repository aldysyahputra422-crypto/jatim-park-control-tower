export interface CsvColumn<T> {
  key: string;
  label: string;
  value: (row: T) => string | number | null | undefined;
}

function cell(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV with a provenance header (lines starting with #) and a per-row data class column. */
export function toCsv<T>(rows: T[], cols: CsvColumn<T>[], meta: string[], rowClass: (row: T) => string): string {
  const head = meta.map((m) => `# ${m.replace(/\n/g, ' ')}`);
  const header = [...cols.map((c) => c.label), 'kelas_data'].map(cell).join(',');
  const body = rows.map((r) => [...cols.map((c) => c.value(r)), rowClass(r)].map(cell).join(','));
  return [...head, header, ...body].join('\n') + '\n';
}

export function download(name: string, text: string) {
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

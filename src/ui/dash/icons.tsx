const P: Record<string, string> = {
  ringkasan: 'M4 13h6V4H4zm10 7h6V4h-6zM4 20h6v-5H4z',
  pengunjung: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6M2 20c0-3 3-5 6-5s6 2 6 5m2-5c3 0 6 2 6 5',
  wahana: 'M3 20c2-9 6-14 9-14s7 5 9 14M7 20c1-5 3-8 5-8s4 3 5 8M12 6V3',
  revenue: 'M4 18l5-6 4 3 7-9M15 6h5v5',
  operasional: 'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  musim: 'M4 7h16v13H4zM4 11h16M8 3v4m8-4v4',
  simulator: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  portal: 'M7 3h10v18H7zM11 18h2',
  metodologi: 'M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h6',
  filter: 'M4 5h16l-6 8v6l-4-2v-4z',
  close: 'M6 6l12 12M18 6 6 18',
  download: 'M12 4v11m-5-5 5 5 5-5M5 20h14',
  reset: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  info: 'M12 8h.01M11 12h1v5h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
};

export function Icon({ name, size = 18 }: { name: keyof typeof P | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={P[name] ?? P.info} />
    </svg>
  );
}

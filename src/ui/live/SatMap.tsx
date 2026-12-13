import { useEffect, useRef, useState } from 'react';
import type { Map as MlMap, Marker } from 'maplibre-gl';
import { ESRI_ATTRIBUTION } from '../../analytics/sources';
import { RIDES } from '../../data/park';
import type { RideState } from '../../engine/sim';
import { ParkMap } from './ParkMap';

/** Illustrative positions matched by eye between the 2022 jtp.id zone map and Esri imagery; not surveyed. */
const POS: Record<string, [number, number]> = {
  superman: [112.52371, -7.884745],
  gatotkaca: [112.523625, -7.885049],
  himalaya: [112.524936, -7.885268],
  waterboom: [112.524511, -7.884914],
  skyride: [112.525464, -7.884577],
  science: [112.525328, -7.883396],
  galeri: [112.524272, -7.883885],
};
const CENTER: [number, number] = [112.52462, -7.88435];
const TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

function label(st: RideState) {
  if (st.status === 'black') return st.reason === 'maintenance' ? 'Maintenance' : 'Tutup';
  return `${st.wait} mnt`;
}

export function SatMap({ rides }: { rides: RideState[] }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef(new Map<string, { m: Marker; el: HTMLDivElement }>());
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let tileErrors = 0;
    let cleanup = () => {};
    (async () => {
      try {
        const ml = (await import('maplibre-gl')).default;
        await import('maplibre-gl/dist/maplibre-gl.css');
        if (cancelled || !box.current) return;
        const narrow = window.matchMedia('(max-width: 720px)').matches;
        const m = new ml.Map({
          container: box.current,
          style: {
            version: 8,
            sources: { esri: { type: 'raster', tiles: [TILES], tileSize: 256, maxzoom: 19, attribution: ESRI_ATTRIBUTION } },
            layers: [{ id: 'esri', type: 'raster', source: 'esri', paint: { 'raster-saturation': -0.2, 'raster-contrast': 0.06 } }],
          },
          center: CENTER,
          zoom: narrow ? 16.9 : 17.7,
          pitch: narrow ? 35 : 50,
          bearing: -18,
          attributionControl: { compact: false },
          cooperativeGestures: narrow,
        });
        const fitPadding = () => {
          const w = window.innerWidth;
          m.setPadding(w > 1180 ? { left: w > 1280 ? 330 : 300, right: w > 1280 ? 390 : 350, top: 20, bottom: 110 } : { left: 0, right: 0, top: 0, bottom: 0 });
        };
        fitPadding();
        window.addEventListener('resize', fitPadding);
        cleanup = () => window.removeEventListener('resize', fitPadding);
        m.addControl(new ml.NavigationControl({ visualizePitch: true }), 'bottom-right');
        m.on('error', () => {
          tileErrors += 1;
          if (tileErrors > 12) setFailed(true);
        });
        m.on('load', () => setReady(true));
        for (const r of RIDES) {
          const pos = POS[r.id];
          if (!pos) continue;
          const el = document.createElement('div');
          el.className = 'mk';
          el.setAttribute('data-testid', `marker-${r.id}`);
          el.innerHTML = `<span class="mk-chip"></span><span class="mk-name">${r.name}${r.approx ? '*' : ''}</span><i class="mk-pin"></i>`;
          markers.current.set(r.id, { m: new ml.Marker({ element: el, anchor: 'bottom' }).setLngLat(pos).addTo(m), el });
        }
        map.current = m;
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      cleanup();
      map.current?.remove();
      map.current = null;
      markers.current.clear();
    };
  }, []);

  useEffect(() => {
    for (const st of rides) {
      const mk = markers.current.get(st.id);
      if (!mk) continue;
      mk.el.dataset.status = st.status;
      const chip = mk.el.querySelector('.mk-chip');
      if (chip) chip.textContent = label(st);
    }
  }, [rides, ready]);

  if (failed) {
    return (
      <div className="satmap fallback" data-testid="map-fallback">
        <ParkMap rides={rides} />
        <p className="map-note">Citra satelit tidak dapat dimuat (WebGL atau jaringan). Menampilkan skema ilustratif.</p>
      </div>
    );
  }
  const museum = rides.find((r) => r.id === 'museumtubuh');
  return (
    <div className="satmap" data-testid="satmap">
      <div ref={box} className="satmap-canvas" aria-label="Citra satelit Jatim Park 1 dengan status antrean wahana tersimulasi" role="img" />
      {museum && (
        <div className={`shuttle-card st-${museum.status}`} data-testid="shuttle-card">
          <small>Gedung terpisah · shuttle</small>
          <b>Museum Tubuh*</b>
          <span>{label(museum)}</span>
        </div>
      )}
    </div>
  );
}

import { ASSUMPTION_META, DEFAULT_ASSUMPTIONS, type AssumptionMeta } from '../../data/assumptions';
import profiles from '../../data/profiles.json';
import { num } from '../../lib/format';
import { useStore } from '../../state/store';
import { SourceTag } from '../kit/kit';

function display(m: AssumptionMeta, v: number) {
  return m.unit === 'pct' ? Math.round(v * 1000) / 10 : v;
}

function parse(m: AssumptionMeta, raw: string) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  const v = m.unit === 'pct' ? n / 100 : n;
  return Math.min(m.max, Math.max(m.min, v));
}

const UNIT: Record<AssumptionMeta['unit'], string> = { rp: 'Rp', orang: 'orang', pct: '%', jam: 'jam', x: '×' };

const SOURCES = [
  { label: 'Kaggle · ayushtankha/hackathon (antrean, kunjungan, cuaca)', url: 'https://www.kaggle.com/datasets/ayushtankha/hackathon' },
  { label: 'Kaggle · chadwambles/walt-disney-world-wait-times (CC BY 4.0)', url: 'https://www.kaggle.com/datasets/chadwambles/walt-disney-world-wait-times' },
  { label: 'BMKG · prakiraan cuaca Kel. Sisir, Kota Batu', url: 'https://data.bmkg.go.id/prakiraan-cuaca/' },
  { label: 'Open-Meteo · riwayat hujan Kota Batu 2023–2025', url: 'https://open-meteo.com/' },
  { label: 'jtp.id · peta zona & jam buka Jatim Park 1', url: 'https://jtp.id/jatimpark1/peta/' },
  { label: 'Li & Li 2023 · Heliyon 9(7) · Fast Pass', url: 'https://doi.org/10.1016/j.heliyon.2023.e18001' },
  { label: 'Malasevska dkk. 2020 · JTTM 37(7) · dynamic pricing', url: 'https://doi.org/10.1080/10548408.2020.1835787' },
  { label: 'Coles dkk. 2026 · Current Issues in Tourism · cuaca & penjualan', url: 'https://doi.org/10.1080/13683500.2026.2644448' },
];

export function SettingsPage() {
  const { scenario, dispatch } = useStore();
  const s = scenario.settings;
  return (
    <main className="settings">
      <header className="page-head">
        <div>
          <p className="crumb">Control Tower › Pengaturan</p>
          <h1>Asumsi & sumber data</h1>
        </div>
        <div className="chips">
          <button className="btn btn-soft" onClick={() => dispatch({ type: 'settings_set', settings: { ...DEFAULT_ASSUMPTIONS } })}>
            Reset asumsi
          </button>
          <button className="btn btn-dark" data-testid="reset-sim" onClick={() => dispatch({ type: 'reset' })}>
            Reset simulasi
          </button>
        </div>
      </header>
      <div className="bento">
        <section className="card lcard span-3">
          <table className="tbl">
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Sumber</th>
                <th className="num">Nilai</th>
              </tr>
            </thead>
            <tbody>
              {ASSUMPTION_META.map((m) => (
                <tr key={m.key}>
                  <td>
                    {m.label}
                    <small className="muted block">{m.hint}</small>
                  </td>
                  <td>
                    <SourceTag source={m.source} />
                  </td>
                  <td className="num">
                    <label className="field">
                      <input
                        key={`${m.key}-${s[m.key]}`}
                        type="number"
                        defaultValue={display(m, s[m.key])}
                        step={m.unit === 'pct' ? 1 : m.step}
                        aria-label={m.label}
                        onBlur={(e) => {
                          const v = parse(m, e.target.value);
                          if (v !== undefined && v !== s[m.key]) dispatch({ type: 'settings_set', settings: { [m.key]: v } });
                        }}
                      />
                      <span>{UNIT[m.unit]}</span>
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card lcard">
          <header className="card-head">
            <h2>Sumber</h2>
          </header>
          <ul className="sources">
            {SOURCES.map((x) => (
              <li key={x.url}>
                <a href={x.url} target="_blank" rel="noreferrer">
                  {x.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="muted small">
            Pola antrean dari <span className="num">{num(profiles.meta.rowsKept)}</span> baris dataset ({profiles.meta.dateMin} s.d. {profiles.meta.dateMax}). Bukan data operasional Jatim Park.
          </p>
        </section>
      </div>
    </main>
  );
}

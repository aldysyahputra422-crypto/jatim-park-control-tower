import { useMemo, useState, type DragEvent } from 'react';
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis } from 'recharts';
import { setActuals, useActuals } from '../../analytics/actualStore';
import { ACTUAL_TEMPLATE, FORECAST_MIN_MONTHS, compareToSim, monthsCovered, parseActualCsv, type ParseIssue } from '../../analytics/actuals';
import { MONTHS } from '../../analytics/filters';
import { ChartBox, Legend2, tooltipStyle } from '../dash/charts';
import { download } from '../dash/csv';
import { dateLabel, n0, pct1, pctSigned } from '../dash/format';
import { Icon } from '../dash/icons';
import { DataTable, Empty, Panel } from '../dash/kit';
import { AXIS, CLASS_COLOR, GRID } from '../dash/palette';
import { PROV } from '../dash/prov';
import { useAnalytics } from '../dash/state';

export function ActualTab() {
  const { year } = useAnalytics();
  const data = useActuals();
  const [issues, setIssues] = useState<ParseIssue[]>([]);
  const [drag, setDrag] = useState(false);
  const acc = useMemo(() => (data ? compareToSim(data.rows, year) : null), [data, year]);
  const months = data ? monthsCovered(data.rows) : 0;

  const load = async (file: File | undefined) => {
    if (!file) return;
    const r = parseActualCsv(await file.text());
    setIssues(r.issues);
    if (r.rows.length) setActuals({ fileName: file.name, loadedAt: new Date().toISOString(), rows: r.rows });
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void load(e.dataTransfer.files[0]);
  };

  return (
    <div className="grid">
      <Panel title="Unggah data aktual" ind={['V3']} prov={PROV.actual} uses={[]} span={2} testId="actual-upload">
        <label className={`dropzone${drag ? ' on' : ''}`} onDragOver={(e) => (e.preventDefault(), setDrag(true))} onDragLeave={() => setDrag(false)} onDrop={onDrop}>
          <input type="file" accept=".csv,text/csv" data-testid="actual-file" onChange={(e) => (void load(e.target.files?.[0]), (e.target.value = ''))} />
          <Icon name="upload" size={22} />
          <b>Tarik CSV ke sini atau klik untuk memilih</b>
          <span>Kolom date (YYYY-MM-DD atau DD/MM/YYYY) dan visitors · diproses di browser, tidak dikirim ke server</span>
        </label>
        <div className="row-actions">
          <button type="button" className="btn-icon" onClick={() => download('jtp1-template-data-aktual.csv', ACTUAL_TEMPLATE)} data-testid="actual-template">
            <Icon name="download" size={15} /> Template CSV
          </button>
          {data && (
            <button type="button" className="btn-icon" onClick={() => (setActuals(null), setIssues([]))} data-testid="actual-clear">
              <Icon name="reset" size={15} /> Hapus data
            </button>
          )}
        </div>
        {data && (
          <p className="actual-meta" data-testid="actual-meta">
            <b>{data.fileName}</b> · <span className="num">{n0(data.rows.length)}</span> hari · {dateLabel(data.rows[0].date)} – {dateLabel(data.rows[data.rows.length - 1].date)}
          </p>
        )}
        {issues.length > 0 && (
          <ul className="issues" data-testid="actual-issues">
            {issues.slice(0, 6).map((i) => (
              <li key={i.line + i.message}>
                <b className="num">Baris {i.line}</b> {i.message}
              </li>
            ))}
            {issues.length > 6 && <li className="muted">+{issues.length - 6} masalah lain</li>}
          </ul>
        )}
      </Panel>

      <Panel title="Akurasi simulasi" ind={['V3', 'V5']} prov={PROV.accuracy} uses={[]} span={2} testId="actual-accuracy" note="Seberapa jauh simulasi meleset dari data unggahan pada tanggal yang sama. Istilah teknis: meleset per hari = MAPE (hari 0 pengunjung diabaikan), meleset dari total = WAPE (Σ|selisih| / Σ aktual), arah = bias, selisih tipikal = RMSE.">
        {!data ? (
          <Empty>Belum ada data aktual. Seluruh angka harian tetap berkelas Simulasi.</Empty>
        ) : !acc ? (
          <Empty>Tidak ada tanggal yang cocok dengan simulasi 2023, jadi akurasi belum bisa diukur.</Empty>
        ) : (
          <div className="acc-tiles">
            {(
              [
                ['Rata-rata meleset per hari', acc.mape === null ? '–' : pct1(acc.mape), 'acc-mape'],
                ['Meleset dari total', acc.wape === null ? '–' : pct1(acc.wape), 'acc-wape'],
                [acc.bias !== null && acc.bias < 0 ? 'Simulasi terlalu rendah' : 'Simulasi terlalu tinggi', acc.bias === null ? '–' : pctSigned(acc.bias), 'acc-bias'],
                ['Selisih tipikal', `±${n0(acc.rmse)} orang/hari`, 'acc-rmse'],
              ] as const
            ).map(([l, v, id]) => (
              <div key={l} data-testid={id}>
                <span>{l}</span>
                <b className="num">{v}</b>
              </div>
            ))}
            <p className="muted small">
              {acc.n} hari cocok ({dateLabel(acc.from)} – {dateLabel(acc.to)}){acc.zeroDays ? ` · ${acc.zeroDays} hari bernilai 0 tidak dihitung di meleset per hari` : ''}
            </p>
          </div>
        )}
        <div className="flock" data-testid="forecast-lock">
          <div className="flock-head">
            <Icon name="lock" size={14} />
            <span>Forecast statistik {months >= FORECAST_MIN_MONTHS ? 'siap dibuka' : 'terkunci'}</span>
            <b className="num">
              {months}/{FORECAST_MIN_MONTHS} bulan
            </b>
          </div>
          <div className="bar2">
            <i style={{ width: `${Math.min(1, months / FORECAST_MIN_MONTHS) * 100}%` }} />
          </div>
        </div>
      </Panel>

      {acc && (
        <>
          <Panel title="Aktual vs simulasi per bulan" ind={['V3']} prov={[PROV.actual, PROV.daily]} uses={[]} span={4} testId="actual-monthly">
            <ChartBox height={240} label="Batang pengunjung aktual dan garis simulasi per bulan">
              <ComposedChart data={acc.byMonth.map((m) => ({ ...m, label: MONTHS[m.month - 1] }))} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="label" {...AXIS} />
                <YAxis {...AXIS} width={58} tickFormatter={(v) => `${Math.round(v / 1000)} rb`} />
                <Tooltip {...tooltipStyle} formatter={(v, name) => [n0(Number(v)), String(name)]} />
                <Bar dataKey="actual" name="Aktual (unggahan)" fill={CLASS_COLOR.Observasi} fillOpacity={0.85} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Line dataKey="sim" name="Simulasi" stroke={CLASS_COLOR.Simulasi} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} isAnimationActive={false} />
              </ComposedChart>
            </ChartBox>
            <Legend2
              items={[
                { color: CLASS_COLOR.Observasi, label: 'Observasi · data unggahan' },
                { color: CLASS_COLOR.Simulasi, label: 'Simulasi · parameter aktif', dashed: true },
              ]}
            />
          </Panel>
          <Panel title="Seberapa meleset per kategori hari" ind={['V3', 'T2']} prov={PROV.accuracy} uses={[]} span={2} testId="actual-category">
            <ChartBox height={220} label="Batang persentase meleset per kategori hari">
              <BarChart data={acc.byCategory.filter((c) => c.wape !== null)} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={GRID} horizontal={false} />
                <XAxis type="number" {...AXIS} tickFormatter={(v) => pct1(Number(v))} />
                <YAxis type="category" dataKey="label" {...AXIS} width={110} />
                <Tooltip {...tooltipStyle} formatter={(v) => [pct1(Number(v)), 'Meleset dari total']} />
                <Bar dataKey="wape" fill={CLASS_COLOR.Simulasi} radius={[0, 4, 4, 0]} isAnimationActive={false} />
              </BarChart>
            </ChartBox>
          </Panel>
          <Panel title="10 hari dengan selisih terbesar" ind={['V3']} prov={PROV.accuracy} uses={[]} span={2}>
            <DataTable
              name="selisih-aktual-simulasi"
              title="Selisih aktual vs simulasi"
              prov={PROV.accuracy}
              rows={acc.worst}
              rowKey={(r) => r.date}
              rowClass={() => 'Observasi (unggahan) vs Simulasi'}
              searchable={false}
              columns={[
                { key: 'date', label: 'Tanggal', value: (r) => r.date, render: (r) => dateLabel(r.date) },
                { key: 'actual', label: 'Aktual (O)', value: (r) => r.actual, render: (r) => n0(r.actual) },
                { key: 'sim', label: 'Simulasi (S)', value: (r) => r.sim, render: (r) => n0(r.sim) },
                { key: 'err', label: 'Selisih', value: (r) => r.error, render: (r) => `${r.error > 0 ? '+' : ''}${n0(r.error)}` },
              ]}
            />
          </Panel>
        </>
      )}
    </div>
  );
}

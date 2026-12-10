import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { RIDES, ZONES, type ZoneId } from '../../data/park';
import { slotLabel } from '../../engine/clock';
import { hashString, shortCode } from '../../engine/rng';
import { FLASH_VOUCHER_SLOTS, isActive, visibleAt } from '../../engine/events';
import { rp } from '../../lib/format';
import { useStore } from '../../state/store';
import { StatusPill } from '../kit/kit';

function useQr(text: string) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { margin: 1, width: 240, color: { dark: '#121512', light: '#ffffff' } }).then(setSrc, () => setSrc(''));
  }, [text]);
  return src;
}

export function VisitorPage({ ticket }: { ticket: string }) {
  const { day, scenario, dispatch } = useStore();
  const url = `${window.location.origin}${window.location.pathname}#/v/${ticket}`;
  const qr = useQr(url);
  const seed = hashString(ticket);

  const route = day.current.rides
    .filter((r) => r.status !== 'black')
    .sort((a, b) => a.wait - b.wait)
    .slice(0, 3);
  const closed = day.current.rides.filter((r) => r.status === 'black').length;

  const flashZone = (['A', 'B', 'C', 'D'] as ZoneId[]).find((z) => isActive(scenario, 'flash_voucher', z, scenario.slot));
  const myVoucher = visibleAt(scenario.vouchers, scenario.slot).find((v) => v.ticket === ticket);
  const myFeedback = visibleAt(scenario.feedback, scenario.slot).find((f) => f.ticket === ticket);
  const voucherExpired = myVoucher !== undefined && scenario.slot > myVoucher.at + FLASH_VOUCHER_SLOTS - 1;

  const claim = () => {
    if (!flashZone) return;
    dispatch({ type: 'voucher_claimed', ticket, code: shortCode('FV', seed, scenario.slot), zone: flashZone });
  };
  const feedback = (topic: 'antrean' | 'puas' | 'kebersihan') => {
    dispatch({ type: 'feedback_submitted', ticket, topic, code: topic === 'antrean' ? shortCode('SR', seed, scenario.slot, 7) : undefined });
  };

  return (
    <main className="visitor">
      <aside className="visitor-side">
        <h1>Portal Pengunjung</h1>
        <p className="muted">Dibuka setelah scan QR tiket. Tersinkron dengan Control Tower.</p>
        {qr && <img src={qr} alt={`QR tiket ${ticket}`} width={160} height={160} />}
        <small className="muted">Scan untuk buka di HP</small>
      </aside>
      <div className="phone" data-testid="phone">
        <div className="phone-notch" />
        <div className="phone-body">
          <section className="ticket">
            <div>
              <small>E-tiket</small>
              <b className="num" data-testid="ticket-id">
                {ticket}
              </b>
              <span>JP1 + Museum Tubuh · {scenario.day === 'weekend' ? 'Akhir pekan' : 'Hari kerja'}</span>
            </div>
            {qr && <img src={qr} alt="" width={64} height={64} />}
          </section>

          <section className="vcard" data-testid="itinerary">
            <header>
              <h2>Rute tersepi</h2>
              <small className="num">{slotLabel(scenario.slot)}</small>
            </header>
            {closed > 0 && <p className="note">{closed} wahana outdoor tutup karena cuaca.</p>}
            <ol className="route">
              {route.map((r, i) => {
                const ride = RIDES.find((x) => x.id === r.id)!;
                return (
                  <li key={r.id} data-testid={`route-${i}`}>
                    <span className="step num">{i + 1}</span>
                    <span className="route-name">
                      {ride.name}
                      <small>{ZONES[ride.zone].short}</small>
                    </span>
                    <StatusPill status={r.status} wait={r.wait} />
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="vcard" data-testid="flash-voucher">
            <header>
              <h2>Flash Voucher F&B</h2>
            </header>
            {myVoucher && voucherExpired ? (
              <p className="muted" data-testid="voucher-expired">
                Voucher <span className="num">{myVoucher.code}</span> sudah kedaluwarsa.
              </p>
            ) : myVoucher ? (
              <div className="voucher" data-testid="voucher-code">
                <small>Tunjukkan di kasir Food Court</small>
                <b className="num">{myVoucher.code}</b>
                <span>Potongan {rp(scenario.settings.flashVoucherCost)}</span>
              </div>
            ) : flashZone ? (
              <>
                <p>
                  Potongan <b className="num">{rp(scenario.settings.flashVoucherCost)}</b> di Food Court. Berlaku 30 mnt.
                </p>
                <button className="btn btn-lime wide" data-testid="claim-voucher" onClick={claim}>
                  Klaim voucher
                </button>
              </>
            ) : (
              <p className="muted">Belum ada promo aktif.</p>
            )}
          </section>

          <section className="vcard" data-testid="feedback">
            <header>
              <h2>Bagaimana kunjunganmu?</h2>
            </header>
            {myFeedback ? (
              myFeedback.topic === 'antrean' && myFeedback.code ? (
                <div className="voucher recovery" data-testid="recovery-voucher">
                  <small>Maaf antreannya lama. E-voucher pemulihan:</small>
                  <b className="num">{myFeedback.code}</b>
                  <span>{rp(scenario.settings.recoveryVoucher)} untuk F&B</span>
                </div>
              ) : (
                <p className="muted">Terima kasih, masukanmu tercatat.</p>
              )
            ) : (
              <div className="fb">
                <button className="btn btn-soft" onClick={() => feedback('puas')}>
                  Puas
                </button>
                <button className="btn btn-soft" data-testid="feedback-queue" onClick={() => feedback('antrean')}>
                  Antrean lama
                </button>
                <button className="btn btn-soft" onClick={() => feedback('kebersihan')}>
                  Kebersihan
                </button>
              </div>
            )}
          </section>
          <p className="fine">Data simulasi · bukan sistem resmi Jatim Park</p>
        </div>
      </div>
    </main>
  );
}

import { slotLabel } from '../../engine/clock';
import { useStore } from '../../state/store';
import { dateLabel } from '../dash/format';
import { VisitorPage } from '../visitor/VisitorPage';
import { IndChips, ProvChip } from '../dash/kit';
import { PROV } from '../dash/prov';
import { PageHead } from '../dash/Shell';

export function PortalPage({ ticket }: { ticket: string }) {
  const { scenario } = useStore();
  return (
    <div className="page portal-page">
      <PageHead
        page="portal"
        right={
          <div className="chips">
            <span className="chip-light num" data-testid="clock">
              {dateLabel(scenario.date)} · {slotLabel(scenario.slot)}
            </span>
            <IndChips ids={['C6', 'C7']} />
            <ProvChip info={PROV.feedback} />
          </div>
        }
      />
      <VisitorPage ticket={ticket} />
    </div>
  );
}

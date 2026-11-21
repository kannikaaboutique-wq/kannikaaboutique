import { FLOW, STATUS_LABELS, formatDate } from '../../utils/orderStatus';

// Visual tracking timeline built from the order's real status history.
export default function OrderTimeline({ order }) {
  const history = order.statusHistory || [];
  const last = {};
  history.forEach((h) => { last[h.status] = h; });
  const current = order.orderStatus;

  const extra = ['RETURN_REQUESTED', 'CANCELLED', 'REFUNDED'].filter((s) => last[s]);
  const steps = [...FLOW, ...extra];
  const cancelled = Boolean(last.CANCELLED);

  return (
    <div className="tl-wrap">
      <ol className="tl">
        {steps.map((s) => {
          const entry = last[s];
          const done = Boolean(entry);
          const active = s === current || (s === 'PAYMENT_PENDING' && current === 'PAYMENT_PENDING');
          const bad = (s === 'CANCELLED') || (s === 'PAYMENT_PENDING' && order.paymentStatus === 'REJECTED' && active);
          return (
            <li key={s} className={`tl-step ${done ? 'done' : ''} ${active ? 'active' : ''} ${bad ? 'bad' : ''} ${!done && cancelled ? 'skipped' : ''}`}>
              <span className="tl-dot">{done ? (bad ? '✕' : '✓') : ''}</span>
              <div className="tl-body">
                <strong>{STATUS_LABELS[s]}</strong>
                <small>{entry ? formatDate(entry.at) : 'Not reached yet'}</small>
                {entry?.note && <em>{entry.note}</em>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

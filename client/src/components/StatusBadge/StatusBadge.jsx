import { STATUS_LABELS, PAYMENT_LABELS, statusTone } from '../../utils/orderStatus';

// kind: 'order' | 'payment' | 'request'
export default function StatusBadge({ status, kind = 'order' }) {
  const label = kind === 'order' ? STATUS_LABELS[status] : kind === 'payment' ? PAYMENT_LABELS[status] : status?.charAt(0) + status?.slice(1).toLowerCase();
  return <span className={`sbadge sbadge-${statusTone(status)}`}>{label || status}</span>;
}

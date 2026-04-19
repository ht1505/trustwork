const STATUS_MAP = {
  CREATED: {
    bg: 'bg-white/5',
    text: 'text-muted',
    label: 'Created',
  },
  ESCROWED: {
    bg: 'bg-indigo/10',
    text: 'text-indigo-light',
    label: 'In Escrow',
  },
  SUBMITTED: {
    bg: 'bg-amber/10',
    text: 'text-amber',
    label: 'Under Review',
  },
  APPROVED: {
    bg: 'bg-emerald/10',
    text: 'text-emerald',
    label: 'Approved',
  },
  RELEASED: {
    bg: 'bg-emerald',
    text: 'text-white',
    label: 'Released',
  },
  DISPUTED: {
    bg: 'bg-danger/10',
    text: 'text-danger',
    label: 'Disputed',
  },
  // Project statuses
  DRAFT: {
    bg: 'bg-white/5',
    text: 'text-muted',
    label: 'Draft',
  },
  ACTIVE: {
    bg: 'bg-indigo/10',
    text: 'text-indigo-light',
    label: 'Active',
  },
  COMPLETED: {
    bg: 'bg-emerald',
    text: 'text-white',
    label: 'Completed',
  },
  CANCELLED: {
    bg: 'bg-danger/10',
    text: 'text-danger',
    label: 'Cancelled',
  },
  // Dispute statuses
  OPEN: {
    bg: 'bg-amber/10',
    text: 'text-amber',
    label: 'Open',
  },
  RESOLVED: {
    bg: 'bg-emerald/10',
    text: 'text-emerald',
    label: 'Resolved',
  },
};

export default function Badge({ status, className = '' }) {
  const config = STATUS_MAP[status] || STATUS_MAP.CREATED;

  return (
    <span
      className={`
        inline-flex items-center
        px-2.5 py-1 rounded-full
        text-xs font-semibold tracking-wide uppercase
        ${config.bg} ${config.text}
        ${className}
      `}
    >
      {config.label}
    </span>
  );
}

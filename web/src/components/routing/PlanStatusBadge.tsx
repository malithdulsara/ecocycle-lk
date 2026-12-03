import type { PlanStatus } from '../../types/routing';

const STYLES: Record<PlanStatus, { label: string; className: string }> = {
  DRAFT: { label: 'Draft', className: 'bg-amber-100 text-amber-800' },
  PUBLISHED: { label: 'Sent to drivers', className: 'bg-brand-100 text-brand-800' },
};

export function PlanStatusBadge({ status }: Readonly<{ status: PlanStatus }>) {
  const style = STYLES[status];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style.className}`}>
      {style.label}
    </span>
  );
}
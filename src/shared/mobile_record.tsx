import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface MobileRecordProps {
  icon?: LucideIcon;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  detail?: ReactNode;
  aside?: ReactNode;
}

/** Shared compact record presentation, with a single visual hierarchy for touch lists. */
export default function MobileRecord({ icon: Icon, leading, title, subtitle, detail, aside }: MobileRecordProps) {
  return (
    <div className="flex min-h-14 items-center gap-3">
      {leading ?? (Icon && <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
        <Icon size={19} aria-hidden="true" />
      </span>)}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="break-words font-semibold leading-tight text-ink">{title}</div>
        {subtitle && <p className="break-words text-sm leading-tight text-muted">{subtitle}</p>}
        {detail && <p className="break-words text-xs text-muted">{detail}</p>}
      </div>
      {aside && <div className="flex max-w-[44%] shrink-0 flex-col items-end gap-1 break-words text-end text-sm font-semibold text-ink">{aside}</div>}
    </div>
  );
}

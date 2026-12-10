import type { ReactNode } from 'react';

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  detail?: boolean;
}

/** Heading of a section inside a page, with its main action on the right. */
export default function SectionHeader({ title, description, action, detail = false }: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 lg:items-end">
      <div className={detail ? 'min-w-0 flex-1' : ''}>
        <h2 className={`text-base font-semibold text-ink ${detail ? 'hidden lg:block' : ''}`}>{title}</h2>
        {description && <p className="text-sm text-muted lg:mt-0.5">{description}</p>}
      </div>
      {action}
    </div>
  );
}

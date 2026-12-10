import type { ReactNode } from 'react';
import { Card } from '../../ui';
/** Shared header, body and save footer for the organization and document settings forms. */
export default function SettingsCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card padding="none" className="max-w-4xl bg-transparent shadow-none lg:overflow-hidden lg:bg-surface lg:shadow-card">
      <header className="pb-4 lg:border-b lg:border-border lg:px-6 lg:py-4">
        <h2 className="hidden text-base font-semibold text-ink lg:block">{title}</h2>
        <p className="text-sm text-muted lg:mt-1">{description}</p>
      </header>
      <div className="space-y-4 lg:space-y-6 lg:p-6">{children}</div>
      {footer && (
        <footer className="sticky bottom-0 z-20 mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-canvas pt-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] [&>button]:w-full lg:static lg:mt-0 lg:bg-surface lg:px-6 lg:py-3 lg:[&>button]:w-auto">
          {footer}
        </footer>
      )}
    </Card>
  );
}

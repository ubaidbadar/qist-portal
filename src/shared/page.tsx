import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';

export interface Breadcrumb {
  label: string;
  to?: string;
}

interface PageProps {
  title: string;
  description?: string;
  breadcrumbs?: Breadcrumb[];
  /** The page's primary action(s), shown at the right of the header. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Every screen's frame: title and actions above a shared content column. */
export default function Page({ title, description, breadcrumbs, actions, children }: PageProps) {
  const parent = breadcrumbs?.slice().reverse().find((item) => item.to);
  return (
    <div className={`mx-auto max-w-7xl px-4 pb-6 ${parent ? 'pt-[calc(1rem+env(safe-area-inset-top))]' : 'pt-4'} sm:px-6 lg:px-8 lg:pb-12 lg:pt-8`}>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:mb-7 lg:border-b lg:border-border lg:pb-5">
        <div className="min-w-0">
          {parent?.to && (
            <Link to={parent.to} className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent lg:hidden">
              <ArrowLeft size={20} aria-hidden="true" />{parent.label}
            </Link>
          )}
          {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
          <h1 className="break-words text-2xl font-semibold tracking-tight text-ink lg:text-3xl">{title}</h1>
          {description && <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted">{description}</p>}
        </div>
        {actions && <div className="flex w-full min-w-0 flex-wrap items-center gap-2 lg:w-auto">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

function Breadcrumbs({ items }: { items: Breadcrumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2 hidden lg:block">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-1">
            {index > 0 && <ChevronRight size={12} aria-hidden="true" />}
            {item.to ? (
              <Link to={item.to} className="rounded-chip transition-colors duration-150 hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

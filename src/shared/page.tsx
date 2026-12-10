import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { ALL_BRANCHES, useActiveBranch } from '../auth';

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
  compact?: boolean;
  /** Display the branch scope without restoring the global mobile header. */
  branchScoped?: boolean;
  mobileDetail?: { title: string; backTo: string; backLabel: string };
  children: ReactNode;
}

/** Every screen's frame: title and actions above a shared content column. */
export default function Page({ title, description, breadcrumbs, actions, compact = false, branchScoped = false, mobileDetail, children }: PageProps) {
  const parent = breadcrumbs?.slice().reverse().find((item) => item.to);
  return (
    <div className={`mx-auto max-w-7xl px-4 pb-6 ${mobileDetail ? 'pt-0' : 'pt-4'} sm:px-6 lg:px-8 lg:pb-12 lg:pt-8`}>
      <header className={`mb-4 flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:mb-7 lg:items-end lg:gap-x-6 lg:gap-y-4 lg:border-b lg:border-border lg:pb-5 ${mobileDetail ? 'hidden lg:flex' : 'flex'}`}>
        <div className={`min-w-0 ${compact ? 'flex-1' : 'w-full lg:w-auto'}`}>
          {parent?.to && (
            <Link to={parent.to} className="mb-1 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent lg:hidden">
              <ArrowLeft size={20} aria-hidden="true" />{parent.label}
            </Link>
          )}
          {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
          <h1 className="break-words text-2xl font-semibold tracking-tight text-ink lg:text-3xl">{title}</h1>
          {branchScoped && <MobileBranchScope />}
          {description && <p className={`mt-1 max-w-prose text-sm leading-relaxed text-muted ${compact ? 'sr-only lg:not-sr-only' : ''}`}>{description}</p>}
        </div>
        {actions && <div className={`flex min-w-0 flex-wrap items-center gap-2 ${compact ? 'shrink-0' : 'w-full lg:w-auto'}`}>{actions}</div>}
      </header>
      {mobileDetail && (
        <header className="sticky top-0 z-30 -mx-4 mb-4 flex min-h-14 items-center gap-2 border-b border-border bg-surface px-3 pt-[env(safe-area-inset-top)] sm:-mx-6 lg:hidden">
          <Link to={mobileDetail.backTo} aria-label={mobileDetail.backLabel} replace className="grid size-11 shrink-0 place-items-center rounded-pill text-ink active:bg-border">
            <ArrowLeft size={22} aria-hidden="true" />
          </Link>
          <h1 className="min-w-0 break-words text-lg font-semibold text-ink">{mobileDetail.title}</h1>
        </header>
      )}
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

/** Read-only scope cue; branch selection itself lives in Account. */
function MobileBranchScope() {
  const { branchId, branches } = useActiveBranch();
  if (branches.length <= 1) return null;
  const name = branchId === ALL_BRANCHES ? 'All branches' : branches.find((branch) => branch._id === branchId)?.name;
  return <p className="mt-0.5 truncate text-xs font-medium text-muted lg:hidden">{name}</p>;
}

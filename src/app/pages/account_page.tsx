import { ChevronRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMe } from '../../auth';
import { Avatar, Card } from '../../ui';
import Page from '../../shared/page';
import { initialsOf, ROLE_LABELS } from '../../shared/labels';
import useNavItems from '../useNavItems';
import CommandPalette from '../command_palette/modal';
import BranchSwitcher from '../layout/branch_switcher';
import ThemeToggle from '../layout/theme_toggle';
import Brand from '../layout/brand';
import { useAccountActions } from '../layout/user_menu';

/** A real screen, rather than another menu layered over the mobile workspace. */
export default function AccountPage() {
  const { user } = useMe();
  const items = useNavItems().filter((item) => !item.primary);
  const actions = useAccountActions();
  return (
    <Page title="Account" compact>
      <div className="max-w-2xl space-y-5">
        <Card className="flex items-center gap-3">
          <Avatar initials={initialsOf(user.fullName)} alt="" size="xl" />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-semibold text-ink">{user.fullName}</h2>
            <p className="break-all text-sm text-muted">{user.email}</p>
            <p className="mt-1 text-xs font-medium text-muted">{ROLE_LABELS[user.role]}</p>
          </div>
          <ThemeToggle />
        </Card>
        <section aria-label="Workspace" className="space-y-2">
          <h2 className="px-1 text-sm font-semibold text-muted">Workspace</h2>
          <Card className="space-y-3">
            <BranchSwitcher />
            <CommandPalette component={({ open }) => (
              <button type="button" aria-label="Search pages and customers" onClick={open} className="flex min-h-11 w-full items-center gap-3 rounded-control border border-border bg-canvas px-3 text-start text-sm text-muted">
                <Search size={18} aria-hidden="true" />Search pages and customers
              </button>
            )} />
          </Card>
          <Card padding="none">
            <ul className="divide-y divide-border">
              {items.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link to={to} className="flex min-h-14 items-center gap-3 px-4 py-3 text-ink active:bg-canvas">
                    <Icon size={20} className="shrink-0 text-accent" aria-hidden="true" />
                    <span className="min-w-0 flex-1 font-medium">{label}</span>
                    <ChevronRight size={17} className="text-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
        <section aria-label="Account actions" className="space-y-2">
          <h2 className="px-1 text-sm font-semibold text-muted">Account and security</h2>
          <Card padding="none">
            <ul className="divide-y divide-border">
              {actions.map(({ label, icon: Icon, onClick, disabled, danger }) => (
                <li key={label}>
                  <button type="button" onClick={onClick} disabled={disabled} className={`flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start font-medium active:bg-canvas disabled:opacity-50 ${danger ? 'text-danger-600' : 'text-ink'}`}>
                    {Icon && <Icon size={20} className={danger ? '' : 'text-accent'} aria-hidden="true" />}
                    <span className="min-w-0 flex-1">{label}</span>
                    {!danger && <ChevronRight size={17} className="text-muted" aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
        <div className="flex justify-center pt-3 text-muted"><Brand /></div>
      </div>
    </Page>
  );
}

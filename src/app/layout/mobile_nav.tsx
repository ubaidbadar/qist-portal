import { matchPath, NavLink, useLocation } from 'react-router-dom';
import { useMe } from '../../auth';
import { Avatar } from '../../ui';
import { initialsOf } from '../../shared/labels';
import useNavItems from '../useNavItems';

const TAB_CLASSES = 'flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-center text-xs leading-tight transition-colors duration-150 active:bg-canvas';
const tabTone = (isActive: boolean) => (isActive ? 'font-semibold text-accent' : 'font-medium text-muted hover:text-ink');

/** Native-style bottom navigation; the final tab opens the account and workspace screen. */
export default function MobileNav() {
  const navItems = useNavItems();
  const { user } = useMe();
  const { pathname } = useLocation();
  const primaryItems = navItems.filter((item) => item.primary);
  const accountActive = pathname === '/account' || navItems.some((item) => !item.primary && matchPath({ path: item.to, end: false }, pathname));

  return (
    <nav aria-label="Mobile main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {primaryItems.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `${TAB_CLASSES} ${tabTone(isActive)}`}>
          {({ isActive }) => (
            <>
              <span className={`grid h-7 w-11 place-items-center rounded-pill ${isActive ? 'bg-accent/10' : ''}`}>
                <item.icon size={20} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              </span>
              <span className="max-w-full [overflow-wrap:anywhere]">{item.to === '/' ? 'Home' : item.label}</span>
            </>
          )}
        </NavLink>
      ))}
      <NavLink to="/account" aria-label="Account" className={`${TAB_CLASSES} ${tabTone(accountActive)}`}>
        <span className={`grid h-7 w-11 place-items-center rounded-pill ${accountActive ? 'bg-accent/10' : ''}`}>
          <Avatar initials={initialsOf(user.fullName)} alt="" size="sm" className="size-6! text-xs!" />
        </span>
        Account
      </NavLink>
    </nav>
  );
}

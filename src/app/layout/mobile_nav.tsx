import { matchPath, NavLink, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { BottomSheet } from '../../ui';
import type { NavItem } from '../nav_items';
import useNavItems from '../useNavItems';
import ThemeToggle from './theme_toggle';

const TAB_CLASSES = 'flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-center text-xs leading-tight transition-colors duration-150 active:bg-canvas';
const tabTone = (isActive: boolean) => (isActive ? 'font-semibold text-accent' : 'font-medium text-muted hover:text-ink');

/** Bottom tab bar below lg: the primary pages plus a "More" sheet for the rest. */
export default function MobileNav() {
  const navItems = useNavItems();
  const { pathname } = useLocation();
  const primaryItems = navItems.filter((item) => item.primary);
  const moreItems = navItems.filter((item) => !item.primary);
  const moreIsActive = moreItems.some((item) => matchPath({ path: item.to, end: false }, pathname));

  return (
    <nav
      aria-label="Mobile main"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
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

      <BottomSheet
        component={({ open }) => (
          <button type="button" onClick={open} className={`${TAB_CLASSES} ${tabTone(moreIsActive)} cursor-pointer`}>
            <span className={`grid h-7 w-11 place-items-center rounded-pill ${moreIsActive ? 'bg-accent/10' : ''}`}>
              <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
            </span>
            More
          </button>
        )}
      >
        {(close) => (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl">More</h2>
              <ThemeToggle />
            </div>
            <ul className="divide-y divide-border rounded-card border border-border">
              {moreItems.map((item) => (
                <li key={item.to}>
                  <MoreLink item={item} onNavigate={close} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </BottomSheet>
    </nav>
  );
}

function MoreLink({ item: { to, label, icon: Icon }, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex min-h-14 items-center gap-3 rounded-control px-4 py-3 text-base font-medium ${isActive ? 'bg-accent/10 text-accent' : 'text-body hover:bg-border/60'}`
      }
    >
      <Icon size={18} aria-hidden="true" />
      {label}
    </NavLink>
  );
}

import type { ReactNode } from 'react';
import { renderFooter, type OverlayFooter, type OverlayProps } from '../../hoc/withOverlay';
import OverlayPanel from '../overlay_panel';
import { DialogFooter, DialogHeader } from '../dialog_parts';

const widthClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export type DrawerWidth = keyof typeof widthClasses;

export interface DrawerProps extends OverlayProps {
  title?: string;
  /** Content, or a function of `close` for content that dismisses the drawer (e.g. a form on success). */
  children: ReactNode | ((close: () => void) => ReactNode);
  footer?: OverlayFooter;
  width?: DrawerWidth;
}

export default function Drawer({ state, close, title, children, footer, width = 'md' }: DrawerProps) {
  return (
    <OverlayPanel
      state={state}
      close={close}
      from="right"
      aria-modal="true"
      className={`flex h-dvh w-full ${widthClasses[width]} flex-col bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-lg`}
    >
      <DialogHeader title={title} closeLabel="Close drawer" close={close} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {typeof children === 'function' ? children(close) : children}
      </div>
      {footer && <DialogFooter>{renderFooter(footer, close)}</DialogFooter>}
    </OverlayPanel>
  );
}

import type { ReactNode } from 'react';
import { renderFooter, type OverlayFooter, type OverlayProps } from '../../hoc/withOverlay';
import OverlayPanel from '../overlay_panel';
import { DialogFooter, DialogHeader } from '../dialog_parts';

export interface ModalProps extends OverlayProps {
  title?: string;
  /** Content, or a function of `close` for content that dismisses the modal itself. */
  children: ReactNode | ((close: () => void) => ReactNode);
  footer?: OverlayFooter;
  className?: string;
}

export default function Modal({ state, close, title, children, footer, className = '' }: ModalProps) {
  return (
    <OverlayPanel
      state={state}
      close={close}
      from="adaptive"
      className={`flex max-h-[calc(100dvh_-_env(safe-area-inset-top)_-_1rem)] w-full flex-col overflow-hidden rounded-t-panel bg-surface pb-[env(safe-area-inset-bottom)] shadow-sheet sm:max-h-[90dvh] sm:max-w-lg sm:rounded-card sm:pb-0 sm:shadow-lg ${className}`}
    >
      <DialogHeader title={title} closeLabel="Close modal" close={close} />
      <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">{typeof children === 'function' ? children(close) : children}</div>
      {footer && <DialogFooter>{renderFooter(footer, close)}</DialogFooter>}
    </OverlayPanel>
  );
}

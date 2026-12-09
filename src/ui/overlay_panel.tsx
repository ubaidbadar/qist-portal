import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { OverlayProps } from '../hoc/withOverlay';

// Where the panel sits, and the offset it enters from (@starting-style) and leaves to (the 'close' state).
const placements = {
  center: { container: 'items-center justify-center p-4 sm:p-6', enter: 'starting:scale-95', exit: 'scale-95' },
  adaptive: { container: 'flex-col justify-end sm:flex-row sm:items-center sm:justify-center sm:p-6', enter: 'starting:translate-y-full sm:starting:translate-y-0 sm:starting:scale-95', exit: 'translate-y-full sm:translate-y-0 sm:scale-95' },
  right: { container: 'justify-end', enter: 'starting:translate-x-full', exit: 'translate-x-full' },
  bottom: { container: 'flex-col justify-end', enter: 'starting:translate-y-full', exit: 'translate-y-full' },
};

interface OverlayPanelProps extends Pick<OverlayProps, 'state' | 'close'>, HTMLAttributes<HTMLDivElement> {
  from: keyof typeof placements;
  children: ReactNode;
}

/**
 * Backdrop + dialog panel shared by Modal, Drawer and BottomSheet. Animated in CSS only: the enter
 * transition starts from @starting-style, the exit plays during useShow's 'close' window.
 */
export default function OverlayPanel({ state, close, from, className = '', children, ...panelProps }: OverlayPanelProps) {
  const { container, enter, exit } = placements[from];
  const isClosing = state === 'close';
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!isClosing && panel && !panel.contains(document.activeElement)) {
      panel.focus({ preventScroll: true });
    }
  }, [isClosing]);

  return createPortal(
    // The container is the backdrop: a click on it, not on the panel, closes.
    <div
      onClick={(e) => e.target === e.currentTarget && close()}
      className={`fixed inset-0 z-50 flex bg-scrim transition-opacity duration-200 ease-out starting:opacity-0 motion-reduce:transition-none ${container} ${isClosing ? 'pointer-events-none opacity-0' : ''}`}
    >
      <div
        role="dialog"
        tabIndex={-1}
        inert={isClosing}
        ref={panelRef}
        className={`transition-[translate,scale] duration-300 ease-emphasized motion-reduce:transition-none ${enter} ${isClosing ? exit : ''} ${className}`}
        {...panelProps}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

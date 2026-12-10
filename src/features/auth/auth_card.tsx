import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Keep the auth form on the canvas, like the Qist banking-style references. */
export default function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-ink [@media(min-height:740px)]:text-3xl lg:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 text-sm leading-relaxed text-muted [@media(min-height:740px)]:text-base lg:text-base">{subtitle}</p>}
      <div className="mt-4 [@media(min-height:740px)]:mt-6 lg:mt-7">{children}</div>
      {footer && <p className="mt-3 text-center text-sm text-muted [@media(min-height:740px)]:mt-5 lg:mt-5">{footer}</p>}
    </>
  );
}

export const authLinkClasses = 'rounded-chip font-semibold text-accent hover:underline';

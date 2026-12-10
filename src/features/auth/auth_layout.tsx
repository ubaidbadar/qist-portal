import { Link, Outlet } from 'react-router-dom';
import Brand from '../../app/layout/brand';
import AuthShowcase from './auth_showcase';

/** The mobile viewport owns one scroll region; taller forms and the keyboard can still scroll. */
export default function AuthLayout() {
  return (
    <div className="auth-shell flex h-dvh min-h-dvh flex-col bg-canvas lg:grid lg:h-auto lg:grid-cols-[minmax(320px,41%)_minmax(0,1fr)]">
      <AuthShowcase />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-none lg:overflow-visible">
        <div className="flex min-h-full flex-col gap-2 px-5 [@media(min-height:740px)]:gap-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-10 lg:gap-0 lg:px-14 lg:py-8">
          <div className="mx-auto w-full max-w-auth shrink-0 lg:hidden">
            <Brand />
          </div>
          <div className="mx-auto my-auto flex w-full max-w-auth shrink-0 flex-col [@media(min-height:740px)]:py-2 lg:my-0 lg:flex-1 lg:justify-center lg:py-10">
            <Outlet />
          </div>
          <footer className="mx-auto w-full max-w-md shrink-0 text-center text-sm text-muted">
            <Link to="/privacy-policy" className="inline-flex min-h-11 items-center text-accent underline underline-offset-4 lg:min-h-12">
              Customer app privacy policy
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
}

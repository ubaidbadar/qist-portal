import { Link, Outlet } from 'react-router-dom';
import Brand from '../../app/layout/brand';
import AuthShowcase from './auth_showcase';

/** Branded navy introduction beside a quiet, distraction-free form workspace. */
export default function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas lg:grid lg:grid-cols-[minmax(320px,41%)_minmax(0,1fr)]">
      <AuthShowcase />
      <main className="flex min-w-0 flex-1 flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-10 lg:px-14 lg:py-8">
        <div className="mx-auto mb-4 w-full max-w-auth lg:hidden">
          <Brand />
        </div>
        <div className="mx-auto flex w-full max-w-auth flex-col lg:flex-1 lg:justify-center lg:py-10">
          <Outlet />
        </div>
        <footer className="mx-auto mt-4 w-full max-w-md text-center text-sm text-muted lg:mt-0">
          <Link to="/privacy-policy" className="inline-flex min-h-11 items-center lg:min-h-12 text-accent underline underline-offset-4">
            Customer app privacy policy
          </Link>
        </footer>
      </main>
    </div>
  );
}

import { Link, Outlet } from 'react-router-dom';
import Brand from '../../app/layout/brand';
import AuthShowcase from './auth_showcase';

/** Branded navy introduction beside a quiet, distraction-free form workspace. */
export default function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas lg:grid lg:grid-cols-[minmax(320px,41%)_minmax(0,1fr)]">
      <AuthShowcase />
      <main className="flex min-w-0 flex-1 flex-col gap-4 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-10 lg:gap-0 lg:px-14 lg:py-8">
        <div className="mx-auto w-full max-w-auth shrink-0 lg:hidden">
          <Brand />
        </div>
        <div className="mx-auto flex w-full max-w-auth shrink-0 flex-col lg:flex-1 lg:justify-center lg:py-10">
          <Outlet />
        </div>
        <footer className="mx-auto mt-auto w-full max-w-md shrink-0 text-center text-sm text-muted lg:mt-0">
          <Link to="/privacy-policy" className="inline-flex min-h-11 items-center lg:min-h-12 text-accent underline underline-offset-4">
            Customer app privacy policy
          </Link>
        </footer>
      </main>
    </div>
  );
}

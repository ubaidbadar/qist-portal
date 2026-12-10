import { Link, useLocation, useNavigate } from 'react-router-dom';
import { loginSchema, type Session } from '@shop/shared';
import { Alert, Button, fieldError, Form, Input, Modal, PasswordInput } from '../../ui';
import { apiPost } from '../../config/api';
import { signIn } from '../../auth';
import AuthCard, { authLinkClasses } from './auth_card';
import GoogleAuthSection from './google_auth_section';

export default function LoginPage() {
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';

  return (
    <AuthCard
      title="Sign in to Qist"
      subtitle="Sign in with Google or your email and password."
      footer={
        <>
          New to Qist?{' '}
          <Modal
            title="Continue with Google"
            component={({ open }) => (
              <Button variant="link" size="md" className="p-0 align-baseline" onClick={open}>
                Continue with Google
              </Button>
            )}
          >
            <p className="mb-5 text-sm leading-relaxed text-muted">
              Choose your Google account to sign in, or set up your shop if you're new to Qist.
            </p>
            <GoogleAuthSection redirectTo={from} priority={1} />
          </Modal>
          {' '}to set up your shop.
        </>
      }
    >
      <GoogleAuthSection redirectTo={from} />

      <div className="my-4 flex items-center lg:my-6 gap-3 text-xs font-medium text-muted">
        <span className="h-px flex-1 bg-border" />
        <span>OR SIGN IN WITH EMAIL</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <Form
        schema={loginSchema}
        defaultValues={{ email: '', password: '' }}
        onSubmit={async ({ data }) => {
          signIn(await apiPost<Session>('/auth/login', loginSchema.parse(data), { skipAuthRefresh: true }));
          navigate(from, { replace: true });
        }}
        component={({ register, errors, loading, error }) => (
          <div className="space-y-3 lg:space-y-5">
            <Input label="Email address" type="email" autoComplete="username" {...register('email')} error={fieldError(errors, 'email')} />
            <div>
              <PasswordInput label="Password" autoComplete="current-password" {...register('password')} error={fieldError(errors, 'password')} />
              <div className="mt-1 text-end">
                <Link className={`inline-flex min-h-11 items-center text-sm ${authLinkClasses}`} to="/forgot-password">Forgot password?</Link>
              </div>
            </div>
            {error && <Alert tone="danger">{error}</Alert>}
            <Button type="submit" loading={loading} className="w-full">Sign in</Button>
          </div>
        )}
      />
    </AuthCard>
  );
}
